import time
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request, Response
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.models.account import Account
from backend.app.models.policy import PolicyConfig
from backend.app.schemas.account import AccountOut, AccountSummaryOut
from backend.app.core.auth import resolve_identity
from backend.app.core.permissions import verify_function_permission
from backend.app.core.object_auth import verify_object_authorization
from backend.app.core.behavioural_engine import evaluate_behavioural_signals
from backend.app.core.decision_engine import evaluate_policy_decision
from backend.app.core.audit_logger import record_audit_event
from backend.app.core.reason_codes import ReasonCode

router = APIRouter(prefix="/protected", tags=["Protected Banking API"])

def get_active_policy(db: Session) -> PolicyConfig:
    policy = db.query(PolicyConfig).filter(PolicyConfig.id == 1).first()
    if not policy:
        policy = PolicyConfig(id=1, mode="enforcement")
        db.add(policy)
        db.commit()
    return policy

@router.get("/accounts/{account_id}", response_model=AccountOut)
def get_account_detail(
    account_id: str,
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):
    """
    Protected Account Detail Endpoint.
    Enforces full APISec Weave context-aware firewall pipeline:
    1. Authentication
    2. Function-Level Authorization
    3. Object-Level Authorization & Tenant Boundary
    4. Behavioural Analysis
    5. Policy Decision
    6. Persistent Audit
    """
    start_time = time.perf_counter()
    policy = get_active_policy(db)
    client_ip = request.client.host if request.client else "127.0.0.1"

    # Step 1: Authentication
    auth_status, user, auth_reason = resolve_identity(request, db)
    identity = user.username if user else "anonymous"
    tenant_id = user.tenant_id if user else None
    role = user.role if user else None

    # Step 2: Function-Level Authorization
    if auth_status == "PASSED":
        func_auth_status, func_reason = verify_function_permission(user, "account:read_own")
    else:
        func_auth_status, func_reason = "NOT_APPLICABLE", None

    # Step 3: Lookup Account & Object-Level Authorization
    account: Optional[Account] = None
    obj_auth_status, resource_owner, obj_reason = "NOT_APPLICABLE", None, None
    if auth_status == "PASSED" and func_auth_status == "PASSED":
        account = db.query(Account).filter(Account.id == account_id).first()
        obj_auth_status, resource_owner, obj_reason = verify_object_authorization(user, account)

    # Step 4: Behavioural Analysis (Intent Graph checks)
    behavioural_signals = []
    if auth_status == "PASSED":
        behavioural_signals = evaluate_behavioural_signals(
            identity=identity,
            target_resource_id=account_id,
            obj_auth_status=obj_auth_status,
            obj_reason=obj_reason,
            db=db,
            policy=policy
        )

    # Step 5: Policy Decision Engine
    decision, reason_code, explanation = evaluate_policy_decision(
        auth_status=auth_status,
        auth_reason=auth_reason,
        func_auth_status=func_auth_status,
        func_reason=func_reason,
        obj_auth_status=obj_auth_status,
        obj_reason=obj_reason,
        behavioural_signals=behavioural_signals,
        policy_mode=policy.mode
    )

    latency_ms = (time.perf_counter() - start_time) * 1000.0

    # Step 6: Persistent Audit Logging
    audit_entry = record_audit_event(
        db=db,
        identity=identity,
        tenant_id=tenant_id,
        role=role,
        endpoint=f"/api/protected/accounts/{account_id}",
        method="GET",
        resource_id=account_id,
        resource_owner=resource_owner,
        auth_result=auth_status,
        func_auth_result=func_auth_status,
        obj_auth_result=obj_auth_status,
        behavioural_signals=behavioural_signals,
        final_decision=decision,
        reason_code=reason_code,
        policy_mode=policy.mode,
        client_ip=client_ip,
        latency_ms=latency_ms,
        is_synthetic_replay=False
    )

    # Step 7: Enforce Decision Outcome
    if decision == "BLOCK":
        status_code = status.HTTP_401_UNAUTHORIZED if auth_status != "PASSED" else status.HTTP_403_FORBIDDEN
        raise HTTPException(
            status_code=status_code,
            detail={
                "error": explanation,
                "decision": decision,
                "reason_code": reason_code.value,
                "event_id": audit_entry.event_id,
                "policy_mode": policy.mode
            }
        )

    # Decorate allowed/alerted response
    response.headers["X-APISec-Decision"] = decision
    response.headers["X-APISec-Reason"] = reason_code.value
    response.headers["X-APISec-Event-ID"] = audit_entry.event_id

    return account

