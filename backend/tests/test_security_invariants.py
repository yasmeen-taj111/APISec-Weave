import pytest
from backend.app.core.reason_codes import ReasonCode
from backend.app.models.policy import PolicyConfig

def test_invariant_1_authenticated_customer_can_access_own_resource(client, alice_headers):
    """Invariant 1: Authenticated customer Alice can access her owned account ACC-1001."""
    res = client.get("/api/protected/accounts/ACC-1001", headers=alice_headers)
    assert res.status_code == 200
    data = res.json()
    assert data["id"] == "ACC-1001"
    assert data["owner_id"] == "usr_alice"
    assert data["tenant_id"] == "tenant-alpha"
    assert res.headers.get("X-APISec-Decision") == "ALLOW"
    assert res.headers.get("X-APISec-Reason") == ReasonCode.AUTHORIZED_REQUEST.value

def test_invariant_2_cross_customer_access_denied(client, alice_headers):
    """Invariant 2: Authenticated customer Alice CANNOT access Bob's account ACC-2001."""
    res = client.get("/api/protected/accounts/ACC-2001", headers=alice_headers)
    assert res.status_code == 403
    data = res.json()
    assert data["detail"]["decision"] == "BLOCK"
    assert data["detail"]["reason_code"] == ReasonCode.RESOURCE_OWNERSHIP_MISMATCH.value

def test_invariant_3_cross_tenant_access_denied(client, alice_headers):
    """Invariant 3: Cross-tenant request (Alice in Tenant Alpha -> Carol's ACC-3001 in Tenant Beta) is denied."""
    res = client.get("/api/protected/accounts/ACC-3001", headers=alice_headers)
    assert res.status_code == 403
    data = res.json()
    assert data["detail"]["decision"] == "BLOCK"
    assert data["detail"]["reason_code"] == ReasonCode.TENANT_BOUNDARY_VIOLATION.value

def test_invariant_4_unauthenticated_request_denied(client):
    """Invariant 4: Unauthenticated request is rejected with HTTP 401."""
    res = client.get("/api/protected/accounts/ACC-1001")
    assert res.status_code == 401
    data = res.json()
    assert data["detail"]["decision"] == "BLOCK"
    assert data["detail"]["reason_code"] == ReasonCode.UNAUTHENTICATED.value

def test_invariant_5_unauthorized_function_call_denied(client, alice_headers):
    """Invariant 5: Unauthorized function call (customer invoking admin policy action) is denied."""
    res = client.post("/api/protected/admin-policy-action", headers=alice_headers)
    assert res.status_code == 403
    data = res.json()
    assert data["detail"]["reason_code"] == ReasonCode.FUNCTION_PERMISSION_DENIED.value

def test_invariant_6_behavioural_score_cannot_override_mandatory_denial(client, alice_headers, db_session):
    """
    Invariant 6: Elevated behavioural score or monitor-only policy mode CANNOT
    change a mandatory authorization denial into an allow decision.
    """
    # Set policy to monitor-only mode
    policy = db_session.query(PolicyConfig).filter(PolicyConfig.id == 1).first()
    policy.mode = "monitor_only"
    db_session.commit()

    # Even in monitor_only mode, cross-customer BOLA request MUST be BLOCKED with 403!
    res = client.get("/api/protected/accounts/ACC-2001", headers=alice_headers)
    assert res.status_code == 403
    data = res.json()
    assert data["detail"]["decision"] == "BLOCK"
    assert data["detail"]["reason_code"] == ReasonCode.RESOURCE_OWNERSHIP_MISMATCH.value

    # Cross-tenant request MUST STILL be BLOCKED with 403!
    res_tenant = client.get("/api/protected/accounts/ACC-3001", headers=alice_headers)
    assert res_tenant.status_code == 403
    assert res_tenant.json()["detail"]["reason_code"] == ReasonCode.TENANT_BOUNDARY_VIOLATION.value

    # Restore enforcement mode
    policy.mode = "enforcement"
    db_session.commit()
