from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, Field, ConfigDict

class PolicyConfigOut(BaseModel):
    id: int
    mode: str
    enumeration_threshold: int
    enumeration_window_seconds: int
    harvesting_threshold: int
    harvesting_window_seconds: int
    repeated_failures_threshold: int
    repeated_failures_window_seconds: int
    burst_threshold: int
    burst_window_seconds: int
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class PolicyConfigUpdate(BaseModel):
    mode: Optional[Literal["monitor_only", "enforcement"]] = None
    enumeration_threshold: Optional[int] = Field(None, ge=1, le=100)
    enumeration_window_seconds: Optional[int] = Field(None, ge=5, le=3600)
    harvesting_threshold: Optional[int] = Field(None, ge=1, le=500)
    harvesting_window_seconds: Optional[int] = Field(None, ge=10, le=86400)
    repeated_failures_threshold: Optional[int] = Field(None, ge=1, le=50)
    repeated_failures_window_seconds: Optional[int] = Field(None, ge=5, le=3600)
    burst_threshold: Optional[int] = Field(None, ge=2, le=500)
    burst_window_seconds: Optional[int] = Field(None, ge=1, le=300)
