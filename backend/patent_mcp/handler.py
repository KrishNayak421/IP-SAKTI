"""
Patent MCP Handler
Orchestrates NL parsing → query building → Lens API call → normalization.
Exposes search_patents_stream() as an async generator of SSE-compatible dicts.
This handler is ISOLATED from the multi-agent orchestrator.
"""
from __future__ import annotations

import logging
from typing import Any, AsyncGenerator, Dict

from patent_mcp.exceptions import PatentMCPError
from patent_mcp.lens_client import LensAPIClient
from patent_mcp.nl_parser import PatentNLQueryParser
from patent_mcp.query_builder import LensPatentQueryBuilder
from patent_mcp.result_normalizer import PatentResultNormalizer
from patent_mcp.schemas import PatentSearchResponse

logger = logging.getLogger("PATENT_MCP")


def _format_patent_markdown(resp: PatentSearchResponse, raw_query: str) -> str:
    """Format normalized patent results into a structured Markdown response."""
    lines = []
    lines.append(f"🔎 **Lens Patent Search** — *potentially relevant results*\n")
    lines.append(f"I found **{resp.total} potentially relevant patent(s)** in the Lens database matching your query.")
    lines.append(f"> Query: *{raw_query}*\n")

    if not resp.results:
        lines.append("No patents matched your query. Try broadening the search terms or removing jurisdiction/year filters.")
        return "\n".join(lines)

    lines.append("---\n")
    lines.append("### Most Relevant Patents\n")

    for idx, p in enumerate(resp.results[:10], start=1):
        title = p.title or "Untitled Patent"
        jurisdiction = p.jurisdiction or "N/A"
        pub_date = (p.publication_date or "")[:4] or "N/A"  # year only
        pub_number = p.publication_number or p.lens_id or "N/A"
        abstract_snippet = (p.abstract or "No abstract available.")[:400]
        applicants_str = (
            ", ".join(a.name for a in p.applicants if a.name)
            if p.applicants else "Not available"
        )
        lens_link = f"[View on Lens]({p.lens_url})" if p.lens_url else ""
        status_str = ""
        if p.legal_status and p.legal_status.status:
            status_str = f" · Status: *{p.legal_status.status}* (Lens-reported; requires legal verification)"

        lines.append(f"**{idx}. {title}**")
        lines.append(f"- **Jurisdiction:** {jurisdiction}")
        lines.append(f"- **Published:** {pub_date}")
        lines.append(f"- **Publication No.:** `{pub_number}`")
        lines.append(f"- **Applicant(s):** {applicants_str}")
        if p.lens_id:
            lines.append(f"- **Lens ID:** `{p.lens_id}`")
        if lens_link:
            lines.append(f"- {lens_link}")
        lines.append(f"- **Abstract:** {abstract_snippet}...")
        if status_str:
            lines.append(f"- {status_str}")
        lines.append("")

    lines.append("---")
    lines.append(
        "*These results are potentially relevant based on keyword matching. "
        "Lens legal-status data is derived from INPADOC and USPTO Assignments and may not be fully accurate. "
        "This does not constitute legal advice — consult a registered patent attorney for formal analysis.*"
    )

    return "\n".join(lines)


