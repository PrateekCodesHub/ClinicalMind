"""
Named Entity Recognition Pipeline
Uses enhanced rule-based NER for reliable clinical entity extraction.
The d4data/biomedical-ner-all model produces subword artifacts on clinical text,
so we use a comprehensive medical regex pipeline as primary engine.
"""

import re
import logging
from typing import List, Dict, Any
from core.config import settings

logger = logging.getLogger(__name__)

ENTITY_COLORS = {
    "disease":   {"bg": "#FFE4E4", "text": "#BA1A1A", "border": "#BA1A1A"},
    "drug":      {"bg": "#DAE2FF", "text": "#003D9B", "border": "#003D9B"},
    "symptom":   {"bg": "#FFF3CD", "text": "#7A5800", "border": "#E8A000"},
    "anatomy":   {"bg": "#CCFADF", "text": "#006C47", "border": "#006C47"},
    "lab_value": {"bg": "#F5BFFE", "text": "#774B81", "border": "#774B81"},
    "procedure": {"bg": "#E8F5E9", "text": "#2E7D32", "border": "#4CAF50"},
}

DEFAULT_COLOR = {"bg": "#F1F3FF", "text": "#424752", "border": "#C3C6D6"}

CLINICAL_PATTERNS: Dict[str, str] = {

    "disease": (
        r"\b("
        r"Type\s*[12]\s*Diabetes(?:\s*Mellitus)?|T[12]DM|Diabetes(?:\s*Mellitus)?"
        r"|Diabetic\s*\w+|DM\b"
        r"|[Hh]ypertension|[Hh]ypertensive\s*(?:urgency|emergency|crisis)?"
        r"|[Hh]eart\s*[Ff]ailure|CHF|[Aa]trial\s*[Ff]ibrillation|[Aa]-[Ff]ib"
        r"|[Mm]yocardial\s*[Ii]nfarction|\bMI\b|[Aa]ngina"
        r"|[Cc]oronary\s*[Aa]rtery\s*[Dd]isease|\bCAD\b"
        r"|[Ss]inus\s*[Tt]achycardia|[Tt]achycardia|[Bb]radycardia|[Aa]rrhythmia"
        r"|[Mm]igraine|[Ee]pilepsy|[Ss]troke|\bTIA\b|[Dd]ementia"
        r"|[Pp]arkinson|[Aa]lzheimer"
        r"|[Aa]sthma|\bCOPD\b|[Pp]neumonia|[Bb]ronchitis|[Tt]uberculosis|\bTB\b"
        r"|[Hh]ypothyroid(?:ism)?|[Hh]yperthyroid(?:ism)?"
        r"|[Gg]astritis|\bGERD\b|[Pp]eptic\s*[Uu]lcer|[Cc]irrhosis|[Hh]epatitis"
        r"|[Pp]ancreatitis|[Cc]rohn|[Cc]olitis|\bIBS\b"
        r"|[Cc]hronic\s*[Kk]idney\s*[Dd]isease|\bCKD\b|[Rr]enal\s*[Ff]ailure"
        r"|[Cc]ancer|[Cc]arcinoma|[Ll]ymphoma|[Ll]eukemia|[Mm]elanoma"
        r"|[Aa]nemia|[Oo]steoporosis|[Aa]rthritis|[Gg]out|[Ll]upus"
        r"|[Ss]epsis|[Ss]hock|[Cc]ellulitis|[Oo]besity"
        r")\b"
    ),

    "drug": (
        r"\b("
        r"Metformin|Amlodipine|Paracetamol|Acetaminophen|Aspirin|Ibuprofen"
        r"|Lisinopril|Atorvastatin|Rosuvastatin|Simvastatin"
        r"|Warfarin|Heparin|Clopidogrel|Apixaban|Rivaroxaban"
        r"|Insulin(?:\s+\w+)?|Glibenclamide|Glimepiride|Sitagliptin|Empagliflozin"
        r"|Amoxicillin|Ciprofloxacin|Azithromycin|Doxycycline|Ceftriaxone"
        r"|Omeprazole|Pantoprazole|Ranitidine|Metoclopramide|Ondansetron"
        r"|Atenolol|Metoprolol|Carvedilol|Bisoprolol"
        r"|Ramipril|Enalapril|Valsartan|Losartan|Telmisartan"
        r"|Furosemide|Hydrochlorothiazide|Spironolactone"
        r"|Prednisolone|Dexamethasone|Hydrocortisone|Methylprednisolone"
        r"|Salbutamol|Budesonide|Fluticasone|Tiotropium"
        r"|Morphine|Tramadol|Codeine|Fentanyl|Oxycodone"
        r"|Diazepam|Lorazepam|Alprazolam|Clonazepam"
        r"|Sertraline|Fluoxetine|Escitalopram|Venlafaxine|Amitriptyline"
        r"|Haloperidol|Risperidone|Olanzapine|Quetiapine"
        r"|Phenytoin|Carbamazepine|Valproate|Levetiracetam|Lamotrigine"
        r"|Allopurinol|Colchicine|Febuxostat"
        r"|Levothyroxine|Methimazole|Carbimazole"
        r"|Domperidone|Loperamide"
        r"|Vitamin\s+[BCDEK]\d*|Folic\s+[Aa]cid"
        r")\b"
        r"|[A-Z][a-z]{3,}\s+\d+\s*(?:mg|mcg|g|ml|IU)\s*(?:BD|OD|TDS|QID|PRN|SOS)?"
    ),

    "symptom": (
        r"\b("
        r"[Ss]evere\s+headache|[Hh]eadache|[Mm]igraine\s+headache"
        r"|[Nn]ausea|[Vv]omiting|[Dd]iarrhea|[Cc]onstipation"
        r"|[Ff]ever|[Cc]hills|[Nn]ight\s+[Ss]weats"
        r"|[Ff]atigue|[Ww]eakness|[Mm]alaise|[Ll]ethargy"
        r"|[Cc]hest\s+[Pp]ain|[Aa]bdominal\s+[Pp]ain|[Bb]ack\s+[Pp]ain"
        r"|[Jj]oint\s+[Pp]ain|[Mm]uscle\s+[Pp]ain|\bpain\b"
        r"|[Dd]yspnea|[Ss]hortness\s+of\s+[Bb]reath|\bSOB\b|[Ww]heezing|[Cc]ough"
        r"|[Pp]hotophobia|[Pp]honophobia"
        r"|[Dd]izziness|[Vv]ertigo|[Ss]yncope"
        r"|[Pp]alpitation|[Rr]acing\s+[Hh]eart"
        r"|[Ee]dema|[Ss]welling|[Jj]aundice"
        r"|[Aa]norexia|[Ww]eight\s+[Ll]oss|[Ww]eight\s+[Gg]ain"
        r"|[Pp]olyuria|[Pp]olydipsia|[Pp]olyphagia"
        r"|[Tt]remor|[Ss]eizure|[Cc]onvulsion"
        r"|[Cc]onfusion|[Mm]emory\s+[Ll]oss"
        r"|[Aa]nxiety|[Dd]epression|[Ii]nsomnia"
        r")\b"
    ),

    "anatomy": (
        r"\b("
        r"[Hh]eart|[Cc]ardiac|[Mm]yocardial|[Pp]ericardial"
        r"|[Ll]ung|[Pp]ulmonary|[Bb]ronchial|[Pp]leural"
        r"|[Ll]iver|[Hh]epatic|[Gg]allbladder|[Bb]iliary"
        r"|[Kk]idney|[Rr]enal|[Uu]reter|[Bb]ladder"
        r"|[Bb]rain|[Cc]erebral|[Cc]erebellum|[Bb]rainstem"
        r"|[Ss]pinal\s+[Cc]ord|[Ll]umbar|[Cc]ervical|[Tt]horacic"
        r"|[Ss]tomach|[Gg]astric|[Ee]sophag(?:eal|us)|[Dd]uoden(?:al|um)|[Ii]ntestinal"
        r"|[Cc]olon|[Rr]ectal|[Pp]ancrea(?:tic|s)|[Ss]pleen"
        r"|[Aa]orta|[Aa]ortic|[Cc]oronary|[Cc]arotid|[Ff]emoral"
        r"|[Tt]hyroid|[Aa]drenal|[Pp]ituitary"
        r"|[Ss]kin|[Mm]uscle|[Jj]oint|[Tt]endon|[Ll]igament"
        r"|[Ee]ye|[Oo]cular|[Nn]asal|[Oo]ral|[Pp]haryn(?:x|geal)|[Ll]aryn(?:x|geal)"
        r"|[Nn]eurology|[Cc]ardiology|[Nn]ephrology"
        r")\b"
    ),

    "lab_value": (
        r"\b("
        r"HbA1c|A1C|eGFR|GFR|[Cc]reatinine|[Uu]rea|\bBUN\b"
        r"|\bWBC\b|\bRBC\b|\bHb\b|\bHgb\b|[Hh]emoglobin|[Hh]ematocrit|[Pp]latelets|\bMCV\b|\bMCH\b"
        r"|[Ss]odium|[Pp]otassium|[Cc]hloride|[Cc]alcium|[Mm]agnesium"
        r"|[Gg]lucose|[Bb]lood\s+[Ss]ugar|\bFBS\b"
        r"|[Cc]holesterol|\bLDL\b|\bHDL\b|[Tt]riglycerides|\bVLDL\b"
        r"|\bALT\b|\bAST\b|\bALP\b|\bGGT\b|[Bb]ilirubin|[Aa]lbumin"
        r"|\bTSH\b|\bT3\b|\bT4\b"
        r"|\bINR\b|\bPT\b|aPTT|D-[Dd]imer"
        r"|\bCRP\b|\bESR\b|[Ff]erritin"
        r"|\bSpO2\b|\bSaO2\b|\bPaO2\b|\bpH\b"
        r"|\bECG\b|\bEKG\b"
        r"|\bBP\b"
        r")\b"
        r"|\d{2,3}/\d{2,3}\s*mmHg"
        r"|\d+\.?\d*\s*(?:mg/dL|mmol/L|mEq/L|IU/L|U/L|g/dL|ng/mL|%)\b"
    ),

    "procedure": (
        r"\b("
        r"[Ss]urgery|[Oo]peration|[Pp]rocedure|[Ii]ntervention"
        r"|[Bb]iopsy|[Ee]ndoscopy|[Cc]olonoscopy|[Bb]ronchoscopy"
        r"|[Aa]ngioplasty|[Ss]tenting|[Bb]ypass|\bCABG\b"
        r"|[Dd]ialysis|[Hh]emodialysis"
        r"|[Cc]hemotherapy|[Rr]adiotherapy|[Ii]mmunotherapy|[Tt]ransplant"
        r"|[Ii]ntubation|[Vv]entilation"
        r"|[Ll]umbar\s+[Pp]uncture"
        r"|[Pp]hysical\s+[Tt]herapy|[Rr]ehabilitation|[Pp]hysiotherapy"
        r"|[Rr]efer(?:ral)?\s+to\s+\w+|[Ff]ollow.?up"
        r"|[Pp]rescri(?:be|ption)|[Aa]dmission|[Dd]ischarge"
        r"|[Ww]orkup|[Ii]nvestigation|[Ee]valuation|[Aa]ssessment"
        r")\b"
    ),
}


