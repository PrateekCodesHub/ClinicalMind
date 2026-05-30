"""OCR Processor — Tesseract + pdfplumber for medical documents"""
import io
import logging
from typing import Dict

logger = logging.getLogger(__name__)


class OCRProcessor:
    def extract(self, file_bytes: bytes, content_type: str, filename: str = "") -> Dict:
        if "pdf" in content_type:
            return self._extract_pdf(file_bytes)
        return self._extract_image(file_bytes, content_type)

    def _extract_pdf(self, data: bytes) -> Dict:
        try:
            import pdfplumber
            text_parts = []
            with pdfplumber.open(io.BytesIO(data)) as pdf:
                for page in pdf.pages:
                    t = page.extract_text()
                    if t:
                        text_parts.append(t)
            text = "\n\n".join(text_parts)
            if text.strip():
                return {"text": text, "pages": len(text_parts), "confidence": 0.97, "method": "pdfplumber"}
        except Exception as e:
            logger.warning(f"pdfplumber failed: {e}")

        # Fallback: Tesseract on rendered pages
        return self._tesseract_pdf(data)

    def _tesseract_pdf(self, data: bytes) -> Dict:
        try:
            from pdf2image import convert_from_bytes
            import pytesseract
            images = convert_from_bytes(data, dpi=200)
            texts = [pytesseract.image_to_string(img, lang="eng") for img in images]
            return {"text": "\n\n".join(texts), "pages": len(images), "confidence": 0.85, "method": "tesseract-ocr"}
        except Exception as e:
            logger.error(f"Tesseract PDF OCR failed: {e}")
            return {"text": "", "pages": 0, "confidence": 0.0, "method": "failed"}

    def _extract_image(self, data: bytes, content_type: str) -> Dict:
        try:
            import pytesseract
            from PIL import Image
            img = Image.open(io.BytesIO(data))
            text = pytesseract.image_to_string(img, lang="eng")
            conf_data = pytesseract.image_to_data(img, output_type=pytesseract.Output.DICT)
            confidences = [int(c) for c in conf_data["conf"] if str(c).isdigit() and int(c) > 0]
            avg_conf = sum(confidences) / len(confidences) / 100 if confidences else 0.0
            return {"text": text, "pages": 1, "confidence": round(avg_conf, 3), "method": "tesseract-ocr"}
        except Exception as e:
            logger.error(f"Image OCR failed: {e}")
            return {"text": "", "pages": 1, "confidence": 0.0, "method": "failed"}
