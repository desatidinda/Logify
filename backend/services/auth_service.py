"""
Logify Backend - Authentication Service
JWT-based authentication with role-based access control
Milestone 8: Authentication & Authorization
"""

import logging
from datetime import datetime, timedelta
from typing import Dict, Any, Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
import os

logger = logging.getLogger(__name__)

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 480  # 8 hours


class AuthService:
    """
    Authentication Service
    JWT token management dan user authentication
    """

    def __init__(self):
        self.users_db = {
            'manager': {
                'username': 'manager',
                'email': 'manager@logify.com',
                'full_name': 'Supply Chain Manager',
                'hashed_password': self._hash_password('manager123'),
                'role': 'supply_chain_manager',
                'is_active': True
            },
            'analyst': {
                'username': 'analyst',
                'email': 'analyst@logify.com',
                'full_name': 'Business Analyst',
                'hashed_password': self._hash_password('analyst123'),
                'role': 'business_analyst',
                'is_active': True
            },
            'warehouse': {
                'username': 'warehouse',
                'email': 'warehouse@logify.com',
                'full_name': 'Warehouse Staff',
                'hashed_password': self._hash_password('warehouse123'),
                'role': 'warehouse_staff',
                'is_active': True
            },
            'admin': {
                'username': 'admin',
                'email': 'admin@logify.com',
                'full_name': 'Administrator',
                'hashed_password': self._hash_password('admin123'),
                'role': 'admin',
                'is_active': True
            }
        }
        self.service_metadata = {
            'service_name': 'authentication',
            'status': 'ready',
            'initialized_at': datetime.now().isoformat()
        }

    def _hash_password(self, password: str) -> str:
        """Hash password menggunakan bcrypt"""
        return pwd_context.hash(password)

    def _verify_password(self, plain_password: str, hashed_password: str) -> bool:
        """Verify password"""
        return pwd_context.verify(plain_password, hashed_password)

    async def authenticate_user(self, username: str, password: str) -> Optional[Dict[str, Any]]:
        """
        Authenticate user dengan username & password

        Returns user object jika berhasil, None jika gagal
        """
        try:
            if username not in self.users_db:
                logger.warning(f"⚠️  Login attempt with non-existent user: {username}")
                return None

            user = self.users_db[username]

            if not self._verify_password(password, user['hashed_password']):
                logger.warning(f"⚠️  Failed login attempt for user: {username}")
                return None

            if not user['is_active']:
                logger.warning(f"⚠️  Login attempt with inactive user: {username}")
                return None

            logger.info(f"✅ User authenticated: {username}")
            return {
                'username': user['username'],
                'email': user['email'],
                'full_name': user['full_name'],
                'role': user['role']
            }

        except Exception as e:
            logger.error(f"❌ Authentication error: {str(e)}")
            return None

    def create_access_token(self, data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
        """
        Create JWT access token

        Parameters:
        - data: User data untuk token
        - expires_delta: Custom expiration time

        Returns: JWT token string
        """
        try:
            to_encode = data.copy()

            if expires_delta:
                expire = datetime.utcnow() + expires_delta
            else:
                expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

            to_encode.update({"exp": expire})
            encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

            logger.info(f"✅ Token created for user: {data.get('sub')}")
            return encoded_jwt

        except Exception as e:
            logger.error(f"❌ Token creation error: {str(e)}")
            raise

    def verify_token(self, token: str) -> Optional[Dict[str, Any]]:
        """
        Verify & decode JWT token

        Returns token data jika valid, None jika invalid
        """
        try:
            payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
            username: str = payload.get("sub")

            if username is None:
                logger.warning("⚠️  Invalid token: no username")
                return None

            logger.info(f"✅ Token verified for user: {username}")
            return payload

        except JWTError as e:
            logger.warning(f"⚠️  Token verification failed: {str(e)}")
            return None
        except Exception as e:
            logger.error(f"❌ Token verification error: {str(e)}")
            return None

    def get_user(self, username: str) -> Optional[Dict[str, Any]]:
        """Get user info"""
        if username in self.users_db:
            user = self.users_db[username]
            return {
                'username': user['username'],
                'email': user['email'],
                'full_name': user['full_name'],
                'role': user['role'],
                'is_active': user['is_active']
            }
        return None

    def get_metadata(self) -> Dict[str, Any]:
        """Get service metadata"""
        return {
            **self.service_metadata,
            'total_users': len(self.users_db),
            'token_expiry_minutes': ACCESS_TOKEN_EXPIRE_MINUTES
        }


# Singleton instance
_auth_service = None


def get_auth_service() -> AuthService:
    """Get or create auth service instance"""
    global _auth_service
    if _auth_service is None:
        _auth_service = AuthService()
    return _auth_service
