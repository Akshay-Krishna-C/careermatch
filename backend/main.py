import json
import sqlite3
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pypdf import PdfReader
from pypdf.errors import PyPdfError

from database import (
    get_connection,
    hash_password,
    initialize_database,
    verify_password,
)
from matcher import analyze_resume


DATA_DIRECTORY = Path(__file__).resolve().parent / "data"


class Credentials(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=72)


class TextAnalysisRequest(BaseModel):
    user_id: int
    resume_text: str = Field(min_length=1)
    source_type: str = "text"


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_database()
    yield


app = FastAPI(title="CareerMatch API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def create_user(username: str, password: str) -> dict[str, Any]:
    try:
        with get_connection() as connection:
            cursor = connection.execute(
                "INSERT INTO users (username, password_hash) VALUES (?, ?)",
                (username, hash_password(password)),
            )
            user_id = cursor.lastrowid
    except sqlite3.IntegrityError as error:
        raise HTTPException(status_code=409, detail="Username already exists") from error
    return {"id": user_id, "username": username}


def authenticate(username: str, password: str) -> dict[str, Any]:
    with get_connection() as connection:
        user = connection.execute(
            "SELECT id, username, password_hash FROM users WHERE username = ?",
            (username,),
        ).fetchone()
    if user is None or not verify_password(password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    return {"id": user["id"], "username": user["username"]}


def save_analysis(
    user_id: int, source_type: str, resume_text: str, results: list[dict[str, Any]]
) -> None:
    with get_connection() as connection:
        user = connection.execute(
            "SELECT id FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if user is None:
            raise HTTPException(status_code=404, detail="User not found")
        connection.execute(
            """
            INSERT INTO analyses (user_id, source_type, resume_preview, results_json)
            VALUES (?, ?, ?, ?)
            """,
            (
                user_id,
                source_type,
                resume_text[:500],
                json.dumps(results),
            ),
        )


@app.post("/auth/register", status_code=201)
def register(credentials: Credentials) -> dict[str, Any]:
    username = credentials.username.strip()
    if not username:
        raise HTTPException(status_code=422, detail="Username cannot be blank")
    return create_user(username, credentials.password)


@app.post("/auth/login")
def login(credentials: Credentials) -> dict[str, Any]:
    return authenticate(credentials.username.strip(), credentials.password)


@app.post("/auth/demo-login")
def demo_login() -> dict[str, Any]:
    return authenticate("demo", "demo123")


@app.get("/samples")
def get_samples() -> dict[str, Any]:
    with (DATA_DIRECTORY / "sample_resumes.json").open(encoding="utf-8") as samples_file:
        return json.load(samples_file)


@app.post("/analyze/text")
def analyze_text(request: TextAnalysisRequest) -> dict[str, Any]:
    results = analyze_resume(request.resume_text)
    save_analysis(request.user_id, request.source_type, request.resume_text, results)
    return {"roles": results}


@app.post("/analyze/pdf")
async def analyze_pdf(
    user_id: int = Form(...), file: UploadFile = File(...)
) -> dict[str, Any]:
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Uploaded file must be a PDF")
    try:
        reader = PdfReader(file.file)
        resume_text = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    except (OSError, PyPdfError, ValueError) as error:
        raise HTTPException(status_code=400, detail="Unable to read the uploaded PDF") from error
    if not resume_text:
        raise HTTPException(status_code=400, detail="The PDF contains no extractable text")
    results = analyze_resume(resume_text)
    save_analysis(user_id, "pdf", resume_text, results)
    return {"roles": results}


@app.get("/history/{user_id}")
def get_history(user_id: int) -> list[dict[str, Any]]:
    with get_connection() as connection:
        user = connection.execute(
            "SELECT id FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        if user is None:
            raise HTTPException(status_code=404, detail="User not found")
        analyses = connection.execute(
            """
            SELECT id, user_id, source_type, resume_preview, results_json, created_at
            FROM analyses
            WHERE user_id = ?
            ORDER BY created_at DESC, id DESC
            """,
            (user_id,),
        ).fetchall()
    return [
        {
            "id": analysis["id"],
            "user_id": analysis["user_id"],
            "source_type": analysis["source_type"],
            "resume_preview": analysis["resume_preview"],
            "results": json.loads(analysis["results_json"]),
            "created_at": analysis["created_at"],
        }
        for analysis in analyses
    ]
