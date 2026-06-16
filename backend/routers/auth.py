from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from typing import Annotated
from backend.database import get_db
from backend.models.user import User
from backend.schemas.auth import LoginSchema, TokenSchema
from backend.config import settings
from passlib.context import CryptContext
from jose import jwt, JWTError
from datetime import datetime, timedelta, timezone

# Create password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Establish standard bearer security scheme
security_scheme = HTTPBearer()

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

def seed_admin_user(db: Session):
    """Seed a default administrator if user table is empty."""
    existing_user = db.query(User).first()
    if not existing_user:
        print("Seeding database with default admin user: admin@parking.com...")
        hashed_password = pwd_context.hash("admin123")
        admin = User(
            email="admin@parking.com",
            hashed_password=hashed_password,
            is_active=True
        )
        db.add(admin)
        db.commit()
        print("Admin user seeded successfully.")

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    """
    Helper to generate signed JWT token.
    Uses UTC-aware datetimes converted to explicit Unix epoch integers
    to avoid host local timezone offset bugs.
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    # Store expiration as explicit Unix epoch integer
    to_encode.update({"exp": int(expire.timestamp())})
    encoded_jwt = jwt.encode(to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return encoded_jwt

def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(security_scheme)],
    db: Annotated[Session, Depends(get_db)]
) -> User:
    """
    FastAPI Dependency to parse and validate the JWT Bearer authorization header.
    Returns the User model if valid, else raises standard 401 HTTP errors.
    """
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        email: str | None = payload.get("sub")
        if email is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token tidak valid: sub claim hilang",
                headers={"WWW-Authenticate": "Bearer"},
            )
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi Anda telah berakhir atau token tidak valid",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Pengguna tidak memiliki hak akses administrator",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Akun administrator dinonaktifkan",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    return user

@router.post("/login", response_model=TokenSchema)
def login_admin(
    payload: LoginSchema, 
    db: Annotated[Session, Depends(get_db)]
):
    """
    Authenticate administrator credentials and return access JWT tokens.
    """
    seed_admin_user(db)

    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not pwd_context.verify(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Kombinasi email atau password salah"
        )
        
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Akun admin tidak aktif"
        )

    # Generate JWT token
    access_token = create_access_token(data={"sub": user.email, "id": user.id})
    return {
        "access_token": access_token,
        "token_type": "bearer"
    }
