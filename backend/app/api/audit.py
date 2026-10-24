from datetime import datetime
from typing import List, Optional, Any
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from backend.app.database import get_db
from backend.app.models.audit import AuditEvent
from backend.app.models.policy import PolicyConfig
from backend.app.schemas.audit import AuditEventOut, MetricsSummaryOut
from backend.app.core.reason_codes import ReasonCode

router = APIRouter(prefix="/audit", tags=["Audit and Investigations"])

@router.get("/events", response_model=List[AuditEventOut])
def get_audit_events(
    identity: Optional[str] = Query(None, description="Filter by identity / username"),
    decision: Optional[str] = Query(None, description="Filter by decision: ALLOW, ALERT, BLOCK"),
    reason_code: Optional[str] = Query(None, description="Filter by reason code"),
    endpoint: Optional[str] = Query(None, description="Filter by endpoint substring"),
    include_replay: bool = Query(True, description="Whether to include synthetic replay events"),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db)
):
    """Retrieve persisted audit events with comprehensive operational filters."""
    query = db.query(AuditEvent)

    if not include_replay:
        query = query.filter(AuditEvent.is_synthetic_replay == False)

    if identity:
        query = query.filter(AuditEvent.identity == identity)

    if decision:
        query = query.filter(AuditEvent.final_decision == decision.upper())

    if reason_code:
        query = query.filter(AuditEvent.reason_code == reason_code)

    if endpoint:
        query = query.filter(AuditEvent.endpoint.ilike(f"%{endpoint}%"))

    events = query.order_by(desc(AuditEvent.timestamp)).offset(offset).limit(limit).all()
    return events

@router.get("/metrics", response_model=MetricsSummaryOut)
def get_audit_metrics(db: Session = Depends(get_db)):
    """Calculate real-time operational security metrics from the persistent audit store."""
    policy = db.query(PolicyConfig).filter(PolicyConfig.id == 1).first()
    active_mode = policy.mode if policy else "enforcement"

    total = db.query(func.count(AuditEvent.event_id)).scalar() or 0
    allowed = db.query(func.count(AuditEvent.event_id)).filter(AuditEvent.final_decision == "ALLOW").scalar() or 0
    alerted = db.query(func.count(AuditEvent.event_id)).filter(AuditEvent.final_decision == "ALERT").scalar() or 0
    blocked = db.query(func.count(AuditEvent.event_id)).filter(AuditEvent.final_decision == "BLOCK").scalar() or 0

    # Mandatory denials: failed auth or failed obj/tenant auth
    mandatory_denials = (
        db.query(func.count(AuditEvent.event_id))
        .filter(
            AuditEvent.final_decision == "BLOCK",
            AuditEvent.reason_code.in_([
                ReasonCode.UNAUTHENTICATED.value,
                ReasonCode.INVALID_CREDENTIALS.value,
                ReasonCode.FUNCTION_PERMISSION_DENIED.value,
                ReasonCode.RESOURCE_OWNERSHIP_MISMATCH.value,
                ReasonCode.TENANT_BOUNDARY_VIOLATION.value
            ])
        )
        .scalar() or 0
    )

    # Behavioural blocks: passed mandatory, but blocked by behavioural policy
    behavioural_blocks = (
        db.query(func.count(AuditEvent.event_id))
        .filter(
            AuditEvent.final_decision == "BLOCK",
            AuditEvent.reason_code.in_([
                ReasonCode.ENUMERATION_PATTERN.value,
                ReasonCode.HARVESTING_PATTERN.value,
                ReasonCode.REPEATED_AUTH_FAILURES.value,
                ReasonCode.SUSPICIOUS_BURST.value,
                ReasonCode.UNUSUAL_RESOURCE_DIVERSITY.value,
                ReasonCode.BEHAVIOUR_POLICY_BLOCK.value
            ])
        )
        .scalar() or 0
    )

    # Disclosures prevented: requests that attempted to access another customer or tenant resource but were blocked
    unauthorized_disclosures_prevented = (
        db.query(func.count(AuditEvent.event_id))
        .filter(
            AuditEvent.final_decision == "BLOCK",
            AuditEvent.reason_code.in_([
                ReasonCode.RESOURCE_OWNERSHIP_MISMATCH.value,
                ReasonCode.TENANT_BOUNDARY_VIOLATION.value
            ])
        )
        .scalar() or 0
    )

    # Top reason codes
    reason_counts = (
        db.query(AuditEvent.reason_code, func.count(AuditEvent.event_id).label("count"))
        .group_by(AuditEvent.reason_code)
        .order_by(desc("count"))
        .limit(8)
        .all()
    )
    top_reasons = [{"code": r[0], "count": r[1]} for r in reason_counts]

    return MetricsSummaryOut(
        total_requests=total,
        allowed_count=allowed,
        alerted_count=alerted,
        blocked_count=blocked,
        mandatory_denials=mandatory_denials,
        behavioural_blocks=behavioural_blocks,
        unauthorized_disclosures_prevented=unauthorized_disclosures_prevented,
        active_policy_mode=active_mode,
        top_reason_codes=top_reasons
    )

@router.get("/events/{event_id}", response_model=AuditEventOut)
def get_audit_event_detail(event_id: str, db: Session = Depends(get_db)):
    """Retrieve detailed record of a specific audit event."""
    event = db.query(AuditEvent).filter(AuditEvent.event_id == event_id).first()
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Audit event not found")
    return event

@router.delete("/events")
def clear_audit_events(db: Session = Depends(get_db)):
    """Clear audit store (for demo testing and scenario resets)."""
    deleted = db.query(AuditEvent).delete()
    db.commit()
    return {"status": "cleared", "deleted_count": deleted}
