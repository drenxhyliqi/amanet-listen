from collections.abc import Generator
from typing import Annotated

from fastapi import Depends
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings

# Database engine that talks with the database.
engine = create_engine(settings.sqlalchemy_database_url, pool_pre_ping=True)

# A factory that creates a new session (a "unit of work" with the database).
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """Parent class for all our table models."""


def get_db() -> Generator[Session, None, None]:
    """Gives each API request its own session and always closes it afterwards."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


DbSession = Annotated[Session, Depends(get_db)]
