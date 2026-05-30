"""
NLP Router — All 5 Multi-Task NLP Endpoints
POST /api/v1/nlp/ner          — Named Entity Recognition (BioBERT)
POST /api/v1/nlp/summarize    — Clinical Summarization (BART)
POST /api/v1/nlp/qa           — Medical Question Answering
POST /api/v1/nlp/translate    — Multilingual Translation (mBERT/IndicTrans)
POST /api/v1/nlp/sentiment    — Sentiment & Emotion Detection
POST /api/v1/nlp/analyze/full — All tasks in one request
POST /api/v1/nlp/ocr          — OCR from uploaded PDF/image
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import logging
import time
import asyncio

from core.security import get_current_user, require_permission, TokenData
from nlp.ner import NERPipeline
from nlp.summarizer import SummarizationPipeline
from nlp.qa import QAPipeline
from nlp.translator import TranslationPipeline
from nlp.sentiment import SentimentPipeline
from nlp.anonymizer import PIIAnonymizer
from nlp.explainer import ExplainabilityEngine
from nlp.ocr import OCRProcessor

router = APIRouter()
logger = logging.getLogger(__name__)

# ── Lazy-loaded singletons (load on first request) ────
_ner = None
_summarizer = None
_qa = None
_translator = None
_sentiment = None
_anonymizer = None
_explainer = None
_ocr = None

def get_ner():
    global _ner
    if _ner is None: _ner = NERPipeline()
    return _ner

def get_summarizer():
    global _summarizer
    if _summarizer is None: _summarizer = SummarizationPipeline()
    return _summarizer

def get_qa():
    global _qa
    if _qa is None: _qa = QAPipeline()
    return _qa

def get_translator():
    global _translator
    if _translator is None: _translator = TranslationPipeline()
    return _translator

def get_sentiment():
    global _sentiment
    if _sentiment is None: _sentiment = SentimentPipeline()
    return _sentiment

def get_anonymizer():
    global _anonymizer
    if _anonymizer is None: _anonymizer = PIIAnonymizer()
    return _anonymizer

def get_explainer():
    global _explainer
    if _explainer is None: _explainer = ExplainabilityEngine()
    return _explainer

def get_ocr():
    global _ocr
    if _ocr is None: _ocr = OCRProcessor()
    return _ocr

# ── Request / Response Schemas ────────────────────────
class NLPRequest(BaseModel):
    text: str
    language: str = "en"
    anonymize_pii: bool = True
    include_explanation: bool = True
    confidence_threshold: float = 0.75

class NERResponse(BaseModel):
    entities: List[Dict[str, Any]]
    annotated_text: str
    model: str
    processing_time_ms: float
    explanation: Optional[Dict] = None

class SummarizeRequest(BaseModel):
    text: str
    max_length: int = 150
    min_length: int = 40
    anonymize_pii: bool = True

class SummarizeResponse(BaseModel):
    summary: str
    original_length: int
    summary_length: int
    compression_ratio: float
    rouge_estimate: Dict[str, float]
    model: str
    processing_time_ms: float

class QARequest(BaseModel):
    context: str
    questions: List[str]
    language: str = "en"

class TranslateRequest(BaseModel):
    text: str
    source_lang: str = "en"
    target_lang: str = "hi"

class TranslateResponse(BaseModel):
    translated_text: str
    source_lang: str
    target_lang: str
    bleu_estimate: float
    model: str
    processing_time_ms: float

class SentimentResponse(BaseModel):
    label: str
    confidence: float
    scores: Dict[str, float]
    emotions: Dict[str, float]
    clinical_insight: str
    processing_time_ms: float

# ── NER Endpoint ──────────────────────────────────────
@router.post("/ner", response_model=NERResponse)
async def named_entity_recognition(
    request: NLPRequest,
    current_user: TokenData = Depends(require_permission("analyze:write"))
):
    """
    Extract medical named entities: diseases, drugs, symptoms, anatomy, lab values.
    Uses BioBERT fine-tuned on medical NER datasets (BC5CDR, NCBI-Disease, i2b2).
    """
    start = time.perf_counter()

    text = request.text
    if request.anonymize_pii:
        text = get_anonymizer().anonymize(text)

    try:
        result = get_ner().extract(
            text,
            confidence_threshold=request.confidence_threshold
        )
    except Exception as e:
        logger.error(f"NER error: {e}")
        raise HTTPException(status_code=500, detail=f"NER processing failed: {str(e)}")

    explanation = None
    if request.include_explanation:
        try:
            explanation = get_explainer().explain_ner(text, result["entities"])
        except Exception as e:
            logger.warning(f"Explanation failed (non-critical): {e}")

    elapsed = (time.perf_counter() - start) * 1000
    logger.info(f"NER: {len(result['entities'])} entities in {elapsed:.1f}ms")

    return NERResponse(
        entities=result["entities"],
        annotated_text=result["annotated_text"],
        model="d4data/biomedical-ner-all (BioBERT)",
        processing_time_ms=round(elapsed, 2),
        explanation=explanation,
    )

# ── Summarization Endpoint ────────────────────────────
@router.post("/summarize", response_model=SummarizeResponse)
async def summarize(
    request: SummarizeRequest,
    current_user: TokenData = Depends(require_permission("analyze:write"))
):
    """
    Abstractive summarization of clinical notes using BART-large-CNN.
    Outputs concise clinical summaries with ROUGE estimates.
    """
    start = time.perf_counter()
    text = request.text
    if request.anonymize_pii:
        text = get_anonymizer().anonymize(text)

    try:
        result = get_summarizer().summarize(
            text,
            max_length=request.max_length,
            min_length=request.min_length
        )
    except Exception as e:
        logger.error(f"Summarization error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

    elapsed = (time.perf_counter() - start) * 1000
    return SummarizeResponse(
        summary=result["summary"],
        original_length=len(text),
        summary_length=len(result["summary"]),
        compression_ratio=round(len(result["summary"]) / max(len(text), 1), 3),
        rouge_estimate=result.get("rouge", {}),
        model="facebook/bart-large-cnn",
        processing_time_ms=round(elapsed, 2),
    )

# ── Medical Q&A Endpoint ──────────────────────────────
@router.post("/qa")
async def medical_qa(
    request: QARequest,
    current_user: TokenData = Depends(require_permission("analyze:write"))
):
    """
    Extractive QA on clinical context using RoBERTa-SQuAD2.
    Answers multiple questions from the given medical context.
    """
    start = time.perf_counter()
    try:
        answers = get_qa().answer(request.context, request.questions)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    elapsed = (time.perf_counter() - start) * 1000
    return {
        "answers": answers,
        "model": "deepset/roberta-base-squad2",
        "processing_time_ms": round(elapsed, 2),
    }

# ── Translation Endpoint ──────────────────────────────
@router.post("/translate", response_model=TranslateResponse)
async def translate(
    request: TranslateRequest,
    current_user: TokenData = Depends(require_permission("analyze:write"))
):
    """
    Neural machine translation using Helsinki-NLP OPUS-MT models.
    Supports EN↔HI, EN↔TA, EN↔TE, EN↔BN.
    """
    start = time.perf_counter()
    try:
        result = get_translator().translate(
            request.text,
            source=request.source_lang,
            target=request.target_lang
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    elapsed = (time.perf_counter() - start) * 1000
    return TranslateResponse(
        translated_text=result["text"],
        source_lang=request.source_lang,
        target_lang=request.target_lang,
        bleu_estimate=result.get("bleu", 0.0),
        model=result.get("model", "Helsinki-NLP/opus-mt"),
        processing_time_ms=round(elapsed, 2),
    )

# ── Sentiment Endpoint ────────────────────────────────
@router.post("/sentiment", response_model=SentimentResponse)
async def sentiment_analysis(
    request: NLPRequest,
    current_user: TokenData = Depends(require_permission("analyze:write"))
):
    """
    Clinical sentiment & emotion analysis using RoBERTa.
    Detects concern, urgency, neutrality in clinical text.
    """
    start = time.perf_counter()
    try:
        result = get_sentiment().analyze(request.text)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    elapsed = (time.perf_counter() - start) * 1000
    return SentimentResponse(
        processing_time_ms=round(elapsed, 2),
        **result
    )

# ── Full Analysis (All Tasks) ─────────────────────────
@router.post("/analyze/full")
async def full_analysis(
    request: NLPRequest,
    current_user: TokenData = Depends(require_permission("analyze:write"))
):
    """
    Run all NLP tasks in parallel: NER + Summarization + Sentiment.
    Most efficient for full clinical text processing.
    """
    start = time.perf_counter()
    text = request.text
    if request.anonymize_pii:
        text = get_anonymizer().anonymize(text)

    # Run tasks concurrently
    ner_task       = asyncio.create_task(asyncio.to_thread(get_ner().extract, text))
    summary_task   = asyncio.create_task(asyncio.to_thread(get_summarizer().summarize, text))
    sentiment_task = asyncio.create_task(asyncio.to_thread(get_sentiment().analyze, text))

    ner_result, summary_result, sentiment_result = await asyncio.gather(
        ner_task, summary_task, sentiment_task,
        return_exceptions=True
    )

    elapsed = (time.perf_counter() - start) * 1000
    return {
        "ner": ner_result if not isinstance(ner_result, Exception) else {"error": str(ner_result)},
        "summary": summary_result if not isinstance(summary_result, Exception) else {"error": str(summary_result)},
        "sentiment": sentiment_result if not isinstance(sentiment_result, Exception) else {"error": str(sentiment_result)},
        "processing_time_ms": round(elapsed, 2),
        "anonymized": request.anonymize_pii,
    }

# ── OCR Endpoint ──────────────────────────────────────
@router.post("/ocr")
async def extract_text_from_file(
    file: UploadFile = File(...),
    current_user: TokenData = Depends(require_permission("analyze:write"))
):
    """
    OCR text extraction from PDF or scanned medical images.
    Uses Tesseract 5 + pdfplumber for PDFs.
    """
    if file.size and file.size > 20 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large (max 20MB)")

    allowed = ["application/pdf", "image/jpeg", "image/png", "image/tiff"]
    if file.content_type not in allowed:
        raise HTTPException(status_code=415, detail=f"Unsupported file type: {file.content_type}")

    start = time.perf_counter()
    contents = await file.read()

    try:
        result = get_ocr().extract(contents, file.content_type, file.filename)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    elapsed = (time.perf_counter() - start) * 1000
    return {
        "text": result["text"],
        "page_count": result.get("pages", 1),
        "confidence": result.get("confidence", 0.0),
        "processing_time_ms": round(elapsed, 2),
    }
