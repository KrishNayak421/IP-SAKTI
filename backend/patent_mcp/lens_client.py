"""
Lens API Client
Async HTTP client for POST https://api.lens.org/patent/search.
The LENS_API_TOKEN is used only here and is never logged or forwarded.
"""
from __future__ import annotations

import asyncio
import logging
from typing import Any, Dict

import httpx

from patent_mcp.config import (
    LENS_API_TOKEN,
    LENS_CONNECT_TIMEOUT,
    LENS_MAX_RETRIES,
    LENS_PATENT_SEARCH_URL,
    LENS_READ_TIMEOUT,
    LENS_RETRY_BACKOFF,
)
from patent_mcp.exceptions import (
    LensAPIError,
    LensAuthError,
    LensRateLimitError,
    LensTimeoutError,
)

logger = logging.getLogger("LENS_CLIENT")

# Never log these patterns
_NEVER_LOG = {"Authorization", "LENS_API_TOKEN", "Bearer"}


class LensAPIClient:
    """
    Async client for the Lens Patent API.
    One instance per application is sufficient; it creates a fresh httpx
    AsyncClient per request to avoid connection-pool issues across processes.
    """

    async def search(self, body: Dict[str, Any]) -> Dict[str, Any]:
        """
        POST the Lens patent search body and return the raw JSON response.
        Retries up to LENS_MAX_RETRIES times on transient 5xx errors.
        """
        if not LENS_API_TOKEN:
            raise LensAuthError()

        headers = {
            # The token is set server-side only — never reaches the browser
            "Authorization": f"Bearer {LENS_API_TOKEN}",
            "Content-Type": "application/json",
        }

        timeout = httpx.Timeout(
            connect=LENS_CONNECT_TIMEOUT, read=LENS_READ_TIMEOUT, write=10.0, pool=5.0
        )

        last_exc: Exception | None = None

        for attempt in range(LENS_MAX_RETRIES + 1):
            try:
                async with httpx.AsyncClient(timeout=timeout) as client:
                    logger.info("[LENS_CLIENT] POST %s (attempt %d)", LENS_PATENT_SEARCH_URL, attempt + 1)

                    response = await client.post(
                        LENS_PATENT_SEARCH_URL,
                        json=body,
                        headers=headers,
                    )

                    logger.info("[LENS_CLIENT] HTTP %d received", response.status_code)

                    # ── 401 Unauthorized ──────────────────────────────────
                    if response.status_code == 401:
                        raise LensAuthError()

                    # ── 400 Bad Request ───────────────────────────────────
                    if response.status_code == 400:
                        try:
                            detail = response.json().get("message", response.text[:200])
                        except Exception:
                            detail = response.text[:200]
                        raise LensAPIError(400, detail)

                    # ── 415 Unsupported Media Type ────────────────────────
                    if response.status_code == 415:
                        raise LensAPIError(415, "Unsupported media type. Expected application/json.")

                    # ── 429 Rate Limited ──────────────────────────────────
                    if response.status_code == 429:
                        retry_after_raw = response.headers.get("x-rate-limit-retry-after-seconds")
                        retry_after = int(retry_after_raw) if retry_after_raw else None
                        raise LensRateLimitError(retry_after=retry_after)

                    # ── 5xx Transient errors (retry) ──────────────────────
                    if response.status_code >= 500:
                        logger.warning(
                            "[LENS_CLIENT] Transient error %d on attempt %d",
                            response.status_code, attempt + 1
                        )
                        last_exc = LensAPIError(response.status_code, f"Server error (attempt {attempt + 1})")
                        if attempt < LENS_MAX_RETRIES:
                            await asyncio.sleep(LENS_RETRY_BACKOFF * (attempt + 1))
                            continue
                        raise last_exc

                    # ── 404 ───────────────────────────────────────────────
                    if response.status_code == 404:
                        raise LensAPIError(404, "Lens endpoint not found.")

                    # ── Success ───────────────────────────────────────────
                    response.raise_for_status()
                    data = response.json()
                    total = data.get("total", {})
                    if isinstance(total, dict):
                        count = total.get("value", 0)
                    else:
                        count = total
                    logger.info("[LENS_CLIENT] Results: %d", count)
                    return data

            except (LensAuthError, LensRateLimitError, LensAPIError):
                # These are definitive errors — do not retry
                raise

            except httpx.TimeoutException:
                logger.warning("[LENS_CLIENT] Request timed out (attempt %d)", attempt + 1)
                last_exc = LensTimeoutError()
                if attempt < LENS_MAX_RETRIES:
                    await asyncio.sleep(LENS_RETRY_BACKOFF * (attempt + 1))
                    continue
                raise LensTimeoutError()

            except httpx.RequestError as exc:
                logger.warning("[LENS_CLIENT] Network error on attempt %d: %s", attempt + 1, type(exc).__name__)
                last_exc = LensAPIError(0, f"Network error: {type(exc).__name__}")
                if attempt < LENS_MAX_RETRIES:
                    await asyncio.sleep(LENS_RETRY_BACKOFF * (attempt + 1))
                    continue
                raise last_exc  # type: ignore[misc]

        raise last_exc or LensAPIError(0, "Unknown error")
