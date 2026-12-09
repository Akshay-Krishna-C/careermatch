import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from passlib.context import CryptContext


DATABASE_PATH = Path(__file__).resolve().parent / "careermatch.db"
password_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def hash_password(password: str) -> str:
    return password_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return password_context.verify(password, password_hash)


def initialize_database() -> None:
    with get_connection() as connection:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                source_type TEXT NOT NULL,
                resume_preview TEXT NOT NULL,
                results_json TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
            """
        )
        demo_user = connection.execute(
            "SELECT id FROM users WHERE username = ?", ("demo",)
        ).fetchone()
        if demo_user is None:
            connection.execute(
                "INSERT INTO users (username, password_hash) VALUES (?, ?)",
                ("demo", hash_password("demo123")),
            )
