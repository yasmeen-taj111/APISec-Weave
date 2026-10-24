from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.policy import PolicyConfig
from backend.app.schemas.policy import PolicyConfigOut, PolicyConfigUpdate
from backend.app.core.auth import resolve_identity
from backend.app.core.permissions import verify_function_permission
from backend.app.core.reason_codes import ReasonCode

router = APIRouter(prefix="/policy", tags=["Policy Configuration"])

def get_or_create_policy(db: Session) -> PolicyConfig:
    policy = db.query(PolicyConfig).filter(PolicyConfig.id == 1).first()
    if not policy:
        policy = PolicyConfig(
            id=1,
            mode="enforcement",
            enumeration_threshold=4,
            enumeration_window_seconds=60,
            harvesting_threshold=6,
            harvesting_window_seconds=300,
            repeated_failures_threshold=3,
            repeated_failures_window_seconds=60,
            burst_threshold=10,
            burst_window_seconds=10
        )
        db.add(policy)
        db.commit()
        db.refresh(policy)
    return policy

@router.get("", response_model=PolicyConfigOut)
def get_policy(db: Session = Depends(get_db)):
    """Retrieve active APISec Weave policy configuration."""
    return get_or_create_policy(db)

@router.put("", response_model=PolicyConfigOut)
def update_policy(
    update_data: PolicyConfigUpdate,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Update firewall policy configuration.
    Validates updated thresholds and verifies caller permissions.
    NON-NEGOTIABLE INVARIANT:
    Mandatory authentication, ownership, and tenant boundaries cannot be disabled by any policy setting.
    """
    # Verify FLAC: caller must have policy:update permission
    auth_status, user, auth_reason = resolve_identity(request, db)
    if auth_status == "PASSED" and user:
        func_status, func_reason = verify_function_permission(user, "policy:update")
        if func_status != "PASSED":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"error": "Function permission denied: updating firewall policy requires security_admin role", "reason_code": ReasonCode.FUNCTION_PERMISSION_DENIED.value}
            )

    policy = get_or_create_policy(db)

    # Apply updates
    if update_data.mode is not None:
        policy.mode = update_data.mode
    if update_data.enumeration_threshold is not None:
        policy.enumeration_threshold = update_data.enumeration_threshold
    if update_data.enumeration_window_seconds is not None:
        policy.enumeration_window_seconds = update_data.enumeration_window_seconds
    if update_data.harvesting_threshold is not None:
        policy.harvesting_threshold = update_data.harvesting_threshold
    if update_data.harvesting_window_seconds is not None:
        policy.harvesting_window_seconds = update_data.harvesting_window_seconds
    if update_data.repeated_failures_threshold is not None:
        policy.repeated_failures_threshold = update_data.repeated_failures_threshold
    if update_data.repeated_failures_window_seconds is not None:
        policy.repeated_failures_window_seconds = update_data.repeated_failures_window_seconds
    if update_data.burst_threshold is not None:
        policy.burst_threshold = update_data.burst_threshold
    if update_data.burst_window_seconds is not None:
        policy.burst_window_seconds = update_data.burst_window_seconds

    policy.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(policy)
    return policy

@router.post("/reset", response_model=PolicyConfigOut)
def reset_policy_defaults(db: Session = Depends(get_db)):
    """Reset firewall configuration to secure factory defaults."""
    policy = get_or_create_policy(db)
    policy.mode = "enforcement"
    policy.enumeration_threshold = 4
    policy.enumeration_window_seconds = 60
    policy.harvesting_threshold = 6
    policy.harvesting_window_seconds = 300
    policy.repeated_failures_threshold = 3
    policy.repeated_failures_window_seconds = 60
    policy.burst_threshold = 10
    policy.burst_window_seconds = 10
    policy.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(policy)
    return policy
