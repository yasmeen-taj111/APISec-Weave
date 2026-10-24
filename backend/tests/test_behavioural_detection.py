import pytest
from backend.app.core.reason_codes import ReasonCode
from backend.app.models.policy import PolicyConfig

def test_repeated_authorization_failures_trigger_signal(client, eve_headers, db_session):
    """
    Test that repeated failed authorization attempts accumulate and trigger
    REPEATED_AUTH_FAILURES detection.
    """
    policy = db_session.query(PolicyConfig).filter(PolicyConfig.id == 1).first()
    policy.repeated_failures_threshold = 3
    db_session.commit()

    # Attempt 1: Fail
    res1 = client.get("/api/protected/accounts/ACC-1001", headers=eve_headers)
    assert res1.status_code == 403

    # Attempt 2: Fail
    res2 = client.get("/api/protected/accounts/ACC-1002", headers=eve_headers)
    assert res2.status_code == 403

    # Attempt 3: Fail - threshold reached!
    res3 = client.get("/api/protected/accounts/ACC-2001", headers=eve_headers)
    assert res3.status_code == 403
    # Check that audit recorded repeated failure signal
    events = client.get("/api/audit/events?identity=eve_attacker").json()
    latest_event = events[0]
    assert "REPEATED_AUTH_FAILURES" in latest_event["behavioural_signals"]

def test_rapid_resource_enumeration_trigger(client, eve_headers, db_session):
    """
    Test that querying multiple distinct resources within window triggers
    ENUMERATION_PATTERN detection.
    """
    policy = db_session.query(PolicyConfig).filter(PolicyConfig.id == 1).first()
    policy.enumeration_threshold = 4
    db_session.commit()

    resources = ["ACC-9001", "ACC-1001", "ACC-1002", "ACC-2001"]
    for r in resources:
        client.get(f"/api/protected/accounts/{r}", headers=eve_headers)

    # Check audit events
    events = client.get("/api/audit/events?identity=eve_attacker").json()
    latest = events[0]
    assert "ENUMERATION_PATTERN" in latest["behavioural_signals"]

def test_legitimate_burst_on_owned_resources_not_falsely_blocked(client, alice_headers, db_session):
    """
    Test that an authenticated user performing multiple queries on owned resources
    is not falsely blocked (False Positive Prevention).
    """
    for _ in range(5):
        res = client.get("/api/protected/accounts/ACC-1001", headers=alice_headers)
        assert res.status_code == 200
        assert res.headers.get("X-APISec-Decision") in ["ALLOW", "ALERT"]
        assert res.json()["id"] == "ACC-1001"

def test_monitor_only_mode_behavioural_alert(client, eve_headers, db_session):
    """
    Test that in monitor_only mode, behavioural anomalies generate an ALERT
    decision without blocking if mandatory authorization passed.
    """
    policy = db_session.query(PolicyConfig).filter(PolicyConfig.id == 1).first()
    policy.mode = "monitor_only"
    policy.burst_threshold = 3
    db_session.commit()

    # Eve queries owned account ACC-9001 multiple times to trigger burst
    for _ in range(4):
        res = client.get("/api/protected/accounts/ACC-9001", headers=eve_headers)
    
    # In monitor-only mode, the burst on owned resource should produce HTTP 200 with ALERT
    assert res.status_code == 200
    assert res.headers.get("X-APISec-Decision") == "ALERT"

    # Restore default enforcement mode
    policy.mode = "enforcement"
    policy.burst_threshold = 10
    db_session.commit()
