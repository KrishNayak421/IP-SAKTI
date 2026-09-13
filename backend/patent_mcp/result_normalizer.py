"""
Patent Result Normalizer
Maps a raw Lens API JSON response to IP-SAKTI's PatentSearchResponse format.
Never crashes on missing/malformed Lens fields.
"""
from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

from patent_mcp.schemas import (
    NormalizedPatent,
    PatentApplicant,
    PatentFamily,
    PatentInventor,
    PatentLegalStatus,
    PatentSearchResponse,
)

logger = logging.getLogger("PATENT_NORMALIZER")


class PatentResultNormalizer:
    """Converts a raw Lens API response dict into PatentSearchResponse."""

    def normalize(self, raw: Dict[str, Any], original_query: str, from_: int = 0) -> PatentSearchResponse:
        hits = raw.get("data", [])
        if isinstance(hits, dict):
            hits = [hits]
        elif not isinstance(hits, list):
            logger.warning("[PATENT_NORMALIZER] Expected 'data' to be a list, got %s", type(hits).__name__)
            hits = []
            
        total_obj = raw.get("total", {})
        if isinstance(total_obj, dict):
            total = total_obj.get("value", len(hits))
        else:
            total = int(total_obj) if total_obj else len(hits)

        results: List[NormalizedPatent] = []
        for hit in hits:
            try:
                results.append(self._normalize_hit(hit))
            except Exception as exc:
                logger.warning("[PATENT_NORMALIZER] Skipped malformed hit: %s", exc)

        logger.info("[PATENT_NORMALIZER] Normalized %d/%d results", len(results), total)

        return PatentSearchResponse(
            query=original_query,
            total=total,
            **{"from": from_},
            size=len(results),
            results=results,
        )

    # -----------------------------------------------------------------------
    # Private
    # -----------------------------------------------------------------------

    def _normalize_hit(self, hit: Dict[str, Any]) -> NormalizedPatent:
        if not isinstance(hit, dict):
            raise ValueError(f"Hit is not a dict: {type(hit).__name__}")
            
        biblio = hit.get("biblio")
        if not isinstance(biblio, dict):
            biblio = {}
            
        parties = biblio.get("parties")
        if not isinstance(parties, dict):
            parties = {}
            
        pub_ref = biblio.get("publication_reference")
        if not isinstance(pub_ref, dict):
            pub_ref = {}
            
        app_ref = biblio.get("application_reference")
        if not isinstance(app_ref, dict):
            app_ref = {}

        lens_id = hit.get("lens_id")
        doc_key = hit.get("doc_key")
        jurisdiction = hit.get("jurisdiction") or (pub_ref.get("jurisdiction"))
        doc_number = hit.get("doc_number") or (pub_ref.get("doc_number"))
        kind = hit.get("kind") or (pub_ref.get("kind", ""))
        date_published = hit.get("date_published") or pub_ref.get("date")
        app_number_raw = biblio.get("application_number") or app_ref.get("doc_number")
        if isinstance(app_number_raw, dict):
            app_number = app_number_raw.get("doc_number") or app_number_raw.get("number")
        else:
            app_number = app_number_raw


        # Title (Lens stores titles as a list of {text, lang} dicts)
        raw_titles = biblio.get("invention_title", []) or []
        title = self._extract_title(raw_titles)

        # Applicants
        raw_applicants = parties.get("applicants", []) or []
        applicants = self._extract_parties(raw_applicants, "applicant")

        # Inventors
        raw_inventors = parties.get("inventors", []) or []
        inventors = self._extract_parties(raw_inventors, "inventor")

        # Abstract
        raw_abstracts = hit.get("abstract", []) or []
        abstract = self._extract_text(raw_abstracts)

        # Claims
        raw_claims = hit.get("claims", []) or []
        claims = self._extract_claims(raw_claims)

        # Legal status
        legal_status = self._extract_legal_status(hit.get("legal_status"))

        # Family
        family = self._extract_family(hit.get("families"))

        # Construct Lens URL from doc_key if available
        lens_url: Optional[str] = None
        if doc_key:
            lens_url = f"https://lens.org/patent/{doc_key}"
        elif lens_id:
            lens_url = f"https://lens.org/{lens_id}"

        # Publication number (jurisdiction + doc_number + kind)
        pub_number: Optional[str] = None
        if jurisdiction and doc_number:
            pub_number = f"{jurisdiction}{doc_number}{kind or ''}"

        return NormalizedPatent(
            lens_id=lens_id,
            title=title,
            jurisdiction=jurisdiction,
            publication_number=pub_number,
            doc_key=doc_key,
            publication_date=date_published,
            application_number=app_number,
            applicants=applicants,
            inventors=inventors,
            abstract=abstract,
            claims=claims,
            legal_status=legal_status,
            family=family,
            lens_url=lens_url,
        )

    def _extract_title(self, titles: List[Any]) -> Optional[str]:
        if not titles:
            return None
        # Prefer English title, fall back to first entry
        for t in titles:
            if isinstance(t, dict) and t.get("lang") in ("en", "EN"):
                return t.get("text") or t.get("title")
        first = titles[0]
        if isinstance(first, dict):
            return first.get("text") or first.get("title")
        return str(first)

    def _extract_text(self, texts: List[Any]) -> Optional[str]:
        if not texts:
            return None
        for t in texts:
            if isinstance(t, dict) and t.get("lang") in ("en", "EN"):
                return t.get("text")
        first = texts[0]
        if isinstance(first, dict):
            return first.get("text")
        return str(first)

    def _extract_parties(self, parties: List[Any], role: str) -> List:
        result = []
        for p in parties:
            if not isinstance(p, dict):
                continue
            extracted = p.get("extracted_name")
            name = p.get("name") or (extracted.get("value") if isinstance(extracted, dict) else None)
            residence = p.get("residence")
            country = p.get("country") or (residence.get("country") if isinstance(residence, dict) else None)
            if role == "applicant":
                result.append(PatentApplicant(name=name, country=country))
            else:
                result.append(PatentInventor(name=name))
        return result

    def _extract_claims(self, raw: List[Any]) -> List[str]:
        claims = []
        for item in raw:
            if isinstance(item, dict):
                text = item.get("text") or item.get("claim_text")
                if text:
                    claims.append(str(text)[:500])
            elif isinstance(item, str):
                claims.append(item[:500])
        return claims[:5]  # cap at 5 claims for response size

    def _extract_legal_status(self, ls: Any) -> Optional[PatentLegalStatus]:
        if not ls:
            return None
        if isinstance(ls, dict):
            return PatentLegalStatus(
                status=ls.get("patent_status") or ls.get("status"),
                description=ls.get("patent_status_desc") or ls.get("description"),
            )
        return PatentLegalStatus(status=str(ls))

    def _extract_family(self, families: Any) -> Optional[PatentFamily]:
        if not families:
            return None
        if isinstance(families, dict):
            sf = families.get("simple_family")
            ef = families.get("extended_family")
            return PatentFamily(
                simple_family_id=sf.get("id") if isinstance(sf, dict) else None,
                extended_family_id=ef.get("id") if isinstance(ef, dict) else None,
                family_size=families.get("size") or (sf.get("size") if isinstance(sf, dict) else None),
            )
        return None
