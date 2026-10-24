import json
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.app.models.audit import AuditEvent
from backend.app.models.policy import PolicyConfig
from backend.app.core.reason_codes import ReasonCode

def _to_naive_utc(dt: datetime) -> datetime:
    """Normalize datetime to naive UTC for safe SQLite comparisons."""
    if dt is None:
        return datetime.now(timezone.utc).replace(tzinfo=None)
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt

def evaluate_behavioural_signals(
    identity: str,
    target_resource_id: Optional[str],
    obj_auth_status: str,
    obj_reason: Optional[ReasonCode],
    db: Session,
    policy: PolicyConfig
) -> List[Dict[str, Any]]:
    """
    Behavioural Analysis and Intent Graph Rule Engine:
    Evaluates historical access patterns of the authenticated identity against deterministic rules.
    Does NOT override mandatory denials!
    """
    signals: List[Dict[str, Any]] = []
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    # 1. Immediate Cross-Customer / Cross-Tenant Probing Signal
    if obj_reason == ReasonCode.RESOURCE_OWNERSHIP_MISMATCH:
        signals.append({
            "rule": ReasonCode.RESOURCE_OWNERSHIP_MISMATCH.value,
            "description": f"Identity '{identity}' attempted cross-customer access to resource '{target_resource_id}'.",
            "severity": "CRITICAL"
        })
    elif obj_reason == ReasonCode.TENANT_BOUNDARY_VIOLATION:
        signals.append({
            "rule": ReasonCode.TENANT_BOUNDARY_VIOLATION.value,
            "description": f"Identity '{identity}' attempted cross-tenant boundary traversal to resource '{target_resource_id}'.",
            "severity": "CRITICAL"
        })

    # Query recent events for this identity
    max_window_seconds = max(
        policy.enumeration_window_seconds,
        policy.harvesting_window_seconds,
        policy.repeated_failures_window_seconds,
        policy.burst_window_seconds
    )
    cutoff = now - timedelta(seconds=max_window_seconds)

    recent_events = (
        db.query(AuditEvent)
        .filter(AuditEvent.identity == identity, AuditEvent.timestamp >= cutoff)
        .all()
    )

    # 2. Suspicious Burst Check
    burst_cutoff = now - timedelta(seconds=policy.burst_window_seconds)
    burst_count = sum(1 for e in recent_events if _to_naive_utc(e.timestamp) >= burst_cutoff) + 1 # include current
    if burst_count >= policy.burst_threshold:
        signals.append({
            "rule": ReasonCode.SUSPICIOUS_BURST.value,
            "description": f"High frequency burst detected: {burst_count} requests in {policy.burst_window_seconds}s (limit: {policy.burst_threshold}).",
            "severity": "MEDIUM"
        })

    # 3. Repeated Authorization Failures Check
    fail_cutoff = now - timedelta(seconds=policy.repeated_failures_window_seconds)
    failed_attempts = sum(
        1 for e in recent_events 
        if _to_naive_utc(e.timestamp) >= fail_cutoff and (e.final_decision == "BLOCK" or e.obj_auth_result == "FAILED" or e.func_auth_result == "FAILED")
    )
    if obj_auth_status == "FAILED":
        failed_attempts += 1

    if failed_attempts >= policy.repeated_failures_threshold:
        signals.append({
            "rule": ReasonCode.REPEATED_AUTH_FAILURES.value,
            "description": f"Accumulated {failed_attempts} authorization failures within {policy.repeated_failures_window_seconds}s (limit: {policy.repeated_failures_threshold}).",
            "severity": "HIGH"
        })

    # 4. Rapid Resource Enumeration Check
    enum_cutoff = now - timedelta(seconds=policy.enumeration_window_seconds)
    enum_resources = {
        e.resource_id for e in recent_events 
        if _to_naive_utc(e.timestamp) >= enum_cutoff and e.resource_id is not None
    }
    if target_resource_id:
        enum_resources.add(target_resource_id)

    if len(enum_resources) >= policy.enumeration_threshold:
        signals.append({
            "rule": ReasonCode.ENUMERATION_PATTERN.value,
            "description": f"Rapid resource enumeration detected: {len(enum_resources)} distinct resources queried within {policy.enumeration_window_seconds}s (limit: {policy.enumeration_threshold}).",
            "severity": "HIGH"
        })

    # 5. Low-and-Slow Harvesting Check
    harvest_cutoff = now - timedelta(seconds=policy.harvesting_window_seconds)
    harvest_resources = {
        e.resource_id for e in recent_events 
        if _to_naive_utc(e.timestamp) >= harvest_cutoff and e.resource_id is not None
    }
    if target_resource_id:
        harvest_resources.add(target_resource_id)

    if len(harvest_resources) >= policy.harvesting_threshold:
        signals.append({
            "rule": ReasonCode.HARVESTING_PATTERN.value,
            "description": f"Low-and-slow harvesting detected: {len(harvest_resources)} distinct resources queried within {policy.harvesting_window_seconds}s (limit: {policy.harvesting_threshold}).",
            "severity": "HIGH"
        })

    # 6. Unusual Resource Diversity Check (across disparate owners)
    owners_touched = {
        e.resource_owner for e in recent_events
        if e.resource_owner is not None and e.resource_owner != identity
    }
    if len(owners_touched) >= 2:
        signals.append({
            "rule": ReasonCode.UNUSUAL_RESOURCE_DIVERSITY.value,
            "description": f"Unusual resource diversity: identity queried resources owned by {len(owners_touched)} distinct external identities.",
            "severity": "HIGH"
        })

    return signals
