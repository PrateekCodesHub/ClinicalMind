"""Medical QA Pipeline — RoBERTa-SQuAD2"""
from transformers import pipeline
import logging
from typing import List, Dict
from core.config import settings

logger = logging.getLogger(__name__)


class QAPipeline:
    def __init__(self):
        logger.info(f"Loading QA model: {settings.QA_MODEL}")
        try:
            self.pipe = pipeline("question-answering", model=settings.QA_MODEL, device=-1)
        except Exception as e:
            logger.error(f"QA model load failed: {e}")
            self.pipe = None

    def answer(self, context: str, questions: List[str]) -> List[Dict]:
        results = []
        for q in questions:
            if self.pipe:
                try:
                    out = self.pipe(question=q, context=context[:512])
                    results.append({
                        "question": q,
                        "answer": out["answer"],
                        "confidence": round(float(out["score"]), 4),
                        "start": out["start"],
                        "end": out["end"],
                    })
                    continue
                except Exception as e:
                    logger.warning(f"QA error: {e}")
            # Fallback
            results.append({
                "question": q,
                "answer": "Unable to extract answer from context.",
                "confidence": 0.0,
                "start": 0, "end": 0,
            })
        return results
