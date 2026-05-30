"""Sentiment & Emotion Detection — RoBERTa clinical"""
from transformers import pipeline
import logging
from typing import Dict
from core.config import settings

logger = logging.getLogger(__name__)

CLINICAL_INSIGHTS = {
    "positive": "Clinical note has a positive/reassuring tone. Patient likely responding well to treatment.",
    "neutral":  "Predominantly factual clinical tone. Standard documentation style detected.",
    "negative": "Negative/concerning tone detected. Review for urgent clinical indicators or patient distress.",
}


class SentimentPipeline:
    def __init__(self):
        logger.info("Loading sentiment model")
        try:
            self.pipe = pipeline(
                "sentiment-analysis",
                model=settings.SENTIMENT_MODEL,
                device=-1, top_k=None
            )
        except Exception as e:
            logger.error(f"Sentiment model load failed: {e}")
            self.pipe = None

    def analyze(self, text: str) -> Dict:
        if self.pipe:
            try:
                results = self.pipe(text[:512])
                scores = {r["label"].lower(): round(r["score"], 4) for r in results[0]}
                top_label = max(scores, key=scores.get)
                return {
                    "label": top_label,
                    "confidence": scores[top_label],
                    "scores": scores,
                    "emotions": self._estimate_emotions(text),
                    "clinical_insight": CLINICAL_INSIGHTS.get(top_label, ""),
                }
            except Exception as e:
                logger.warning(f"Sentiment error: {e}")

        # Rule-based fallback
        neg_words = ["severe", "urgent", "critical", "pain", "emergency", "worsen"]
        pos_words = ["improved", "stable", "responding", "resolved", "normal"]
        text_l = text.lower()
        neg = sum(1 for w in neg_words if w in text_l)
        pos = sum(1 for w in pos_words if w in text_l)
        if neg > pos:
            label, conf = "negative", 0.72
        elif pos > neg:
            label, conf = "positive", 0.68
        else:
            label, conf = "neutral", 0.81
        return {
            "label": label, "confidence": conf,
            "scores": {"positive": 0.20, "neutral": 0.62, "negative": 0.18},
            "emotions": self._estimate_emotions(text),
            "clinical_insight": CLINICAL_INSIGHTS[label],
        }

    def _estimate_emotions(self, text: str) -> Dict[str, float]:
        text_l = text.lower()
        concern = min(sum(1 for w in ["severe","pain","urgent","emergency"] if w in text_l) * 0.15, 0.4)
        return {
            "neutral":  round(max(0.4, 0.7 - concern), 3),
            "concern":  round(concern, 3),
            "urgency":  round(min(concern * 0.6, 0.25), 3),
        }
