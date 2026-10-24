from typing import List, Dict, Any, Tuple, Optional
from backend.app.core.reason_codes import ReasonCode

def evaluate_policy_decision(
    auth_status: str,
    auth_reason: Optional[ReasonCode],
    func_auth_status: str,
    func_reason: Optional[ReasonCode],
    obj_auth_status: str,
    obj_reason: Optional[ReasonCode],
    behavioural_signals: List[Dict[str, Any]],
    policy_mode: str = "enforcement"
) -> Tuple[str, ReasonCode, str]:
    """
    Core Policy Decision Engine.
    
    NON-NEGOTIABLE INVARIANT:
    Behavioural analysis must NEVER override failed authentication or authorization.
    Mandatory authentication, function permissions, resource ownership, and tenant-boundary
    checks remain strictly enforced in EVERY policy mode (including monitor-only mode).
    
    Returns:
        (final_decision: "ALLOW" | "ALERT" | "BLOCK", reason_code: ReasonCode, decision_explanation: str)
    """

    # 1. MANDATORY AUTHENTICATION CHECK
    if auth_status != "PASSED":
        code = auth_reason or ReasonCode.UNAUTHENTICATED
        return (
            "BLOCK",
            code,
            "Authentication failed: request lacks valid identity credentials. Mandatory security boundary enforced."
        )

    # 2. MANDATORY FUNCTION-LEVEL AUTHORIZATION CHECK
    if func_auth_status == "FAILED":
        code = func_reason or ReasonCode.FUNCTION_PERMISSION_DENIED
        return (
            "BLOCK",
            code,
            "Function-level permission denied: authenticated role does not possess the required operation privilege."
        )

    # 3. MANDATORY OBJECT-LEVEL AUTHORIZATION & TENANT BOUNDARY CHECK
    if obj_auth_status == "FAILED":
        code = obj_reason or ReasonCode.RESOURCE_OWNERSHIP_MISMATCH
        if code == ReasonCode.TENANT_BOUNDARY_VIOLATION:
            explanation = "Tenant boundary violation: access across segregated tenant environments is strictly forbidden."
        elif code == ReasonCode.RESOURCE_NOT_FOUND:
            explanation = "Resource not found or unauthorized: target resource cannot be accessed."
        else:
            explanation = "Object-level authorization denied: resource ownership verification failed (BOLA/IDOR protection)."
        return (
            "BLOCK",
            code,
            explanation
        )

    # 4. BEHAVIOURAL ANALYSIS & INTENT GRAPH CHECK (Only reached if all mandatory checks passed!)
    if behavioural_signals:
        primary_signal = behavioural_signals[0]
        signal_rule = primary_signal.get("rule", ReasonCode.BEHAVIOUR_POLICY_BLOCK.value)
        try:
            matched_reason = ReasonCode(signal_rule)
        except ValueError:
            matched_reason = ReasonCode.BEHAVIOUR_POLICY_BLOCK

        if policy_mode == "enforcement":
            return (
                "BLOCK",
                matched_reason,
                f"Behavioural firewall block: {primary_signal.get('description', 'Suspicious access pattern triggered enforcement block.')}"
            )
        else:
            # Monitor-only mode: allow request to proceed, but flag as ALERT in audit and response headers
            return (
                "ALERT",
                matched_reason,
                f"Behavioural alert (monitor-only): {primary_signal.get('description', 'Suspicious activity recorded in audit trail.')}"
            )

    # 5. ALL POLICIES SATISFIED
    return (
        "ALLOW",
        ReasonCode.AUTHORIZED_REQUEST,
        "Request authorized: identity verified, ownership validated, and behavioral patterns within baseline."
    )
