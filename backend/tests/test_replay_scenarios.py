import pytest

def test_list_replay_scenarios(client):
    """Test retrieving list of all predefined Attack Replay Lab scenarios."""
    res = client.get("/api/replay/scenarios")
    assert res.status_code == 200
    scenarios = res.json()
    assert len(scenarios) == 7
    ids = {s["id"] for s in scenarios}
    assert "legitimate_account_access" in ids
    assert "cross_customer_access" in ids
    assert "cross_tenant_access" in ids
    assert "rapid_resource_enumeration" in ids
    assert "low_and_slow_harvesting" in ids
    assert "repeated_auth_failures" in ids
    assert "legitimate_high_volume" in ids

def test_run_cross_customer_scenario(client):
    """Test executing the cross_customer_access replay scenario."""
    res = client.post("/api/replay/run/cross_customer_access")
    assert res.status_code == 200
    data = res.json()
    assert data["scenario_id"] == "cross_customer_access"
    assert data["baseline_disclosures"] == 1
    assert data["protected_disclosures"] == 0
    assert data["passed_invariant"] is True
    assert data["status"] == "PASSED"
    assert len(data["steps"]) == 2

def test_run_cross_tenant_scenario(client):
    """Test executing the cross_tenant_access replay scenario."""
    res = client.post("/api/replay/run/cross_tenant_access")
    assert res.status_code == 200
    data = res.json()
    assert data["scenario_id"] == "cross_tenant_access"
    assert data["baseline_disclosures"] == 1
    assert data["protected_disclosures"] == 0
    assert data["passed_invariant"] is True
    assert data["status"] == "PASSED"

def test_run_legitimate_high_volume_scenario(client):
    """Test legitimate high volume scenario: zero false positives and zero protected disclosures."""
    res = client.post("/api/replay/run/legitimate_high_volume")
    assert res.status_code == 200
    data = res.json()
    assert data["protected_disclosures"] == 0
    assert data["false_positives"] == 0
    assert data["passed_invariant"] is True

def test_replay_reset_state(client):
    """Test that replay reset endpoint cleanly restores the database demo state."""
    res = client.post("/api/replay/reset")
    assert res.status_code == 200
    assert res.json()["status"] == "success"
