"""
Authentication Router
POST /api/v1/auth/login    — email+password → JWT tokens
POST /api/v1/auth/register — create account
POST /api/v1/auth/refresh  — refresh access token
GET  /api/v1/auth/me       — current user profile
"""

from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import timedelta
import logging

from core.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token, decode_token,
    get_current_user, TokenData, Token, UserRole
)
from core.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

# ── In-memory user store (replace with MongoDB in production) ──
DEMO_USERS = {
    "dr.sharma@aiims.edu": {
        "id": "usr_001",
        "name": "Dr. Anjali Sharma",
        "email": "dr.sharma@aiims.edu",
        "password_hash": hash_password("ClinicalMind2024"),
        "role": UserRole.DOCTOR,
        "department": "Cardiology",
        "institution": "AIIMS Delhi",
    },
    "p.kumar@gmail.com": {
        "id": "usr_002",
        "name": "Rohit Kumar",
        "email": "p.kumar@gmail.com",
        "password_hash": hash_password("ClinicalMind2024"),
        "role": UserRole.PATIENT,
        "department": None,
        "institution": None,
    },
    "admin@clinicalmind.io": {
        "id": "usr_003",
        "name": "Super Admin",
        "email": "admin@clinicalmind.io",
        "password_hash": hash_password("ClinicalMind2024"),
        "role": UserRole.ADMIN,
        "department": "IT/Security",
        "institution": "ClinicalMind",
    },
}

# ── Schemas ───────────────────────────────────────────
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "patient"
    department: Optional[str] = None
    institution: Optional[str] = None

class UserProfile(BaseModel):
    id: str
    name: str
    email: str
    role: str
    department: Optional[str]
    institution: Optional[str]

# ── Login ─────────────────────────────────────────────
@router.post("/login", response_model=Token)
async def login(form_data: LoginRequest):
    user = DEMO_USERS.get(form_data.email)
    if not user or not verify_password(form_data.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    token_data = {"sub": user["id"], "role": user["role"], "email": user["email"]}
    access_token  = create_access_token(token_data)
    refresh_token = create_refresh_token(token_data)

    logger.info(f"Login: {user['email']} (role={user['role']})")

    return Token(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        role=user["role"],
        user_id=user["id"],
    )

# ── OAuth2 form-based login (for /docs Swagger UI) ────
@router.post("/token", response_model=Token, include_in_schema=False)
async def login_form(form_data: OAuth2PasswordRequestForm = Depends()):
    return await login(LoginRequest(email=form_data.username, password=form_data.password))

# ── Register ──────────────────────────────────────────
@router.post("/register", status_code=201)
async def register(data: RegisterRequest):
    if data.email in DEMO_USERS:
        raise HTTPException(status_code=409, detail="Email already registered")
    if data.role not in [UserRole.DOCTOR, UserRole.PATIENT]:
        raise HTTPException(status_code=400, detail="Invalid role (doctor or patient only)")

    new_user = {
        "id": f"usr_{len(DEMO_USERS)+1:03d}",
        "name": data.name,
        "email": data.email,
        "password_hash": hash_password(data.password),
        "role": data.role,
        "department": data.department,
        "institution": data.institution,
    }
    DEMO_USERS[data.email] = new_user
    logger.info(f"New registration: {data.email} (role={data.role})")
    return {"message": "Account created successfully", "user_id": new_user["id"]}

# ── Current User Profile ──────────────────────────────
@router.get("/me", response_model=UserProfile)
async def get_me(current_user: TokenData = Depends(get_current_user)):
    for user in DEMO_USERS.values():
        if user["id"] == current_user.user_id:
            return UserProfile(**{k: user[k] for k in UserProfile.model_fields})
    raise HTTPException(status_code=404, detail="User not found")

# ── Token Refresh ─────────────────────────────────────
@router.post("/refresh")
async def refresh_token(token: str):
    token_data = decode_token(token)
    new_access = create_access_token({
        "sub": token_data.user_id,
        "role": token_data.role,
        "email": token_data.email,
    })
    return {"access_token": new_access, "token_type": "bearer"}
