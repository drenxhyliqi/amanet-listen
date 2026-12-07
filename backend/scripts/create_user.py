import getpass
import sys

from sqlalchemy import select

from app.auth import hash_password
from app.db import SessionLocal
from app.models import User


def main() -> None:
    email = input("Email: ").strip().lower()
    name = input("Name: ").strip()
    password = getpass.getpass("Password (min 8 characters): ")  # typing stays hidden
    if len(password) < 8:
        sys.exit("Password too short.")

    with SessionLocal() as db:
        if db.scalar(select(User).where(User.email == email)):
            sys.exit("A user with this email already exists.")
        db.add(User(email=email, name=name, password_hash=hash_password(password)))
        db.commit()
    print(f"Created user {email}")


if __name__ == "__main__":
    main()
