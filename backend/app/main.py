
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl

from .database import Base, engine
from . import modules
from .auth import router as auth_router
from .auth import get_current_user
from .scanner import scan_website
from app.scanner.link_checker import check_suspicious_link

from pydantic import BaseModel, EmailStr
from app.scanner.header_ssl_checker import run_security_audit


# Create database tables
Base.metadata.create_all(bind=engine)


# Initialize FastAPI
app = FastAPI(
    title="Website Security Scanner",
    description="Website Security Analysis Platform",
    version="1.0.0"
)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:3000",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:5174",
        "http://localhost:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# Register authentication routes
app.include_router(
    auth_router,
    prefix="/api/auth",
    tags=["Authentication"]
)


# Health check
@app.get("/api/health")
async def health_check():
    return {
        "status": "success",
        "message": "Website Security Scanner Backend is Running!"
    }


# API home
@app.get("/api")
async def api_home():
    return {
        "message": "Welcome to Website Security Scanner API"
    }

@app.get("/api/scan/audit")
def scan_website(url: str):
    return run_security_audit(url)

@app.post("/api/auth/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    return {
        "message": f"If an account exists for {payload.email}, a password reset link has been generated."
    }

class ScanRequest(BaseModel):
    url: HttpUrl

class ForgotPasswordRequest(BaseModel):
    email: EmailStr


@app.post("/api/scan")
def run_scan(
    data: ScanRequest,
    current_user=Depends(get_current_user),
):
    try:
        result = scan_website(str(data.url))
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# Suspicious Link Checker
class LinkCheckRequest(BaseModel):
    url: str


@app.post("/api/check-link")
def check_link_endpoint(request: LinkCheckRequest):
    try:
        return check_suspicious_link(request.url)
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
