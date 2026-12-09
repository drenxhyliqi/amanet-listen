from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select

from app.auth import (
    DUMMY_HASH,
    SESSION_COOKIE,
    SESSION_HOURS,
    CurrentUser,
    create_session_token,
    verify_password,
)
from app.config import settings
from app.db import DbSession
from app.models import User
from app.schemas import LoginRequest, UserOut

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=UserOut)
def login(body: LoginRequest, response: Response, db: DbSession) -> User:
    user = db.scalar(select(User).where(User.email == body.email.strip().lower()))

    # Always run the slow password check, even for unknown emails,
    # so response time doesn't give away which emails exist.
    password_ok = verify_password(
        body.password, user.password_hash if user else DUMMY_HASH
    )
    if user is None or not password_ok:
        # Same message for both cases, too.
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password")

    response.set_cookie(
        key=SESSION_COOKIE,
        value=create_session_token(user.id),
        max_age=SESSION_HOURS * 3600,
        httponly=True,  # JS can't read it, protects against XSS
        secure=settings.cookie_secure,  # sent over HTTPS only in production
        samesite="lax",  # not sent on POSTs from other sites, protects against CSRF
    )
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    # Must match set_cookie or the browser sees a different cookie.
    response.delete_cookie(
        key=SESSION_COOKIE,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
    )


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> User:
    return user
