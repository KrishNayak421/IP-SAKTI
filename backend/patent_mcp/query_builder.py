"""
Lens Patent Query Builder
Fluent builder that converts a PatentSearchRequest into a valid Lens API
Elasticsearch-style JSON request body.

Reference: https://docs.api.lens.org/request-patent.html
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional

from patent_mcp.schemas import PatentSearchRequest


# Fields projected in every response (keep minimal to avoid large payloads)
_DEFAULT_INCLUDE = [
    "lens_id",
    "jurisdiction",
    "doc_number",
    "kind",
    "date_published",
    "doc_key",
    "publication_type",
    "biblio.publication_reference",
    "biblio.application_reference",
    "biblio.application_number",
    "biblio.invention_title",
    "biblio.parties",
    "abstract",
    "claims",
    "legal_status",
    "families",
]


class LensPatentQueryBuilder:
    """
    Converts a structured PatentSearchRequest into the Lens API POST body.

    Usage:
        builder = LensPatentQueryBuilder()
        body = builder.build(request)
    """

    def build(self, req: PatentSearchRequest) -> Dict[str, Any]:
        must_clauses: List[Dict] = []
        filter_clauses: List[Dict] = []

        # ----------------------------------------------------------------
        # 1. Full-text / keyword search
        # ----------------------------------------------------------------
        clean_query = req.query.strip()
        fields = req.search_fields or ["title", "abstract", "claim", "description"]

        if req.exact_phrase:
            # Use match_phrase on each field, combined in a bool/should
            phrase_clauses = [
                {"match_phrase": {field: clean_query}}
                for field in fields
            ]
            must_clauses.append({
                "bool": {"should": phrase_clauses, "minimum_should_match": 1}
            })
        else:
            must_clauses.append({
                "query_string": {
                    "query": clean_query,
                    "fields": fields,
                    "default_operator": "AND",
                }
            })

        # ----------------------------------------------------------------
        # 2. Jurisdiction filter
        # ----------------------------------------------------------------
        if req.jurisdictions:
            if len(req.jurisdictions) == 1:
                filter_clauses.append(
                    {"term": {"jurisdiction": req.jurisdictions[0]}}
                )
            else:
                filter_clauses.append(
                    {"terms": {"jurisdiction": req.jurisdictions}}
                )

        # ----------------------------------------------------------------
        # 3. Year range filter
        # ----------------------------------------------------------------
        if req.years_from or req.years_to:
            range_body: Dict[str, Any] = {}
            if req.years_from:
                range_body["gte"] = req.years_from
            if req.years_to:
                range_body["lte"] = req.years_to
            filter_clauses.append({"range": {"year_published": range_body}})

        # ----------------------------------------------------------------
        # 4. Applicant filter
        # ----------------------------------------------------------------
        if req.applicants:
            applicant_clauses = [
                {"match": {"applicant.name": name}} for name in req.applicants
            ]
            filter_clauses.append(
                {"bool": {"should": applicant_clauses, "minimum_should_match": 1}}
            )

        # ----------------------------------------------------------------
        # 5. CPC/IPC classification filter
        # ----------------------------------------------------------------
        if req.cpc_classes:
            cpc_clauses = [
                {"term": {"class_cpc.symbol": cls}} for cls in req.cpc_classes
            ]
            filter_clauses.append(
                {"bool": {"should": cpc_clauses, "minimum_should_match": 1}}
            )

        if req.ipc_classes:
            ipc_clauses = [
                {"term": {"class_ipcr.symbol": cls}} for cls in req.ipc_classes
            ]
            filter_clauses.append(
                {"bool": {"should": ipc_clauses, "minimum_should_match": 1}}
            )

        # ----------------------------------------------------------------
        # 6. Publication type filter
        # ----------------------------------------------------------------
        if req.publication_type:
            filter_clauses.append(
                {"terms": {"publication_type": req.publication_type}}
            )

        # ----------------------------------------------------------------
        # 7. Assemble bool query
        # ----------------------------------------------------------------
        bool_body: Dict[str, Any] = {"must": must_clauses}
        if filter_clauses:
            bool_body["filter"] = filter_clauses

        # ----------------------------------------------------------------
        # 8. Sort
        # ----------------------------------------------------------------
        if req.sort == "relevance":
            sort = [{"_score": "desc"}]
        elif req.sort in ("date_published", "newest"):
            sort = [{"date_published": "desc"}]
        elif req.sort == "oldest":
            sort = [{"date_published": "asc"}]
        else:
            sort = [{"_score": "desc"}]

        # ----------------------------------------------------------------
        # 9. Final body
        # ----------------------------------------------------------------
        body: Dict[str, Any] = {
            "query": {"bool": bool_body},
            "size": min(req.size, 50),
            "from": req.from_,
            "sort": sort,
            "include": _DEFAULT_INCLUDE,
        }

        # Optional family grouping
        if req.group_by_family:
            body["group_by"] = req.family_type

        return body
