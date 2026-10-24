from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime
from backend.app.database import Base

def utc_now_naive():
    return datetime.now(timezone.utc).replace(tzinfo=None)

class PolicyConfig(Base):
    __tablename__ = "policy_configs"

    id = Column(Integer, primary_key=True, default=1)
    mode = Column(String, nullable=False, default="enforcement") # "monitor_only" or "enforcement"
    
    # Rapid enumeration: distinct resources accessed in short window
    enumeration_threshold = Column(Integer, nullable=False, default=4)
    enumeration_window_seconds = Column(Integer, nullable=False, default=60)
    
    # Low-and-slow harvesting: distinct resources accessed over longer window
    harvesting_threshold = Column(Integer, nullable=False, default=6)
    harvesting_window_seconds = Column(Integer, nullable=False, default=300)
    
    # Repeated authorization failures: failed object/function auth in window
    repeated_failures_threshold = Column(Integer, nullable=False, default=3)
    repeated_failures_window_seconds = Column(Integer, nullable=False, default=60)
    
    # Request burst rate: requests per window
    burst_threshold = Column(Integer, nullable=False, default=10)
    burst_window_seconds = Column(Integer, nullable=False, default=10)

    updated_at = Column(DateTime, default=utc_now_naive, onupdate=utc_now_naive)
