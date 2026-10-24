from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.schemas.auth import LoginRequest, TokenResponse, UserOut
from backend.app.core.auth import verify_password, resolve_identity
from backend.app.core.reason_codes import ReasonCode

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
def login(creds: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate user with username and password, returning token."""
    user = db.query(User).filter(User.username == creds.username).first()
    if not user or not verify_password(creds.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "Invalid username or password", "reason_code": ReasonCode.INVALID_CREDENTIALS.value}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={"error": "User account inactive", "reason_code": ReasonCode.INVALID_CREDENTIALS.value}
        )

    return TokenResponse(
        access_token=user.demo_token or f"token-{user.username}",
        token_type="bearer",
        user=UserOut.model_validate(user)
    )

@router.get("/me", response_model=UserOut)
def get_current_user(request: Request, db: Session = Depends(get_db)):
    """Retrieve authenticated user identity."""
    auth_status, user, reason = resolve_identity(request, db)
    if auth_status != "PASSED" or not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "Unauthenticated or invalid token", "reason_code": reason.value if reason else ReasonCode.UNAUTHENTICATED.value}
        )
    return UserOut.model_validate(user)

@router.get("/demo-users", response_model=list[UserOut])
def get_demo_users(db: Session = Depends(get_db)):
    """Helper for demo UI to list synthetic identities and preconfigured tokens."""
    users = db.query(User).all()
    return [UserOut.model_validate(u) for u in users]
