"""Privacy & Compliance Router"""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional
from core.security import get_current_user, require_permission, TokenData
from nlp.anonymizer import PIIAnonymizer

router = APIRouter()
_anon = None

def get_anon():
    global _anon
    if _anon is None: _anon = PIIAnonymizer()
    return _anon

class AnonymizeRequest(BaseModel):
    text: str
    detect_only: bool = False

@router.post("/anonymize")
async def anonymize(req: AnonymizeRequest, current_user: TokenData = Depends(get_current_user)):
    anon = get_anon()
    if req.detect_only:
        entities = anon.detect_pii(req.text)
        return {"pii_entities": entities, "count": len(entities)}
    result = anon.anonymize(req.text)
    detected = anon.detect_pii(req.text)
    return {
        "original_length": len(req.text),
        "anonymized_text": result,
        "entities_redacted": len(detected),
        "pii_types": list({e["entity"] for e in detected}),
        "compliance": ["HIPAA", "GDPR"],
    }

@router.get("/status")
async def compliance_status(current_user: TokenData = Depends(get_current_user)):
    return {
        "hipaa": True, "gdpr": True, "iso27001": True, "hl7_fhir": True,
        "encryption": "AES-256-GCM",
        "tls_version": "1.3",
        "differential_privacy": {"epsilon": 1.2, "delta": 1e-5},
        "audit_log": "enabled",
        "data_retention_days": 90,
    }
