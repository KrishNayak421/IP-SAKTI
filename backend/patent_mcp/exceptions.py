"""
Patent MCP Custom Exceptions
"""


class PatentMCPError(Exception):
    """Base exception for all Patent MCP errors."""
    def __init__(self, message: str, user_message: str | None = None):
        super().__init__(message)
        # user_message is safe to surface to the frontend; never includes tokens/secrets
        self.user_message = user_message or message


class LensAPIError(PatentMCPError):
    """Raised when the Lens API returns an unexpected error response."""
    def __init__(self, status_code: int, detail: str):
        super().__init__(
            message=f"Lens API error {status_code}: {detail}",
            user_message=f"Lens Patent API returned an error (HTTP {status_code}). Please try again."
        )
        self.status_code = status_code


class LensAuthError(PatentMCPError):
    """Raised on 401 Unauthorized from Lens API."""
    def __init__(self):
        super().__init__(
            message="Lens API authentication failed (401). Check LENS_API_TOKEN in .env.",
            user_message="Patent search is currently unavailable due to an authentication issue. Please contact the administrator."
        )


class LensRateLimitError(PatentMCPError):
    """Raised on 429 Too Many Requests from Lens API."""
    def __init__(self, retry_after: int | None = None):
        wait = f" Please try again in {retry_after} seconds." if retry_after else " Please try again in a few seconds."
        super().__init__(
            message="Lens API rate limit exceeded (429).",
            user_message=f"Lens patent search is temporarily rate-limited.{wait}"
        )
        self.retry_after = retry_after


class LensTimeoutError(PatentMCPError):
    """Raised when the Lens API request times out."""
    def __init__(self):
        super().__init__(
            message="Lens API request timed out.",
            user_message="The patent search request timed out. Please try again with a more specific query."
        )


class PatentQueryError(PatentMCPError):
    """Raised when the query is invalid or cannot be built."""
    def __init__(self, detail: str):
        super().__init__(
            message=f"Patent query error: {detail}",
            user_message=f"Could not process your patent search query: {detail}"
        )
