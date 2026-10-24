from typing import Tuple, Optional, Set
from backend.app.models.user import User
from backend.app.core.reason_codes import ReasonCode

ROLE_PERMISSIONS: dict[str, Set[str]] = {
    "customer": {
        "account:read_own",
        "account:transfer",
        "account:list_own",
    },
    "auditor": {
        "account:read_own",
        "audit:read",
        "graph:read",
        "policy:read",
    },
    "security_admin": {
        "account:read_own",
        "account:transfer",
        "account:list_own",
        "policy:read",
        "policy:update",
        "audit:read",
        "replay:execute",
        "replay:reset",
        "graph:read",
    }
}

def verify_function_permission(user: Optional[User], required_action: str) -> Tuple[str, Optional[ReasonCode]]:
    """
    Function-Level Authorization (FLAC):
    Verify whether the authenticated user's role is granted the required operation.
    """
    if not user:
        return "FAILED", ReasonCode.UNAUTHENTICATED

    user_permissions = ROLE_PERMISSIONS.get(user.role, set())
    if required_action not in user_permissions:
        return "FAILED", ReasonCode.FUNCTION_PERMISSION_DENIED

    return "PASSED", None
