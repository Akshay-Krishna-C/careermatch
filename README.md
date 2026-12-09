# CareerMatch

A local-first career exploration prototype that compares a resume against entry-level job descriptions using **TF-IDF vectorization** and **cosine similarity**, alongside an explicit skill-gap breakdown.

> **Disclaimer:** Match percentages measure text overlap only. CareerMatch is not trained on hiring outcomes and does not predict hiring decisions.

## Tech Stack
- **Frontend:** React, Vite
- **Backend:** Python, FastAPI, Uvicorn
- **Machine Learning / NLP:** scikit-learn (`TfidfVectorizer`, `cosine_similarity`), `pypdf`
- **Database & Auth:** SQLite, `passlib` (`bcrypt`)

## How to Run Locally

### 1. Start the Backend
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000