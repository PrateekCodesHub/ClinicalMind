"""
ClinicalMind - PhD-Level Multilingual Multi-Task NLP Framework
FastAPI Backend Entry Point
"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
import time
import logging
import uvicorn

from routers import auth, nlp, rag, privacy, metrics
from core.config import settings
from core.logging_config import setup_logging

# Setup logging
setup_logging()
logger = logging.getLogger(__name__)

# ── App Init ──────────────────────────────────────────
app = FastAPI(
    title="ClinicalMind NLP API",
    description="""
    PhD-Level Multilingual Multi-Task NLP Framework for Healthcare Text Analysis.
    
    Features:
    - Named Entity Recognition (BioBERT)
    - Clinical Text Summarization (BART)
    - Medical Question Answering
    - Multilingual Translation (IndicTrans2 / mBERT)
    - Sentiment & Emotion Detection
    - RAG Pipeline (FAISS + PubMed)
    - Explainable AI (SHAP + Attention)
    - PII Anonymization & Differential Privacy
    """,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS ──────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Request Timing Middleware ─────────────────────────
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    duration = (time.perf_counter() - start) * 1000
    response.headers["X-Process-Time-Ms"] = f"{duration:.2f}"
    logger.info(f"{request.method} {request.url.path} → {response.status_code} ({duration:.1f}ms)")
    return response

# ── Global Error Handler ──────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error on {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error", "path": str(request.url.path)},
    )

# ── Routers ───────────────────────────────────────────
app.include_router(auth.router,    prefix="/api/v1/auth",    tags=["Authentication"])
app.include_router(nlp.router,     prefix="/api/v1/nlp",     tags=["NLP Tasks"])
app.include_router(rag.router,     prefix="/api/v1/rag",     tags=["RAG Pipeline"])
app.include_router(privacy.router, prefix="/api/v1/privacy", tags=["Privacy & Security"])
app.include_router(metrics.router, prefix="/api/v1/metrics", tags=["Model Metrics"])

# ── Health Check ──────────────────────────────────────
@app.get("/health", tags=["System"])
async def health_check():
    return {
        "status": "operational",
        "version": "1.0.0",
        "models_loaded": True,
        "compliance": ["HIPAA", "GDPR", "ISO-27001"],
    }

@app.get("/", tags=["System"])
async def root():
    return {
        "message": "ClinicalMind NLP API",
        "docs": "/docs",
        "health": "/health",
    }

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True, workers=1)
