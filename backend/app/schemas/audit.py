from typing import List, Optional, Any
from datetime import datetime, timezone
from pydantic import BaseModel, ConfigDict, field_serializer

class AuditEventOut(BaseModel):
    event_id: str
    timestamp: datetime
    identity: str
    tenant_id: Optional[str] = None
    role: Optional[str] = None
    endpoint: str
    method: str
    resource_id: Optional[str] = None
    resource_owner: Optional[str] = None
    auth_result: str
    func_auth_result: str
    obj_auth_result: str
    behavioural_signals: str
    final_decision: str
    reason_code: str
    policy_mode: str
    client_ip: Optional[str] = None
    latency_ms: float
    is_synthetic_replay: bool

    model_config = ConfigDict(from_attributes=True)

    @field_serializer("timestamp")
    def serialize_timestamp(self, dt: datetime, _info):
        if dt.tzinfo is None:
            return dt.replace(tzinfo=timezone.utc).isoformat()
        return dt.isoformat()

class MetricsSummaryOut(BaseModel):
    total_requests: int
    allowed_count: int
    alerted_count: int
    blocked_count: int
    mandatory_denials: int
    behavioural_blocks: int
    unauthorized_disclosures_prevented: int
    active_policy_mode: str
    top_reason_codes: List[dict[str, Any]]
