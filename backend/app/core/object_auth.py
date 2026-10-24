from typing import Tuple, Optional
from sqlalchemy.orm import Session
from backend.app.models.user import User
from backend.app.models.account import Account
from backend.app.core.reason_codes import ReasonCode

def verify_object_authorization(
    user: Optional[User],
    account: Optional[Account]
) -> Tuple[str, Optional[str], Optional[ReasonCode]]:
    """
    Object-Level Authorization (OLAC) and Tenant Boundary Verification:
    Validates resource ownership and tenant isolation.
    Returns:
        (obj_auth_status: "PASSED" | "FAILED", resource_owner_username: Optional[str], reason: Optional[ReasonCode])
    """
    if not user:
        return "FAILED", None, ReasonCode.UNAUTHENTICATED

    if not account:
        return "FAILED", None, ReasonCode.RESOURCE_NOT_FOUND

    resource_owner_name = account.owner.username if account.owner else account.owner_id

    # 1. Tenant Boundary check
    if account.tenant_id != user.tenant_id:
        return "FAILED", resource_owner_name, ReasonCode.TENANT_BOUNDARY_VIOLATION

    # 2. Resource Ownership check (Customer must own the specific account)
    if account.owner_id != user.id:
        return "FAILED", resource_owner_name, ReasonCode.RESOURCE_OWNERSHIP_MISMATCH

    return "PASSED", resource_owner_name, None
