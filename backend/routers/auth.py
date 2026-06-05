"""
Authentication API Router

Handles user registration, login, and token management.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr

from database import get_db
from services.auth_service import (
    AuthService, Token, UserCreate, UserResponse, TokenData, get_auth_service
)

router = APIRouter(prefix="/api/auth", tags=["authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


class LoginRequest(BaseModel):
    username: str
    password: str


class RegisterRequest(BaseModel):
    username: str
    email: EmailStr
    password: str


async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db=Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service)
):
    """Dependency to get current authenticated user."""
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token_data = auth_service.verify_token(token)
    if token_data is None or token_data.user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = await auth_service.get_user_by_id(db, token_data.user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


async def get_optional_user(
    token: str = Depends(oauth2_scheme),
    db=Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service)
):
    """Dependency to get current user if authenticated, None otherwise."""
    if not token:
        return None

    token_data = auth_service.verify_token(token)
    if token_data is None or token_data.user_id is None:
        return None

    return await auth_service.get_user_by_id(db, token_data.user_id)


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
async def register(
    request: RegisterRequest,
    db=Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Register a new user account.

    Returns access token on successful registration.
    """
    user_data = UserCreate(
        username=request.username,
        email=request.email,
        password=request.password
    )

    user = await auth_service.create_user(db, user_data)

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered"
        )

    # Create access token for new user
    access_token = auth_service.create_access_token(
        data={"sub": str(user["id"]), "username": user["username"]}
    )

    return Token(access_token=access_token)


@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db=Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Login with username/email and password.

    Returns access token on successful authentication.
    """
    user = await auth_service.authenticate_user(
        db, form_data.username, form_data.password
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = auth_service.create_access_token(
        data={"sub": str(user["id"]), "username": user["username"]}
    )

    return Token(access_token=access_token)


@router.post("/login/json", response_model=Token)
async def login_json(
    request: LoginRequest,
    db=Depends(get_db),
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Login with JSON body (alternative to form-based login).

    Returns access token on successful authentication.
    """
    user = await auth_service.authenticate_user(
        db, request.username, request.password
    )

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )

    access_token = auth_service.create_access_token(
        data={"sub": str(user["id"]), "username": user["username"]}
    )

    return Token(access_token=access_token)


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(
    current_user: dict = Depends(get_current_user)
):
    """Get current authenticated user's information."""
    return UserResponse(
        id=current_user["id"],
        username=current_user["username"],
        email=current_user["email"],
        is_admin=current_user["is_admin"],
        created_at=current_user["created_at"]
    )


@router.post("/logout")
async def logout():
    """
    Logout current user.

    Note: Since we use stateless JWT tokens, actual logout is handled
    client-side by removing the token. This endpoint exists for API completeness.
    """
    return {"message": "Successfully logged out"}
