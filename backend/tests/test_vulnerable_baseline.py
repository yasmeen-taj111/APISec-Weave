import pytest
from backend.app.core.reason_codes import ReasonCode

def test_vulnerable_baseline_requires_auth(client):
    """Test that vulnerable baseline still requires authentication."""
    res = client.get("/api/vulnerable/accounts/ACC-1001")
    assert res.status_code == 401

def test_vulnerable_baseline_demonstrates_bola(client, alice_headers):
    """
    Comparison test:
    Vulnerable Baseline leaks Bob's account to Alice.
    Protected API blocks Alice from accessing Bob's account.
    """
    # 1. Query vulnerable baseline for Bob's ACC-2001
    vuln_res = client.get("/api/vulnerable/accounts/ACC-2001", headers=alice_headers)
    assert vuln_res.status_code == 200
    vuln_data = vuln_res.json()
    assert vuln_data["is_vulnerable_baseline"] is True
    assert vuln_data["unauthorized_disclosure_observed"] is True
    assert vuln_data["account"]["id"] == "ACC-2001"
    assert vuln_data["actual_resource_owner"] == "bob"

    # 2. Query protected API for the exact same resource ACC-2001
    prot_res = client.get("/api/protected/accounts/ACC-2001", headers=alice_headers)
    assert prot_res.status_code == 403
    assert prot_res.json()["detail"]["reason_code"] == ReasonCode.RESOURCE_OWNERSHIP_MISMATCH.value

def test_vulnerable_baseline_cross_tenant_leak(client, alice_headers):
    """
    Comparison test:
    Vulnerable Baseline leaks Carol's Tenant Beta account to Alice.
    Protected API blocks Alice with TENANT_BOUNDARY_VIOLATION.
    """
    # Vulnerable baseline leaks cross-tenant resource ACC-3001
    vuln_res = client.get("/api/vulnerable/accounts/ACC-3001", headers=alice_headers)
    assert vuln_res.status_code == 200
    assert vuln_res.json()["unauthorized_disclosure_observed"] is True

    # Protected API denies cross-tenant traversal
    prot_res = client.get("/api/protected/accounts/ACC-3001", headers=alice_headers)
    assert prot_res.status_code == 403
    assert prot_res.json()["detail"]["reason_code"] == ReasonCode.TENANT_BOUNDARY_VIOLATION.value
