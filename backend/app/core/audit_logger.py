import json
import uuid
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from backend.app.models.audit import AuditEvent
from backend.app.core.reason_codes import ReasonCode

def record_audit_event(
    db: Session,
    identity: str,
    endpoint: str,
    method: str,
    auth_result: str,
    func_auth_result: str,
    obj_auth_result: str,
    final_decision: str,
    reason_code: ReasonCode | str,
    policy_mode: str,
    latency_ms: float,
    tenant_id: Optional[str] = None,
    role: Optional[str] = None,
    resource_id: Optional[str] = None,
    resource_owner: Optional[str] = None,
    behavioural_signals: Optional[List[Dict[str, Any]]] = None,
    client_ip: Optional[str] = None,
    is_synthetic_replay: bool = False
) -> AuditEvent:
    """
    Persist structured audit record into the database.
    Excludes passwords, secret tokens, or sensitive response bodies.
    """
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    event = AuditEvent(
        event_id=str(uuid.uuid4()),
        timestamp=now,
        identity=identity,
        tenant_id=tenant_id,
        role=role,
        endpoint=endpoint,
        method=method,
        resource_id=resource_id,
        resource_owner=resource_owner,
        auth_result=auth_result,
        func_auth_result=func_auth_result,
        obj_auth_result=obj_auth_result,
        behavioural_signals=json.dumps(behavioural_signals or []),
        final_decision=final_decision,
        reason_code=reason_code.value if isinstance(reason_code, ReasonCode) else str(reason_code),
        policy_mode=policy_mode,
        client_ip=client_ip,
        latency_ms=round(latency_ms, 2),
        is_synthetic_replay=is_synthetic_replay
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event
