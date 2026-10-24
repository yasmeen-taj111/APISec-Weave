from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.account import Account
from backend.app.core.auth import resolve_identity
from backend.app.core.reason_codes import ReasonCode

router = APIRouter(prefix="/vulnerable", tags=["Educational Vulnerable Baseline"])

@router.get("/accounts/{account_id}")
def vulnerable_get_account_detail(
    account_id: str,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    DELIBERATELY VULNERABLE EDUCATIONAL BASELINE (LOCAL ONLY).
    Demonstrates Broken Object Level Authorization (BOLA / IDOR - OWASP API1:2023).
    
    This implementation checks authentication, but FAILS to verify that the
    authenticated user actually owns or is permitted to view the requested resource.
    An authenticated customer (e.g. Alice) can access any other customer's account (e.g. Bob's ACC-2001)
    or even cross-tenant accounts (e.g. Carol's ACC-3001) simply by supplying their ID in the path.
    """
    auth_status, user, reason = resolve_identity(request, db)
    if auth_status != "PASSED" or not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "Authentication required", "reason_code": ReasonCode.UNAUTHENTICATED.value}
        )

    # VULNERABILITY: Direct object reference with NO ownership or tenant validation!
    account = db.query(Account).filter(Account.id == account_id).first()
    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"error": "Account not found", "reason_code": ReasonCode.RESOURCE_NOT_FOUND.value}
        )

    # Flag whether unauthorized disclosure occurred for replay metrics
    is_unauthorized_disclosure = (account.owner_id != user.id)

    return {
        "_baseline_warning": "DELIBERATELY_VULNERABLE_LOCAL_BASELINE",
        "is_vulnerable_baseline": True,
        "unauthorized_disclosure_observed": is_unauthorized_disclosure,
        "authenticated_requester": user.username,
        "requester_tenant": user.tenant_id,
        "actual_resource_owner": account.owner.username if account.owner else account.owner_id,
        "resource_tenant": account.tenant_id,
        "account": {
            "id": account.id,
            "owner_id": account.owner_id,
            "tenant_id": account.tenant_id,
            "account_type": account.account_type,
            "account_number": account.account_number,
            "balance": account.balance,
            "currency": account.currency,
            "status": account.status,
            "created_at": account.created_at.isoformat() if account.created_at else None,
            "transactions": [
                {
                    "id": t.id,
                    "description": t.description,
                    "amount": t.amount,
                    "transaction_type": t.transaction_type,
                    "timestamp": t.timestamp.isoformat() if t.timestamp else None
                }
                for t in account.transactions
            ]
        }
    }

@router.get("/accounts")
def vulnerable_list_all_accounts(
    request: Request,
    db: Session = Depends(get_db)
):
    """Vulnerable endpoint listing all customer accounts across all tenants without authorization."""
    auth_status, user, reason = resolve_identity(request, db)
    if auth_status != "PASSED" or not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "Authentication required", "reason_code": ReasonCode.UNAUTHENTICATED.value}
        )

    accounts = db.query(Account).all()
    return {
        "_baseline_warning": "DELIBERATELY_VULNERABLE_LOCAL_BASELINE",
        "accounts": [
            {
                "id": a.id,
                "owner_id": a.owner_id,
                "tenant_id": a.tenant_id,
                "account_type": a.account_type,
                "balance": a.balance,
                "currency": a.currency
            }
            for a in accounts
        ]
    }
