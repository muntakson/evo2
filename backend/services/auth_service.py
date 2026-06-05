"""
Authentication Service

Handles user authentication with bcrypt password hashing and JWT tokens.
"""
import logging
from datetime import datetime, timedelta
from typing import Optional

from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel

from config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[int] = None
    username: Optional[str] = None


class UserCreate(BaseModel):
    username: str
    email: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    email: str
    is_admin: bool
    created_at: datetime


class AuthService:
    """Service for handling authentication operations."""

    def __init__(self, secret_key: str = None, algorithm: str = None):
        self.secret_key = secret_key or settings.secret_key
        self.algorithm = algorithm or settings.algorithm
        self.access_token_expire_minutes = settings.access_token_expire_minutes

    def verify_password(self, plain_password: str, hashed_password: str) -> bool:
        """Verify a password against its hash."""
        return pwd_context.verify(plain_password, hashed_password)

    def hash_password(self, password: str) -> str:
        """Hash a password using bcrypt."""
        return pwd_context.hash(password)

    def create_access_token(
        self,
        data: dict,
        expires_delta: Optional[timedelta] = None
    ) -> str:
        """
        Create a JWT access token.

        Args:
            data: Payload data to encode in token
            expires_delta: Optional custom expiration time

        Returns:
            Encoded JWT token string
        """
        to_encode = data.copy()

        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=self.access_token_expire_minutes)

        to_encode.update({"exp": expire})
        encoded_jwt = jwt.encode(to_encode, self.secret_key, algorithm=self.algorithm)

        return encoded_jwt

    def verify_token(self, token: str) -> Optional[TokenData]:
        """
        Verify and decode a JWT token.

        Args:
            token: JWT token string

        Returns:
            TokenData if valid, None if invalid
        """
        try:
            payload = jwt.decode(token, self.secret_key, algorithms=[self.algorithm])
            sub = payload.get("sub")
            username: str = payload.get("username")

            if sub is None:
                return None

            # Convert sub to int (it's stored as string in JWT)
            user_id = int(sub) if isinstance(sub, str) else sub

            return TokenData(user_id=user_id, username=username)

        except JWTError as e:
            logger.warning(f"JWT verification failed: {e}")
            return None

    async def authenticate_user(
        self,
        db,
        username: str,
        password: str
    ) -> Optional[dict]:
        """
        Authenticate a user with username and password.

        Args:
            db: Database connection
            username: Username or email
            password: Plain text password

        Returns:
            User dict if authenticated, None otherwise
        """
        # Try to find user by username or email
        cursor = await db.execute(
            """
            SELECT id, username, email, password_hash, is_admin, created_at, last_login
            FROM users
            WHERE username = ? OR email = ?
            """,
            (username, username)
        )
        row = await cursor.fetchone()

        if not row:
            return None

        user = {
            'id': row[0],
            'username': row[1],
            'email': row[2],
            'password_hash': row[3],
            'is_admin': bool(row[4]),
            'created_at': row[5],
            'last_login': row[6]
        }

        if not self.verify_password(password, user['password_hash']):
            return None

        # Update last login
        await db.execute(
            "UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?",
            (user['id'],)
        )
        await db.commit()

        return user

    async def create_user(
        self,
        db,
        user_data: UserCreate
    ) -> Optional[dict]:
        """
        Create a new user.

        Args:
            db: Database connection
            user_data: User creation data

        Returns:
            Created user dict if successful, None if user exists
        """
        # Check if user already exists
        cursor = await db.execute(
            "SELECT id FROM users WHERE username = ? OR email = ?",
            (user_data.username, user_data.email)
        )
        if await cursor.fetchone():
            return None

        # Hash password and create user
        password_hash = self.hash_password(user_data.password)

        cursor = await db.execute(
            """
            INSERT INTO users (username, email, password_hash)
            VALUES (?, ?, ?)
            """,
            (user_data.username, user_data.email, password_hash)
        )
        await db.commit()

        return {
            'id': cursor.lastrowid,
            'username': user_data.username,
            'email': user_data.email,
            'is_admin': False
        }

    async def get_user_by_id(self, db, user_id: int) -> Optional[dict]:
        """Get user by ID."""
        cursor = await db.execute(
            """
            SELECT id, username, email, is_admin, created_at, last_login
            FROM users WHERE id = ?
            """,
            (user_id,)
        )
        row = await cursor.fetchone()

        if not row:
            return None

        return {
            'id': row[0],
            'username': row[1],
            'email': row[2],
            'is_admin': bool(row[3]),
            'created_at': row[4],
            'last_login': row[5]
        }


# Singleton instance
_auth_service: Optional[AuthService] = None


def get_auth_service() -> AuthService:
    """Get or create the auth service singleton."""
    global _auth_service
    if _auth_service is None:
        _auth_service = AuthService()
    return _auth_service
