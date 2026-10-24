import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, Boolean, Text
from backend.app.database import Base

def utc_now_naive():
    return datetime.now(timezone.utc).replace(tzinfo=None)

class AuditEvent(Base):
    __tablename__ = "audit_events"

    event_id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()), index=True)
    timestamp = Column(DateTime, default=utc_now_naive, index=True)
    identity = Column(String, nullable=False, default="anonymous", index=True)
    tenant_id = Column(String, nullable=True, index=True)
    role = Column(String, nullable=True)
    endpoint = Column(String, nullable=False, index=True)
    method = Column(String, nullable=False, default="GET")
    resource_id = Column(String, nullable=True, index=True)
    resource_owner = Column(String, nullable=True)
    auth_result = Column(String, nullable=False, default="PASSED") # "PASSED", "FAILED", "MISSING"
    func_auth_result = Column(String, nullable=False, default="PASSED") # "PASSED", "FAILED", "NOT_APPLICABLE"
    obj_auth_result = Column(String, nullable=False, default="PASSED") # "PASSED", "FAILED", "NOT_APPLICABLE"
    behavioural_signals = Column(Text, nullable=False, default="[]") # JSON encoded list
    final_decision = Column(String, nullable=False, index=True) # "ALLOW", "ALERT", "BLOCK"
    reason_code = Column(String, nullable=False, index=True)
    policy_mode = Column(String, nullable=False, default="enforcement") # "monitor_only", "enforcement"
    client_ip = Column(String, nullable=True)
    latency_ms = Column(Float, nullable=False, default=0.0)
    is_synthetic_replay = Column(Boolean, nullable=False, default=False, index=True)
