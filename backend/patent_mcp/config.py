"""
Patent MCP Configuration
Reads LENS_API_TOKEN from backend .env.
The token is NEVER exposed to the frontend or logs.
"""
import os
from dotenv import load_dotenv

load_dotenv()

# ---------------------------------------------------------------------------
# Lens API settings
# ---------------------------------------------------------------------------
LENS_API_TOKEN: str = os.environ.get("LENS_API_TOKEN", "")
LENS_PATENT_SEARCH_URL: str = "https://api.lens.org/patent/search"

# HTTP client timeouts (seconds)
LENS_CONNECT_TIMEOUT: float = 10.0
LENS_READ_TIMEOUT: float = 30.0

# Retry policy (transient 5xx only; never retry 401/400/429)
LENS_MAX_RETRIES: int = 2
LENS_RETRY_BACKOFF: float = 1.5  # seconds between retries

# Search defaults
LENS_DEFAULT_SIZE: int = 10
LENS_DEFAULT_FROM: int = 0
LENS_DEFAULT_SORT: str = "relevance"

# Max allowed values (security guard-rails)
LENS_MAX_QUERY_LENGTH: int = 2000
LENS_MAX_SIZE: int = 50

if not LENS_API_TOKEN:
    import warnings
    warnings.warn(
        "[PATENT_MCP] LENS_API_TOKEN is not set. "
        "Patent search will fail at runtime. "
        "Add LENS_API_TOKEN=<your_token> to backend/.env",
        RuntimeWarning,
        stacklevel=1,
    )
