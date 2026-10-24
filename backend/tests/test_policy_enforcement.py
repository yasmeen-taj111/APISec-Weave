import pytest
from backend.app.core.reason_codes import ReasonCode

def test_get_policy_config(client):
    """Test retrieving active policy configuration."""
    res = client.get("/api/policy")
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] in ["enforcement", "monitor_only"]
    assert data["enumeration_threshold"] > 0
    assert data["burst_threshold"] > 0

def test_customer_cannot_update_policy(client, alice_headers):
    """FLAC test: Regular customer Alice cannot update security policy."""
    res = client.put("/api/policy", json={"mode": "monitor_only"}, headers=alice_headers)
    assert res.status_code == 403
    assert res.json()["detail"]["reason_code"] == ReasonCode.FUNCTION_PERMISSION_DENIED.value

def test_admin_can_update_policy(client, admin_headers):
    """Security admin can update policy configuration within valid parameters."""
    res = client.put("/api/policy", json={"enumeration_threshold": 8}, headers=admin_headers)
    assert res.status_code == 200
    assert res.json()["enumeration_threshold"] == 8

def test_policy_input_validation(client, admin_headers):
    """Validation test: Invalid values (e.g. negative thresholds) are rejected by Pydantic."""
    res = client.put("/api/policy", json={"enumeration_threshold": -5}, headers=admin_headers)
    assert res.status_code == 422 # Pydantic validation error

def test_policy_reset(client):
    """Test resetting policy configuration to defaults."""
    res = client.post("/api/policy/reset")
    assert res.status_code == 200
    data = res.json()
    assert data["mode"] == "enforcement"
    assert data["enumeration_threshold"] == 4