@router.get("/accounts", response_model=List[AccountSummaryOut])
def list_owned_accounts(
    request: Request,
    response: Response,
    db: Session = Depends(get_db)
):
    """List only the accounts legitimately owned by the authenticated identity."""
    start_time = time.perf_counter()
    policy = get_active_policy(db)
    auth_status, user, auth_reason = resolve_identity(request, db)
    
    if auth_status != "PASSED" or not user:
        record_audit_event(
            db=db,
            identity="anonymous",
            endpoint="/api/protected/accounts",
            method="GET",
            auth_result=auth_status,
            func_auth_result="NOT_APPLICABLE",
            obj_auth_result="NOT_APPLICABLE",
            final_decision="BLOCK",
            reason_code=auth_reason or ReasonCode.UNAUTHENTICATED,
            policy_mode=policy.mode,
            latency_ms=(time.perf_counter() - start_time) * 1000.0
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "Authentication required", "reason_code": ReasonCode.UNAUTHENTICATED.value}
        )

    func_status, func_reason = verify_function_permission(user, "account:list_own")
    if func_status != "PASSED":
        record_audit_event(
            db=db,
            identity=user.username,
            tenant_id=user.tenant_id,
            role=user.role,
            endpoint="/api/protected/accounts",
            method="GET",
            auth_result="PASSED",
            func_auth_result="FAILED",
            obj_auth_result="NOT_APPLICABLE",
            final_decision="BLOCK",
            reason_code=func_reason or ReasonCode.FUNCTION_PERMISSION_DENIED,
            policy_mode=policy.mode,
            latency_ms=(time.perf_counter() - start_time) * 1000.0
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"error": "Function-level authorization denied", "reason_code": ReasonCode.FUNCTION_PERMISSION_DENIED.value}
        )

    # Scoped query strictly restricted to authenticated user
    accounts = db.query(Account).filter(Account.owner_id == user.id, Account.tenant_id == user.tenant_id).all()
    
    record_audit_event(
        db=db,
        identity=user.username,
        tenant_id=user.tenant_id,
        role=user.role,
        endpoint="/api/protected/accounts",
        method="GET",
        auth_result="PASSED",
        func_auth_result="PASSED",
        obj_auth_result="PASSED",
        final_decision="ALLOW",
        reason_code=ReasonCode.AUTHORIZED_REQUEST,
        policy_mode=policy.mode,
        latency_ms=(time.perf_counter() - start_time) * 1000.0
    )

    return accounts

@router.post("/admin-policy-action")
def test_admin_operation(request: Request, db: Session = Depends(get_db)):
    """Test endpoint requiring security_admin role to verify FLAC."""
    start_time = time.perf_counter()
    policy = get_active_policy(db)
    auth_status, user, auth_reason = resolve_identity(request, db)

    if auth_status != "PASSED" or not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "Authentication required", "reason_code": ReasonCode.UNAUTHENTICATED.value}
        )

    func_status, func_reason = verify_function_permission(user, "policy:update")
    if func_status != "PASSED":
        record_audit_event(
            db=db,
            identity=user.username,
            tenant_id=user.tenant_id,
            role=user.role,
            endpoint="/api/protected/admin-policy-action",
            method="POST",
            auth_result="PASSED",
            func_auth_result="FAILED",
            obj_auth_result="NOT_APPLICABLE",
            final_decision="BLOCK",
            reason_code=func_reason or ReasonCode.FUNCTION_PERMISSION_DENIED,
            policy_mode=policy.mode,
            latency_ms=(time.perf_counter() - start_time) * 1000.0
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"error": "Function-level permission denied: requires security_admin role", "reason_code": ReasonCode.FUNCTION_PERMISSION_DENIED.value}
        )

    return {"status": "success", "message": "Admin operation authorized"}
