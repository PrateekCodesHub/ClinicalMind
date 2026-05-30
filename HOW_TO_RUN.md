# ClinicalMind — Quick Start Guide

## Prerequisites
- Python 3.10
- Node.js 18+
- (Optional) MongoDB & Redis for full production use

## Backend Setup

```bash
cd clinicalmind/backend

# 1. Create virtual environment
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate  # Mac/Linux

# 2. Install dependencies
pip install -r requirements.txt

# 3. Install spaCy model (required for PII anonymization)
python -m spacy download en_core_web_sm

# 4. Copy env file
copy .env.example .env      # Windows
# cp .env.example .env      # Mac/Linux

# 5. Run backend
python main.py
# → http://localhost:8000
# → API docs: http://localhost:8000/docs
```

## Frontend Setup (separate terminal)

```bash
cd clinicalmind/frontend

npm install
npm run dev
# → http://localhost:3000
```

## Login Credentials
| Role    | Email                       | Password          |
|---------|-----------------------------|-------------------|
| Doctor  | dr.sharma@aiims.edu         | ClinicalMind2024  |
| Patient | p.kumar@gmail.com           | ClinicalMind2024  |
| Admin   | admin@clinicalmind.io       | ClinicalMind2024  |

## All Pages Available
- /dashboard     — Overview & KPIs
- /analyze       — NLP Analyzer (NER, Summarize, QA, Translate, Sentiment)
- /rag           — RAG Pipeline (FAISS + PubMed)
- /explainability — SHAP + Attention weights
- /multilingual  — Translation across 12 languages
- /privacy       — PII anonymization & HIPAA compliance
- /metrics       — Model performance metrics
- /history       — Analysis history
- /admin         — User management (admin only)
- /settings      — Configuration
- /profile       — User profile

## Fixes Applied in This Build
1. ✅ Backend crash fixed: PIIAnonymizer no longer crashes on spaCy model download failure
2. ✅ 9 missing frontend pages created (rag, explainability, multilingual, privacy, metrics, history, admin, settings, profile)
3. ✅ Login page fixed: invalid lucide-react icons replaced (Person→removed, AdminPanelSettings→removed, Login→LogIn)
4. ✅ Tailwind CSS fixed: postcss.config.js created
5. ✅ globals.css fixed: @import moved before @tailwind directives
6. ✅ Explainer falls back gracefully when SHAP is unavailable
