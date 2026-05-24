"""
Logify Backend - Auth Router
Authentication endpoints
Milestone 8: Authentication & Authorization
"""

from fastapi import APIRouter, HTTPException, Depends, status, Header
from fastapi.security import HTTPBearer
from pydantic import BaseModel
from typing import Dict, Any, Optional
from datetime import datetime
import logging

from services.auth_service import get_auth_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)

security = HTTPBearer()

async def get_token_from_header(authorization: Optional[str] = Header(None)) -> str:
    """Extract token from Authorization header"""
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authorization header",
            headers={"WWW-Authenticate": "Bearer"}
        )
    parts = authorization.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header",
            headers={"WWW-Authenticate": "Bearer"}
        )
    return parts[1]


class LoginRequest(BaseModel):
    """Login request model"""
    username: str
    password: str


class TokenResponse(BaseModel):
    """Token response model"""
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


@router.post("/login", response_model=TokenResponse)
async def login(request: LoginRequest) -> Dict[str, Any]:
    """
    Login dengan username & password

    Returns JWT token untuk API access

    **Demo Users:**
    - username: `manager` / password: `manager123` (Supply Chain Manager)
    - username: `analyst` / password: `analyst123` (Business Analyst)
    - username: `warehouse` / password: `warehouse123` (Warehouse Staff)
    - username: `admin` / password: `admin123` (Administrator)
    """
    try:
        logger.info(f"🔐 Login attempt for user: {request.username}")

        auth_service = get_auth_service()

        # Authenticate user
        user = await auth_service.authenticate_user(request.username, request.password)

        if not user:
            logger.warning(f"❌ Authentication failed for: {request.username}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid username or password",
                headers={"WWW-Authenticate": "Bearer"}
            )

        # Create token
        token = auth_service.create_access_token(data={"sub": user['username'], "role": user['role']})

        logger.info(f"✅ Login successful for: {request.username}")

        return {
            "access_token": token,
            "token_type": "bearer",
            "user": user
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Login error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Login failed: {str(e)}"
        )


@router.get("/me")
async def get_current_user(token: str = Depends(get_token_from_header)) -> Dict[str, Any]:
    """
    Get current authenticated user info

    Requires Bearer token dalam Authorization header
    """
    try:
        auth_service = get_auth_service()

        # Verify token
        token_data = auth_service.verify_token(token)

        if not token_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token",
                headers={"WWW-Authenticate": "Bearer"}
            )

        username = token_data.get("sub")
        user = auth_service.get_user(username)

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )

        logger.info(f"✅ Retrieved user info: {username}")

        return user

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error: {str(e)}"
        )


@router.get("/verify")
async def verify_token(token: str = Depends(get_token_from_header)) -> Dict[str, Any]:
    """
    Verify token validity

    Returns token claims jika valid
    """
    try:
        auth_service = get_auth_service()

        # Verify token
        token_data = auth_service.verify_token(token)

        if not token_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token",
                headers={"WWW-Authenticate": "Bearer"}
            )

        logger.info("✅ Token verified successfully")

        return {
            "valid": True,
            "data": token_data,
            "timestamp": datetime.now().isoformat()
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error: {str(e)}"
        )


@router.get("/users")
async def list_demo_users() -> Dict[str, Any]:
    """
    List available demo users untuk testing

    **PRODUCTION NOTE:** This endpoint should be removed in production!
    """
    logger.info("📋 Listing demo users")

    return {
        "demo_users": [
            {
                "username": "manager",
                "password": "manager123",
                "role": "supply_chain_manager",
                "description": "Supply Chain Manager - Full access"
            },
            {
                "username": "analyst",
                "password": "analyst123",
                "role": "business_analyst",
                "description": "Business Analyst - Read-only analysis"
            },
            {
                "username": "warehouse",
                "password": "warehouse123",
                "role": "warehouse_staff",
                "description": "Warehouse Staff - Execution only"
            },
            {
                "username": "admin",
                "password": "admin123",
                "role": "admin",
                "description": "Administrator - System access"
            }
        ],
        "note": "For testing only - remove in production"
    }


@router.get("/status")
async def get_auth_status() -> Dict[str, Any]:
    """Get authentication service status"""
    try:
        auth_service = get_auth_service()

        return {
            "status": "success",
            "service": auth_service.get_metadata(),
            "timestamp": datetime.now().isoformat()
        }

    except Exception as e:
        logger.error(f"❌ Error: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error: {str(e)}"
        )
