
import base64
import hashlib
import hmac
import secrets
import uuid

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from .database import get_db
from . import modules


router = APIRouter()

security = HTTPBearer(auto_error=False)

SESSION_DURATION_DAYS = 30
PASSWORD_ITERATIONS = 310000


# -------------------------
# REQUEST SCHEMAS
# -------------------------

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# -------------------------
# PASSWORD HASHING
# -------------------------

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)

    password_hash = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        PASSWORD_ITERATIONS
    )

    return (
        f"pbkdf2_sha256${PASSWORD_ITERATIONS}$"
        f"{base64.b64encode(salt).decode()}$"
        f"{base64.b64encode(password_hash).decode()}"
    )


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, iterations, salt, expected_hash = stored_hash.split("$")

        if algorithm != "pbkdf2_sha256":
            return False

        salt_bytes = base64.b64decode(salt)
        expected_bytes = base64.b64decode(expected_hash)

        actual_hash = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt_bytes,
            int(iterations)
        )

        return hmac.compare_digest(actual_hash, expected_bytes)

    except (ValueError, TypeError):
        return False


# -------------------------
# USER RESPONSE
# -------------------------

def user_response(user):
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email
    }


# -------------------------
# SESSION HELPERS
# -------------------------

def create_session(db: Session, user):
    token = str(uuid.uuid4())

    session = modules.AuthSession(
        id=token,
        user_id=user.id,
        expires_at=datetime.now(timezone.utc)
        + timedelta(days=SESSION_DURATION_DAYS),
        revoked=False
    )

    db.add(session)
    db.commit()

    return token


# -------------------------
# AUTHENTICATION DEPENDENCY
# -------------------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required."
        )

    token = credentials.credentials

    session = (
        db.query(modules.AuthSession)
        .filter(
            modules.AuthSession.id == token,
            modules.AuthSession.revoked.is_(False)
        )
        .first()
    )

    if not session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session."
        )

    expires_at = session.expires_at

    # SQLite may return a timezone-naive datetime.
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= datetime.now(timezone.utc):
        session.revoked = True
        db.commit()

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please log in again."
        )

    user = (
        db.query(modules.User)
        .filter(
            modules.User.id == session.user_id,
            modules.User.is_active.is_(True)
        )
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or inactive."
        )

    return user


# -------------------------
# REGISTER
# -------------------------

@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db)
):
    name = data.name.strip()
    email = data.email.strip().lower()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Name is required."
        )

    if len(data.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters."
        )

    existing_user = (
        db.query(modules.User)
        .filter(modules.User.email == email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    user = modules.User(
        name=name,
        email=email,
        password_hash=hash_password(data.password),
        is_active=True
    )

    db.add(user)

    try:
        db.commit()
        db.refresh(user)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not create your account."
        )

    return {
        "message": "Registration successful.",
        "user": user_response(user)
    }


# -------------------------
# LOGIN
# -------------------------

@router.post("/login")
def login(
    data: LoginRequest,
    db: Session = Depends(get_db)
):
    email = data.email.strip().lower()

    user = (
        db.query(modules.User)
        .filter(modules.User.email == email)
        .first()
    )

    if not user or not verify_password(
        data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Your account is inactive."
        )

    token = create_session(db, user)

    return {
        "message": "Login successful.",
        "access_token": token,
        "token_type": "bearer",
        "user": user_response(user)
    }


# -------------------------
# GET CURRENT USER
# -------------------------

@router.get("/me")
def get_me(
    current_user=Depends(get_current_user)
):
    return {
        "user": user_response(current_user)
    }


# -------------------------
# LOGOUT
# -------------------------

@router.post("/logout")
def logout(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    if credentials:
        session = (
            db.query(modules.AuthSession)
            .filter(
                modules.AuthSession.id == credentials.credentials
            )
            .first()
        )

        if session:
            session.revoked = True
            db.commit()

    return {
        "message": "Logged out successfully."
    }
