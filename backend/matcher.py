import json
import re
from pathlib import Path
from typing import Any

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


ROLES_PATH = Path(__file__).resolve().parent / "data" / "roles.json"


def load_roles() -> list[dict[str, Any]]:
    with ROLES_PATH.open(encoding="utf-8") as roles_file:
        roles = json.load(roles_file)
    if not isinstance(roles, list):
        raise ValueError("roles.json must contain a list of role objects")
    return roles


def analyze_resume(resume_text: str) -> list[dict[str, Any]]:
    roles = load_roles()
    if not roles:
        return []

    documents = [resume_text] + [role["description"] for role in roles]
    vectors = TfidfVectorizer(stop_words="english").fit_transform(documents)
    scores = cosine_similarity(vectors[0:1], vectors[1:]).flatten()

    results = []
    for role, score in zip(roles, scores):
        matched_skills = []
        missing_skills = []
        for skill in role["skills"]:
            pattern = re.compile(
                r"(?<!\w)" + re.escape(skill) + r"(?!\w)", re.IGNORECASE
            )
            if pattern.search(resume_text):
                matched_skills.append(skill)
            else:
                missing_skills.append(skill)
        results.append(
            {
                **role,
                "similarity_score": round(float(score) * 100, 1),
                "matched_skills": matched_skills,
                "missing_skills": missing_skills,
            }
        )

    return sorted(results, key=lambda role: role["similarity_score"], reverse=True)
