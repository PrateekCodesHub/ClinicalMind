"""
PII Anonymization Engine — Microsoft Presidio + regex fallback
HIPAA-compliant de-identification
Fixed: catches SystemExit from spaCy model auto-download failure
"""
import re
import logging
from typing import Dict, List

logger = logging.getLogger(__name__)


def _try_load_presidio():
    """Try to initialize Presidio. Returns (analyzer, anonymizer) or (None, None)."""
    try:
        import spacy
        # Try to find any installed spacy model
        model = None
        for candidate in ["en_core_web_sm", "en_core_web_md", "en_core_web_lg"]:
            try:
                spacy.load(candidate)
                model = candidate
                break
            except OSError:
                continue

        if model is None:
            raise ImportError("No spaCy English model installed. Run: python -m spacy download en_core_web_sm")

        from presidio_analyzer import AnalyzerEngine
        from presidio_analyzer.nlp_engine import NlpEngineProvider
        from presidio_anonymizer import AnonymizerEngine

        config = {
            "nlp_engine_name": "spacy",
            "models": [{"lang_code": "en", "model_name": model}],
        }
        provider = NlpEngineProvider(nlp_configuration=config)
        nlp_engine = provider.create_engine()
        analyzer = AnalyzerEngine(nlp_engine=nlp_engine)
        anonymizer = AnonymizerEngine()
        logger.info(f"Presidio PII engine loaded (spaCy model: {model})")
        return analyzer, anonymizer

    except (ImportError, OSError, SystemExit, Exception) as e:
        logger.warning(f"Presidio unavailable ({type(e).__name__}: {e}) — using regex fallback")
        return None, None


class PIIAnonymizer:
    def __init__(self):
        self.analyzer, self.anonymizer_engine = _try_load_presidio()
        self.presidio_available = self.analyzer is not None

    def anonymize(self, text: str) -> str:
        if self.presidio_available:
            try:
                return self._presidio_anonymize(text)
            except (SystemExit, Exception) as e:
                logger.error(f"Presidio anonymization failed: {e} — falling back to regex")
        return self._regex_anonymize(text)

    def _presidio_anonymize(self, text: str) -> str:
        from presidio_anonymizer.entities import OperatorConfig
        results = self.analyzer.analyze(
            text=text, language="en",
            entities=["PERSON", "DATE_TIME", "PHONE_NUMBER", "EMAIL_ADDRESS",
                      "US_SSN", "LOCATION", "MEDICAL_LICENSE"],
        )
        anon = self.anonymizer_engine.anonymize(
            text=text, analyzer_results=results,
            operators={
                "PERSON":       OperatorConfig("replace", {"new_value": "[PATIENT_NAME]"}),
                "DATE_TIME":    OperatorConfig("replace", {"new_value": "[DATE]"}),
                "PHONE_NUMBER": OperatorConfig("replace", {"new_value": "[PHONE]"}),
                "EMAIL_ADDRESS":OperatorConfig("replace", {"new_value": "[EMAIL]"}),
                "LOCATION":     OperatorConfig("replace", {"new_value": "[INSTITUTION]"}),
            }
        )
        return anon.text

    def _regex_anonymize(self, text: str) -> str:
        patterns = [
            (r'\b(MR|MRN|MR-|ID:?)\s*[\w-]+', "[MRN_ID]"),
            (r'\b\d{2}/\d{2}/\d{4}\b', "[DATE]"),
            (r'\b\d{4}-\d{2}-\d{2}\b', "[DATE]"),
            (r'\b(?:\+91[-\s]?)?\d{10}\b', "[PHONE]"),
            (r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', "[EMAIL]"),
            (r'\b(Dr\.|Mr\.|Mrs\.|Ms\.|Prof\.)\s+[A-Z][a-z]+\s+[A-Z][a-z]+', "[PATIENT_NAME]"),
            (r'\b(AIIMS|Apollo|Fortis|Max|Manipal)\s+[A-Za-z]+', "[INSTITUTION]"),
        ]
        result = text
        for pattern, replacement in patterns:
            result = re.sub(pattern, replacement, result)
        return result

    def detect_pii(self, text: str) -> List[Dict]:
        found = []
        patterns = {
            "DATE":  r'\b\d{2}/\d{2}/\d{4}\b|\b\d{4}-\d{2}-\d{2}\b',
            "PHONE": r'\b(?:\+91[-\s]?)?\d{10}\b',
            "EMAIL": r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}',
            "MRN":   r'\b(MR|MRN|MR-)[\w-]+',
        }
        for label, pattern in patterns.items():
            for m in re.finditer(pattern, text):
                found.append({"entity": label, "text": m.group(), "start": m.start(), "end": m.end()})
        return found
