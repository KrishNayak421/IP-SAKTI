"""
Patent MCP Pydantic Schemas
Input/output models for the patent_search tool.
"""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


# ---------------------------------------------------------------------------
# Input schema
# ---------------------------------------------------------------------------

class PatentSearchRequest(BaseModel):
    """High-level patent search parameters sent by the MCP handler.
    The frontend never constructs this directly; it sends only a natural-language
    query. The NL parser produces this model before handing off to the query builder.
    """
    query: str = Field(..., min_length=1, max_length=2000,
                       description="Natural language or keyword query")
    jurisdictions: Optional[List[str]] = Field(
        None, description="ISO 2-letter country codes, e.g. ['IN', 'US']"
    )
    years_from: Optional[int] = Field(None, ge=1900, le=2100)
    years_to: Optional[int] = Field(None, ge=1900, le=2100)
    applicants: Optional[List[str]] = None
    inventors: Optional[List[str]] = None
    publication_type: Optional[List[str]] = None  # e.g. ["A", "B"]
    cpc_classes: Optional[List[str]] = None
    ipc_classes: Optional[List[str]] = None
    exact_phrase: bool = False
    search_fields: Optional[List[str]] = Field(
        None,
        description="Lens fields to search in: title, abstract, claim, description"
    )
    size: int = Field(10, ge=1, le=50)
    from_: int = Field(0, ge=0, alias="from")
    sort: str = "relevance"
    group_by_family: bool = False
    family_type: Literal["SIMPLE_FAMILY", "EXTENDED_FAMILY"] = "SIMPLE_FAMILY"

    model_config = {"populate_by_name": True}

    @field_validator("search_fields", mode="before")
    @classmethod
    def validate_search_fields(cls, v):
        allowed = {"title", "abstract", "claim", "description", "full_text"}
        if v is not None:
            return [f for f in v if f in allowed] or None
        return v


# ---------------------------------------------------------------------------
# Output schemas
# ---------------------------------------------------------------------------

class PatentApplicant(BaseModel):
    name: Optional[str] = None
    country: Optional[str] = None


class PatentInventor(BaseModel):
    name: Optional[str] = None


class PatentLegalStatus(BaseModel):
    status: Optional[str] = None
    description: Optional[str] = None


class PatentFamily(BaseModel):
    simple_family_id: Optional[str] = None
    extended_family_id: Optional[str] = None
    family_size: Optional[int] = None


class NormalizedPatent(BaseModel):
    lens_id: Optional[str] = None
    title: Optional[str] = None
    jurisdiction: Optional[str] = None
    publication_number: Optional[str] = None
    doc_key: Optional[str] = None
    publication_date: Optional[str] = None
    application_number: Optional[str] = None
    applicants: List[PatentApplicant] = []
    inventors: List[PatentInventor] = []
    abstract: Optional[str] = None
    claims: List[str] = []
    legal_status: Optional[PatentLegalStatus] = None
    family: Optional[PatentFamily] = None
    lens_url: Optional[str] = None


class PatentSearchResponse(BaseModel):
    source: str = "lens"
    search_type: str = "patent_search"
    query: str
    total: int = 0
    from_: int = Field(0, alias="from")
    size: int = 10
    results: List[NormalizedPatent] = []

    model_config = {"populate_by_name": True}