class PatentMCPHandler:
    """
    Entry point for the Search Patents connector.
    search_patents_stream() yields SSE-compatible event dicts.
    """

    def __init__(self):
        self._nl_parser = PatentNLQueryParser()
        self._query_builder = LensPatentQueryBuilder()
        self._lens_client = LensAPIClient()
        self._normalizer = PatentResultNormalizer()

    async def search_patents_stream(
        self, raw_query: str
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        Async generator producing SSE events:
          status events → meta → token(s) → done
          (or error on failure)
        """
        # Sanitize query length
        raw_query = raw_query.strip()[:2000]
        logger.info("[PATENT_MCP] Search requested")
        logger.info("[PATENT_MCP] Query: %s", raw_query[:200])

        # ── Event 1: started ──────────────────────────────────────────────
        yield {
            "type": "status",
            "stage": "patent_search_started",
            "message": "🔎 Searching Lens patents...",
        }

        # ── LLM Query Optimization ────────────────────────────────────────
        if "[System Note - Product Context" in raw_query:
            yield {
                "type": "status",
                "stage": "patent_query_optimization",
                "message": "🧠 Analyzing product context to optimize search...",
            }
            try:
                from agents.llm_provider import LLMProvider
                llm = LLMProvider()
                prompt = f"""
You are an expert patent searcher. Extract a concise, highly relevant natural language search query for the Lens API based on the user's intent and product context below. 
CRITICAL RULES:
1. Keep the user's original query intent intact. If they mention specific constraints (e.g. "oldest", "India", "after 2010"), include them in your output.
2. The query will be run in Lens API using an AND operator across all terms. To avoid 0 results, DO NOT output a massive paragraph. Output ONLY the core concepts, grouping related terms with OR (e.g. "(Triphala OR Ashwagandha) India oldest").
3. Do NOT include the boilerplate product context brackets in the output.

User Query & Context:
{raw_query}
                """
                optimized_query = await llm.generate_text(prompt)
                if optimized_query:
                    raw_query = optimized_query
                    logger.info("[PATENT_MCP] Optimized query via LLM: %s", raw_query)
            except Exception as e:
                logger.warning("[PATENT_MCP] LLM optimization failed: %s", e)

        try:
            # ── NL Parsing ───────────────────────────────────────────────
            search_req = self._nl_parser.parse(raw_query)
            logger.info(
                "[PATENT_MCP] Filters: jurisdiction=%s, year>=%s, year<=%s",
                search_req.jurisdictions,
                search_req.years_from,
                search_req.years_to,
            )

            # ── Event 2: query built ─────────────────────────────────────
            yield {
                "type": "status",
                "stage": "patent_query_built",
                "message": "🔎 Building patent search query...",
            }

            # ── Build Lens query body ─────────────────────────────────────
            lens_body = self._query_builder.build(search_req)
            logger.info("[PATENT_MCP] Lens query body built (size=%d)", search_req.size)

            # ── Event 3: API request ──────────────────────────────────────
            yield {
                "type": "status",
                "stage": "patent_api_request_started",
                "message": "🔎 Querying Lens Patent API...",
            }

            # ── Call Lens ────────────────────────────────────────────────
            raw_response = await self._lens_client.search(lens_body)

            # ── Event 4: API response ─────────────────────────────────────
            yield {
                "type": "status",
                "stage": "patent_api_response_received",
                "message": "🔎 Processing patent results...",
            }

            # ── Normalize ────────────────────────────────────────────────
            normalized = self._normalizer.normalize(
                raw_response, raw_query, from_=search_req.from_
            )
            logger.info(
                "[LENS_CLIENT] Results: %d (total: %d)", len(normalized.results), normalized.total
            )

            # ── Event 5: normalized ───────────────────────────────────────
            yield {
                "type": "status",
                "stage": "patent_results_normalized",
                "message": f"✓ Found {normalized.total} patent(s)",
            }

            # ── Meta event (citations for UI) ─────────────────────────────
            citations = []
            for p in normalized.results:
                citations.append({
                    "source_title": p.title or "Patent",
                    "chunk_id": p.lens_url or p.lens_id or "lens_patent",
                    "text": (p.abstract or "")[:300],
                    "snippet": (p.abstract or "")[:300],
                })

            yield {
                "type": "meta",
                "citations": citations,
                "confidence": {"score": 0.90, "level": "HIGH"},
                "agents_used": ["Lens Patent Search"],
                "quick_actions": [
                    {
                        "label": "Open Lens.org",
                        "url": "https://lens.org",
                        "type": "official_resource",
                    }
                ],
            }

            # ── Token: formatted markdown ──────────────────────────────────
            markdown_response = _format_patent_markdown(normalized, raw_query)
            yield {"type": "token", "content": markdown_response}

            # ── Event 6: completed ─────────────────────────────────────────
            yield {
                "type": "status",
                "stage": "patent_search_completed",
                "total": normalized.total,
                "message": f"✓ Found {normalized.total} patent(s)",
            }

            yield {"type": "done"}

        except PatentMCPError as exc:
            logger.error("[PATENT_MCP] PatentMCPError: %s", type(exc).__name__)
            yield {
                "type": "error",
                "message": exc.user_message,
            }

        except Exception as exc:
            logger.error("[PATENT_MCP] Unexpected error: %s", type(exc).__name__)
            yield {
                "type": "error",
                "message": "An unexpected error occurred during patent search. Please try again.",
            }
