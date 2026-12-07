from datetime import UTC, datetime, timedelta
from typing import Annotated

import jwt
from fastapi import Cookie, Depends, HTTPException, status
from pwdlib import PasswordHash

from app.config import settings
from app.db import DbSession
from app.models import User

SESSION_COOKIE = "session"
SESSION_HOURS = 12
ALGORITHM = "HS256"

password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    return password_hasher.verify(password, hashed)


# Checked when the email doesn't exist, so login always takes the same time.
DUMMY_HASH = hash_password("not-a-real-password")


def create_session_token(user_id: int) -> str:
    expires = datetime.now(UTC) + timedelta(hours=SESSION_HOURS)
    payload = {"sub": str(user_id), "exp": expires}
    return jwt.encode(payload, settings.session_secret, algorithm=ALGORITHM)


def get_current_user(
    db: DbSession,
    session: Annotated[str | None, Cookie()] = None,
) -> User:
    not_logged_in = HTTPException(status.HTTP_401_UNAUTHORIZED, "Not logged in")
    if session is None:
        raise not_logged_in
    try:
        payload = jwt.decode(session, settings.session_secret, algorithms=[ALGORITHM])
    except jwt.InvalidTokenError:  # wrong signature or expired
        raise not_logged_in
    user = db.get(User, int(payload["sub"]))
    if user is None:
        raise not_logged_in
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
