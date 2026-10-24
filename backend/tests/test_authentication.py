import pytest
from backend.app.core.reason_codes import ReasonCode

def test_login_success(client):
    """Test successful user authentication with valid credentials."""
    res = client.post("/api/auth/login", json={"username": "alice", "password": "PasswordAlice123!"})
    assert res.status_code == 200
    data = res.json()
    assert data["token_type"] == "bearer"
    assert data["access_token"] == "demo-token-alice"
    assert data["user"]["username"] == "alice"
    assert data["user"]["role"] == "customer"

def test_login_invalid_password(client):
    """Test login failure with incorrect password."""
    res = client.post("/api/auth/login", json={"username": "alice", "password": "WrongPassword!"})
    assert res.status_code == 401
    assert res.json()["detail"]["reason_code"] == ReasonCode.INVALID_CREDENTIALS.value

def test_login_unknown_user(client):
    """Test login failure with non-existent user."""
    res = client.post("/api/auth/login", json={"username": "non_existent", "password": "Password123!"})
    assert res.status_code == 401
    assert res.json()["detail"]["reason_code"] == ReasonCode.INVALID_CREDENTIALS.value

def test_spoofed_headers_are_rejected(client, alice_headers):
    """
    SECURITY TEST: An attacker supplies client headers attempting to spoof another identity (e.g. Bob),
    while using Alice's token. The server must strictly resolve identity from server-side state.
    """
    headers = {
        **alice_headers,
        "X-User-Id": "bob",
        "X-Customer-Id": "usr_bob",
        "X-Tenant-Id": "tenant-beta"
    }
    # Alice requests her own account ACC-1001 with spoofed headers - should resolve as Alice and succeed
    res = client.get("/api/protected/accounts/ACC-1001", headers=headers)
    assert res.status_code == 200

    # Alice requests Bob's account ACC-2001 with spoofed headers - MUST FAIL because identity is Alice, NOT Bob!
    res_cross = client.get("/api/protected/accounts/ACC-2001", headers=headers)
    assert res_cross.status_code == 403
    assert res_cross.json()["detail"]["reason_code"] == ReasonCode.RESOURCE_OWNERSHIP_MISMATCH.value

def test_malformed_auth_header(client):
    """Test malformed authorization headers."""
    # Scheme not bearer
    res = client.get("/api/protected/accounts/ACC-1001", headers={"Authorization": "Basic dXNlcjpwYXNz"})
    assert res.status_code == 401

    # Empty token
    res2 = client.get("/api/protected/accounts/ACC-1001", headers={"Authorization": "Bearer "})
    assert res2.status_code == 401

    # Fake invalid token
    res3 = client.get("/api/protected/accounts/ACC-1001", headers={"Authorization": "Bearer completely-fake-token"})
    assert res3.status_code == 401
    assert res3.json()["detail"]["reason_code"] == ReasonCode.INVALID_CREDENTIALS.value
