"""
Core Configuration — Environment variables & settings
Uses Pydantic Settings for type-safe config management
"""

from pydantic_settings import BaseSettings
from pydantic import Field
from typing import List
import os


class Settings(BaseSettings):
    # ── App ──────────────────────────────────────────
    APP_NAME: str = "ClinicalMind NLP API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "production"

    # ── Security ─────────────────────────────────────
    SECRET_KEY: str = Field(default="change-me-in-production-use-256-bit-key")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 8   # 8 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # ── CORS ─────────────────────────────────────────
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "https://clinicalmind.vercel.app",
    ]

    # ── MongoDB ──────────────────────────────────────
    MONGODB_URL: str = "mongodb://localhost:27017"
    MONGODB_DB: str = "clinicalmind"

    # ── Redis (Caching) ───────────────────────────────
    REDIS_URL: str = "redis://localhost:6379"
    CACHE_TTL_SECONDS: int = 3600  # 1 hour

    # ── HuggingFace Models ────────────────────────────
    NER_MODEL: str = "d4data/biomedical-ner-all"           # BioBERT-based NER
    SUMMARIZATION_MODEL: str = "facebook/bart-large-cnn"   # BART summarizer
    QA_MODEL: str = "deepset/roberta-base-squad2"          # MedQA
    SENTIMENT_MODEL: str = "cardiffnlp/twitter-roberta-base-sentiment-latest"
    TRANSLATION_MODEL: str = "Helsinki-NLP/opus-mt-en-hi"  # EN→HI (swap for other langs)
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"

    # ── Model Optimization ───────────────────────────
    USE_INT8_QUANTIZATION: bool = True     # INT8 quantization for speed
    USE_CACHE: bool = True                 # Response caching
    MAX_SEQUENCE_LENGTH: int = 512
    BATCH_SIZE: int = 8
    DEVICE: str = "cpu"                    # "cuda" if GPU available

    # ── FAISS / RAG ───────────────────────────────────
    FAISS_INDEX_PATH: str = "./data/faiss/pubmed_index.bin"
    FAISS_METADATA_PATH: str = "./data/faiss/pubmed_metadata.pkl"
    TOP_K_RETRIEVAL: int = 5
    SIMILARITY_THRESHOLD: float = 0.72

    # ── OpenAI (optional for RAG generation) ─────────
    OPENAI_API_KEY: str = ""

    # ── OCR ───────────────────────────────────────────
    TESSERACT_CMD: str = "/usr/bin/tesseract"
    MAX_UPLOAD_SIZE_MB: int = 20

    # ── Privacy ───────────────────────────────────────
    DIFFERENTIAL_PRIVACY_EPSILON: float = 1.2
    DIFFERENTIAL_PRIVACY_DELTA: float = 1e-5
    AUTO_ANONYMIZE: bool = True

    # ── Logging ───────────────────────────────────────
    LOG_LEVEL: str = "INFO"
    LOG_FILE: str = "./logs/clinicalmind.log"
    SENTRY_DSN: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
