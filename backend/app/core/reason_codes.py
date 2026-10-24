from enum import Enum

class ReasonCode(str, Enum):
    # Mandatory Authorization & Authentication Outcomes
    AUTHORIZED_REQUEST = "AUTHORIZED_REQUEST"
    UNAUTHENTICATED = "UNAUTHENTICATED"
    INVALID_CREDENTIALS = "INVALID_CREDENTIALS"
    FUNCTION_PERMISSION_DENIED = "FUNCTION_PERMISSION_DENIED"
    RESOURCE_OWNERSHIP_MISMATCH = "RESOURCE_OWNERSHIP_MISMATCH"
    TENANT_BOUNDARY_VIOLATION = "TENANT_BOUNDARY_VIOLATION"
    RESOURCE_NOT_FOUND = "RESOURCE_NOT_FOUND"

    # Behavioural Detection Outcomes
    ENUMERATION_PATTERN = "ENUMERATION_PATTERN"
    HARVESTING_PATTERN = "HARVESTING_PATTERN"
    REPEATED_AUTH_FAILURES = "REPEATED_AUTH_FAILURES"
    SUSPICIOUS_BURST = "SUSPICIOUS_BURST"
    UNUSUAL_RESOURCE_DIVERSITY = "UNUSUAL_RESOURCE_DIVERSITY"
    BEHAVIOUR_POLICY_BLOCK = "BEHAVIOUR_POLICY_BLOCK"

REASON_CODE_DESCRIPTIONS = {
    ReasonCode.AUTHORIZED_REQUEST: "Request passed mandatory identity, ownership, tenant, and behavioural security policies.",
    ReasonCode.UNAUTHENTICATED: "Authentication credentials missing or malformed.",
    ReasonCode.INVALID_CREDENTIALS: "Provided token or credentials cannot be validated.",
    ReasonCode.FUNCTION_PERMISSION_DENIED: "Authenticated role does not possess permission for this operation.",
    ReasonCode.RESOURCE_OWNERSHIP_MISMATCH: "Target resource belongs to another customer. Broken Object Level Access (BOLA/IDOR) attempt blocked.",
    ReasonCode.TENANT_BOUNDARY_VIOLATION: "Target resource belongs to an isolated external tenant boundary. Cross-tenant traversal blocked.",
    ReasonCode.RESOURCE_NOT_FOUND: "Target resource does not exist.",
    ReasonCode.ENUMERATION_PATTERN: "Identity requested a rapid sequence of distinct resources within a brief window.",
    ReasonCode.HARVESTING_PATTERN: "Identity accumulated an abnormally high number of distinct resource requests over an extended interval.",
    ReasonCode.REPEATED_AUTH_FAILURES: "Identity accumulated multiple consecutive authorization or ownership rejections.",
    ReasonCode.SUSPICIOUS_BURST: "Request arrival rate significantly exceeds normal baseline volume.",
    ReasonCode.UNUSUAL_RESOURCE_DIVERSITY: "Identity attempted access across multiple disparate resource owners.",
    ReasonCode.BEHAVIOUR_POLICY_BLOCK: "Request blocked by active behavioural enforcement policy."
}
