"""
Security Module — JWT Authentication + Role-Based Access Control
Implements HS256 JWT tokens with role claims
"""

from datetime import datetime, timedelta, timezone
from typing import Optional, Union
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel
import logging

from core.config import settings

logger = logging.getLogger(__name__)

# ── Password Hashing ──────────────────────────────────
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# ── OAuth2 Scheme ─────────────────────────────────────
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

# ── Role Definitions ──────────────────────────────────
class UserRole:
    DOCTOR  = "doctor"
    PATIENT = "patient"
    ADMIN   = "admin"

ROLE_PERMISSIONS = {
    UserRole.DOCTOR: [
        "analyze:read", "analyze:write",
        "rag:read", "rag:write",
        "history:read", "privacy:read",
        "metrics:read",
    ],
    UserRole.PATIENT: [
        "analyze:read", "analyze:write",
        "history:read",
    ],
    UserRole.ADMIN: [
        "analyze:read", "analyze:write",
        "rag:read", "rag:write",
        "history:read", "history:write",
        "privacy:read", "privacy:write",
        "metrics:read", "metrics:write",
        "users:read", "users:write",
        "system:admin",
    ],
}

# ── Token Schemas ─────────────────────────────────────
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    role: str
    user_id: str

class TokenData(BaseModel):
    user_id: Optional[str] = None
    role: Optional[str] = None
    email: Optional[str] = None

# ── Hashing ───────────────────────────────────────────
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

# ── Token Creation ────────────────────────────────────
def create_access_token(
    data: dict,
    expires_delta: Optional[timedelta] = None
) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire, "type": "access"})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def create_refresh_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire, "type": "refresh"})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def decode_token(token: str) -> TokenData:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return TokenData(
            user_id=payload.get("sub"),
            role=payload.get("role"),
            email=payload.get("email"),
        )
    except JWTError as e:
        logger.warning(f"Token decode error: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

# ── Current User Dependency ───────────────────────────
async def get_current_user(token: str = Depends(oauth2_scheme)) -> TokenData:
    return decode_token(token)

# ── RBAC Dependency Factory ───────────────────────────
def require_permission(permission: str):
    """
    Factory for permission-based route protection.
    Usage: @router.get("/", dependencies=[Depends(require_permission("analyze:write"))])
    """
    async def _check(current_user: TokenData = Depends(get_current_user)):
        role = current_user.role
        if role not in ROLE_PERMISSIONS:
            raise HTTPException(status_code=403, detail="Unknown role")
        if permission not in ROLE_PERMISSIONS[role]:
            raise HTTPException(
                status_code=403,
                detail=f"Role '{role}' does not have permission: {permission}"
            )
        return current_user
    return _check

def require_role(*roles: str):
    """Restrict endpoint to specific roles."""
    async def _check(current_user: TokenData = Depends(get_current_user)):
        if current_user.role not in roles:
            raise HTTPException(
                status_code=403,
                detail=f"Access restricted to roles: {', '.join(roles)}"
            )
        return current_user
    return _check