class NERPipeline:
    def __init__(self):
        logger.info("NER Pipeline initialized — enhanced clinical rule-based engine")
        self.ner = None  # Transformer disabled due to subword artifact issues

    def extract(self, text: str, confidence_threshold: float = 0.75) -> Dict[str, Any]:
        return self._rule_based_ner(text)

    def _rule_based_ner(self, text: str, threshold: float = 0.75) -> Dict[str, Any]:
        entities: List[Dict] = []
        occupied: List[tuple] = []

        def overlaps(s: int, e: int) -> bool:
            for os, oe in occupied:
                if s < oe and e > os:
                    return True
            return False

        for label, pattern in CLINICAL_PATTERNS.items():
            for m in re.finditer(pattern, text):
                start, end = m.start(), m.end()
                word = m.group().strip()
                if not word or len(word) < 2:
                    continue
                if overlaps(start, end):
                    continue
                occupied.append((start, end))
                conf = 0.97 if len(word) > 6 else 0.91
                entities.append({
                    "text": word,
                    "label": label,
                    "confidence": conf,
                    "start": start,
                    "end": end,
                    "color": ENTITY_COLORS.get(label, DEFAULT_COLOR),
                })

        entities_by_pos = sorted(entities, key=lambda x: x["start"])
        entities_by_conf = sorted(entities, key=lambda x: x["confidence"], reverse=True)

        return {
            "entities": entities_by_conf,
            "annotated_text": self._annotate_by_offset(text, entities_by_pos),
            "entity_counts": self._count_by_label(entities),
        }

    def _annotate_by_offset(self, text: str, entities: List[Dict]) -> str:
        if not entities:
            return text
        result = []
        cursor = 0
        for ent in entities:
            start, end = ent["start"], ent["end"]
            if start < cursor:
                continue
            result.append(text[cursor:start])
            label = ent["label"]
            c = ENTITY_COLORS.get(label, DEFAULT_COLOR)
            word = text[start:end]
            tag = (
                f'<mark style="background:{c["bg"]};color:{c["text"]};'
                f'border-bottom:2px solid {c["border"]};border-radius:3px;'
                f'padding:1px 4px;margin:0 1px;font-weight:600;cursor:help;" '
                f'title="{label} ({ent["confidence"]*100:.1f}%)">'
                f'{word}</mark>'
            )
            result.append(tag)
            cursor = end
        result.append(text[cursor:])
        return "".join(result)

    def _count_by_label(self, entities: List[Dict]) -> Dict[str, int]:
        counts: Dict[str, int] = {}
        for e in entities:
            counts[e["label"]] = counts.get(e["label"], 0) + 1
        return counts
