"""
Patent NL Query Parser
Converts a natural-language patent query into a structured PatentSearchRequest
using fast regex/heuristic matching. No LLM call is needed for this step.
"""
from __future__ import annotations

import re
from typing import List, Optional

from patent_mcp.schemas import PatentSearchRequest

# ---------------------------------------------------------------------------
# Country / Jurisdiction mapping
# ---------------------------------------------------------------------------
_COUNTRY_MAP: dict[str, str] = {
    "india": "IN", "indian": "IN", "in": "IN",
    "united states": "US", "usa": "US", "us": "US", "america": "US",
    "europe": "EP", "european": "EP", "ep": "EP",
    "china": "CN", "chinese": "CN", "cn": "CN",
    "japan": "JP", "japanese": "JP", "jp": "JP",
    "germany": "DE", "german": "DE", "de": "DE",
    "united kingdom": "GB", "uk": "GB", "gb": "GB",
    "australia": "AU", "australian": "AU", "au": "AU",
    "canada": "CA", "canadian": "CA", "ca": "CA",
    "wipo": "WO", "pct": "WO", "wo": "WO",
    "korea": "KR", "south korea": "KR", "kr": "KR",
}

# Patterns to detect field-specific intent
_TITLE_HINTS = re.compile(
    r"\b(in\s+title|titled|with\s+title|title\s+contains?)\b", re.I
)
_CLAIM_HINTS = re.compile(
    r"\b(claim(?:ing|s)?|claimed?)\b", re.I
)
_ABSTRACT_HINTS = re.compile(
    r"\b(abstract|describes?|describing)\b", re.I
)

# Year patterns
_YEAR_AFTER = re.compile(
    r"\bafter\s+(\d{4})\b|\bsince\s+(\d{4})\b|\bpost[- ](\d{4})\b|\bfrom\s+(\d{4})\b",
    re.I
)
_YEAR_BEFORE = re.compile(
    r"\bbefore\s+(\d{4})\b|\buntil\s+(\d{4})\b|\bprior\s+to\s+(\d{4})\b", re.I
)
_YEAR_RANGE = re.compile(
    r"\bbetween\s+(\d{4})\s+and\s+(\d{4})\b|\b(\d{4})\s*[-–]\s*(\d{4})\b", re.I
)
_YEAR_IN = re.compile(r"\bin\s+(\d{4})\b", re.I)

# Exact phrase
_EXACT_PHRASE = re.compile(r'"[^"]+"', re.I)

# Applicant / Assignee
_APPLICANT_HINTS = re.compile(
    r"\bfiled\s+by\s+([A-Z][^\n,]+?)(?:\s+(?:in|after|before|and|or)|$)",
    re.I
)
_ASSIGNEE_HINTS = re.compile(
    r"\bassigned?\s+to\s+([A-Z][^\n,]+?)(?:\s+(?:in|after|before|and|or)|$)",
    re.I
)

# CPC/IPC patterns (e.g. A61K36/258, C07D)
_CPC_IPC = re.compile(r"\b([A-HY]\d{2}[A-Z]\s*\d{1,6}(?:/\d{1,6})?)\b")


class PatentNLQueryParser:
    """
    Extracts structured search parameters from a natural-language patent query.
    Returns a PatentSearchRequest ready for LensPatentQueryBuilder.
    """

    def parse(self, raw_query: str) -> PatentSearchRequest:
        query = raw_query.strip()
        lower = query.lower()

        # --- Jurisdictions ---
        jurisdictions = self._extract_jurisdictions(lower)

        # --- Years ---
        years_from, years_to = self._extract_years(lower)

        # --- Exact phrase? ---
        exact_phrase = bool(_EXACT_PHRASE.search(query))

        # --- Search fields ---
        search_fields = self._infer_search_fields(lower)

        # --- Applicants ---
        applicants = self._extract_applicants(query)

        # --- CPC/IPC classes ---
        cpc_classes = self._extract_cpc_ipc(query.upper())

        # --- Sort ---
        sort = self._extract_sort(lower)

        # --- Clean Query ---
        # Strip out matched jurisdiction words and sort words so they don't break the ElasticSearch AND match
        clean_q = query
        for phrase in _COUNTRY_MAP.keys():
            clean_q = re.sub(r"\b" + re.escape(phrase) + r"\b", "", clean_q, flags=re.I)
        clean_q = re.sub(r"\b(oldest|earliest|newest|latest|recent)\b", "", clean_q, flags=re.I)
        
        # Clean up double spaces
        clean_q = re.sub(r"\s+", " ", clean_q).strip()

        return PatentSearchRequest(
            query=clean_q or query,  # Fallback to original if completely stripped
            jurisdictions=jurisdictions or None,
            years_from=years_from,
            years_to=years_to,
            exact_phrase=exact_phrase,
            search_fields=search_fields or None,
            applicants=applicants or None,
            cpc_classes=cpc_classes or None,
            size=10,
            sort=sort,
        )

    # -----------------------------------------------------------------------
    # Private helpers
    # -----------------------------------------------------------------------

    def _extract_sort(self, lower: str) -> str:
        if re.search(r"\b(oldest|earliest)\b", lower):
            return "oldest"
        if re.search(r"\b(newest|latest|recent)\b", lower):
            return "newest"
        return "relevance"

    def _extract_jurisdictions(self, lower: str) -> List[str]:
        found: List[str] = []
        for phrase, code in _COUNTRY_MAP.items():
            # Use word boundaries so 'in' doesn't match everywhere
            pattern = r"\b" + re.escape(phrase) + r"\b"
            if re.search(pattern, lower) and code not in found:
                found.append(code)
        return found

    def _extract_years(self, lower: str) -> tuple[Optional[int], Optional[int]]:
        years_from: Optional[int] = None
        years_to: Optional[int] = None

        # Range: "between 2018 and 2024" or "2018-2024"
        m = _YEAR_RANGE.search(lower)
        if m:
            parts = [g for g in m.groups() if g]
            if len(parts) >= 2:
                years_from = int(parts[0])
                years_to = int(parts[1])
            return years_from, years_to

        # After
        m = _YEAR_AFTER.search(lower)
        if m:
            val = next(g for g in m.groups() if g)
            years_from = int(val)

        # Before
        m = _YEAR_BEFORE.search(lower)
        if m:
            val = next(g for g in m.groups() if g)
            years_to = int(val)

        # Exact year "in 2023" → treat as both bounds
        if not years_from and not years_to:
            m = _YEAR_IN.search(lower)
            if m:
                y = int(m.group(1))
                if 1900 < y <= 2100:
                    years_from = y
                    years_to = y

        return years_from, years_to

    def _infer_search_fields(self, lower: str) -> List[str]:
        if _TITLE_HINTS.search(lower):
            return ["title"]
        if _CLAIM_HINTS.search(lower):
            return ["title", "claim"]
        if _ABSTRACT_HINTS.search(lower):
            return ["abstract", "description"]
        # Default: broad prior-art search
        return ["title", "abstract", "claim", "description"]

    def _extract_applicants(self, query: str) -> List[str]:
        applicants: List[str] = []
        for pattern in [_APPLICANT_HINTS, _ASSIGNEE_HINTS]:
            for m in pattern.finditer(query):
                name = m.group(1).strip().rstrip(" .,")
                if name and name not in applicants:
                    applicants.append(name)
        return applicants

    def _extract_cpc_ipc(self, upper: str) -> List[str]:
        return list({m.group(1).replace(" ", "") for m in _CPC_IPC.finditer(upper)})
