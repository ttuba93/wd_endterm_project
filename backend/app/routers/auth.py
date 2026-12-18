import datetime as dt

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import config
from ..database import get_db
from ..models import RevokedToken, User
from ..schemas import AccessToken, LoginIn, RefreshIn, RegisterIn, TokenPair, UserOut
from ..security import create_token, decode_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email is already registered")
    user = User(
        email=email,
        username=data.username,
        password_hash=hash_password(data.password),
        role="admin" if email in config.ADMIN_EMAILS else "user",
    )
    db.add(user)
    db.commit()
    return user


@router.post("/login", response_model=TokenPair)
def login(data: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED, "Invalid email or password", headers={"WWW-Authenticate": "Bearer"}
        )
    return TokenPair(
        access=create_token(user.id, "access", config.ACCESS_TOKEN_MINUTES),
        refresh=create_token(user.id, "refresh", config.REFRESH_TOKEN_MINUTES),
    )


@router.post("/refresh", response_model=AccessToken)
def refresh(data: RefreshIn, db: Session = Depends(get_db)):
    payload = decode_token(data.refresh, "refresh")
    if db.get(RevokedToken, payload["jti"]):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED, "Token has been revoked", headers={"WWW-Authenticate": "Bearer"}
        )
    user = db.get(User, int(payload["sub"]))
    if user is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED, "User no longer exists", headers={"WWW-Authenticate": "Bearer"}
        )
    return AccessToken(access=create_token(user.id, "access", config.ACCESS_TOKEN_MINUTES))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(data: RefreshIn, db: Session = Depends(get_db)):
    try:
        payload = decode_token(data.refresh, "refresh")
    except HTTPException:
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    if not db.get(RevokedToken, payload["jti"]):
        db.add(
            RevokedToken(
                jti=payload["jti"],
                expires_at=dt.datetime.fromtimestamp(payload["exp"], tz=dt.timezone.utc),
            )
        )
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
