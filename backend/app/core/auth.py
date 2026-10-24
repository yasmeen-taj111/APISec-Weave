import hashlib
import os
import secrets
from typing import Optional, Tuple
from fastapi import Request
from sqlalchemy.orm import Session
from backend.app.models.user import User
from backend.app.core.reason_codes import ReasonCode

def hash_password(password: str) -> str:
    """Hash password using PBKDF2-HMAC-SHA256 with a unique salt."""
    salt = secrets.token_hex(16)
    iterations = 100000
    derived = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), iterations)
    return f"pbkdf2_sha256${iterations}${salt}${derived.hex()}"

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against stored PBKDF2-HMAC-SHA256 hash."""
    try:
        parts = hashed_password.split("$")
        if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
            return False
        iterations = int(parts[1])
        salt = parts[2]
        expected_hex = parts[3]
        derived = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt.encode("utf-8"), iterations)
        return secrets.compare_digest(derived.hex(), expected_hex)
    except Exception:
        return False

def resolve_identity(request: Request, db: Session) -> Tuple[str, Optional[User], Optional[ReasonCode]]:
    """
    Extract token from Authorization header or X-Demo-Token.
    Crucially: NEVER trust X-User-Id, X-Customer-Id, or X-Tenant-Id as identity proof.
    Returns:
        (auth_status: "PASSED" | "FAILED" | "MISSING", user: Optional[User], reason: Optional[ReasonCode])
    """
    auth_header = request.headers.get("Authorization")
    demo_token_header = request.headers.get("X-Demo-Token")
    
    token = None
    if auth_header:
        parts = auth_header.split(" ")
        if len(parts) == 2 and parts[0].lower() == "bearer":
            token = parts[1].strip()
        else:
            return "FAILED", None, ReasonCode.INVALID_CREDENTIALS
    elif demo_token_header:
        token = demo_token_header.strip()

    if not token:
        return "MISSING", None, ReasonCode.UNAUTHENTICATED

    # Resolve token strictly from server database
    user = db.query(User).filter(User.demo_token == token).first()
    if not user or not user.is_active:
        return "FAILED", None, ReasonCode.INVALID_CREDENTIALS

    return "PASSED", user, None
