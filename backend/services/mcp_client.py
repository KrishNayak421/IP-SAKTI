from datetime import datetime
from typing import List, Dict, Any, Optional
import json
import traceback

import httpx

from sqlalchemy.orm import Session

from models import ExternalConnection

from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client


class UnfoldIPClient:
    """
    UnfoldIP MCP client.

    Transport:
        Streamable HTTP

    Authentication:
        OAuth 2.0/2.1 Bearer access token

    MCP endpoint:
        https://unfoldip.com/mcp

    Supported tools:
        - search_patents
        - get_patent
    """

    def __init__(self, access_token: str):

        if not access_token:
            raise ValueError(
                "UnfoldIP access token is required"
            )

        self.access_token = access_token
        self.base_url = "https://unfoldip.com/mcp"

    # ==============================================================
    # EXECUTE MCP TOOL
    # ==============================================================

    async def _execute_mcp_call(
        self,
        tool_name: str,
        args: Dict[str, Any]
    ) -> Any:

        print("\n" + "=" * 70)
        print("[MCP] Starting UnfoldIP MCP request")
        print(f"[MCP] Server: {self.base_url}")
        print(f"[MCP] Tool: {tool_name}")
        print(f"[MCP] Arguments: {args}")
        print("=" * 70)

        try:

            # ------------------------------------------------------
            # OAuth Bearer authentication
            # ------------------------------------------------------

            headers = {
                "Authorization": f"Bearer {self.access_token}",
                "Accept": "application/json, text/event-stream"
            }

            # ------------------------------------------------------
            # Create HTTP client with OAuth headers
            # ------------------------------------------------------

            async with httpx.AsyncClient(
                headers=headers,
                timeout=httpx.Timeout(
                    120.0,
                    connect=30.0
                )
            ) as http_client:

                print(
                    "[MCP] HTTP client created"
                )

                # --------------------------------------------------
                # Streamable HTTP MCP connection
                #
                # IMPORTANT:
                # mcp==2.2.0 returns TWO streams:
                #
                #   read_stream
                #   write_stream
                # --------------------------------------------------

                async with streamable_http_client(
                    self.base_url,
                    http_client=http_client
                ) as (
                    read_stream,
                    write_stream
                ):

                    print(
                        "[MCP] Streamable HTTP connection established"
                    )

                    # --------------------------------------------------
                    # Create MCP session
                    # --------------------------------------------------

                    async with ClientSession(
                        read_stream,
                        write_stream
                    ) as session:

                        # --------------------------------------------------
                        # Initialize MCP
                        # --------------------------------------------------

                        print(
                            "[MCP] Initializing MCP session..."
                        )

                        init_result = await session.initialize()

                        print(
                            "[MCP] MCP session initialized successfully"
                        )

                        # --------------------------------------------------
                        # Server information
                        # --------------------------------------------------

                        if init_result.server_info:

                            print(
                                f"[MCP] Server name: "
                                f"{init_result.server_info.name}"
                            )

                            print(
                                f"[MCP] Server version: "
                                f"{init_result.server_info.version}"
                            )

                        # --------------------------------------------------
                        # List available tools
                        # --------------------------------------------------

                        print(
                            "[MCP] Fetching available tools..."
                        )

                        tools_result = await session.list_tools()

                        available_tools = [
                            tool.name
                            for tool in tools_result.tools
                        ]

                        print(
                            f"[MCP] Available tools: "
                            f"{available_tools}"
                        )

                        # --------------------------------------------------
                        # Check requested tool
                        # --------------------------------------------------

                        if tool_name not in available_tools:

                            raise RuntimeError(
                                f"UnfoldIP MCP tool "
                                f"'{tool_name}' is not available. "
                                f"Available tools: "
                                f"{available_tools}"
                            )

                        # --------------------------------------------------
                        # Call MCP tool
                        # --------------------------------------------------

                        print(
                            f"[MCP] Calling tool "
                            f"'{tool_name}'..."
                        )

                        result = await session.call_tool(
                            tool_name,
                            arguments=args
                        )

                        print(
                            f"[MCP] Tool '{tool_name}' "
                            f"completed successfully"
                        )

                        print(
                            f"[MCP] Raw result: {result}"
                        )

                        return result

        except Exception as e:

            print("\n[MCP] ERROR")
            print(
                f"[MCP] Error type: "
                f"{type(e).__name__}"
            )
            print(
                f"[MCP] Error: {e}"
            )

            print(
                "[MCP] Full traceback:"
            )

            traceback.print_exc()

            # DO NOT return fake data.
            raise

    # ==============================================================
    # SEARCH PATENTS
    # ==============================================================

    async def search_patents(
        self,
        query: str
    ) -> List[Dict[str, Any]]:

        if not query or not query.strip():

            raise ValueError(
                "Patent search query cannot be empty"
            )

        query = query.strip()

        print(
            f"\n[UNFOLDIP] Searching patents for: "
            f"{query}"
        )

        result = await self._execute_mcp_call(
            tool_name="search_patents",
            args={
                "query": query
            }
        )

        parsed_result = self._parse_mcp_result(
            result
        )

        print(
            f"[UNFOLDIP] Parsed search result:"
        )

        print(
            parsed_result
        )

        return parsed_result

    # ==============================================================
    # GET PATENT
    # ==============================================================

    async def get_patent(
        self,
        patent_number: str
    ) -> Any:

        if not patent_number or not patent_number.strip():

            raise ValueError(
                "Patent number cannot be empty"
            )

        patent_number = patent_number.strip()

        print(
            f"\n[UNFOLDIP] Fetching patent: "
            f"{patent_number}"
        )

        result = await self._execute_mcp_call(
            tool_name="get_patent",
            args={
                "patent_number": patent_number
            }
        )

        parsed_result = self._parse_mcp_result(
            result
        )

        print(
            f"[UNFOLDIP] Parsed patent result:"
        )

        print(
            parsed_result
        )

        return parsed_result

    # ==============================================================
    # PARSE MCP RESULT
    # ==============================================================

    @staticmethod
    def _parse_mcp_result(
        result: Any
    ) -> Any:

        if result is None:
            return []

        print(
            f"[MCP-PARSER] Result type: "
            f"{type(result).__name__}"
        )

        # ----------------------------------------------------------
        # Structured content
        # ----------------------------------------------------------

        structured_content = getattr(
            result,
            "structuredContent",
            None
        )

        if structured_content:

            print(
                "[MCP-PARSER] Found structuredContent"
            )

            return structured_content

        # ----------------------------------------------------------
        # Snake-case variant
        # ----------------------------------------------------------

        structured_content = getattr(
            result,
            "structured_content",
            None
        )

        if structured_content:

            print(
                "[MCP-PARSER] Found structured_content"
            )

            return structured_content

        # ----------------------------------------------------------
        # Standard MCP content blocks
        # ----------------------------------------------------------

        content = getattr(
            result,
            "content",
            None
        )

        if not content:

            print(
                "[MCP-PARSER] No MCP content blocks"
            )

            return []

        parsed = []

        for block in content:

            # ------------------------------------------------------
            # Text content
            # ------------------------------------------------------

            text = getattr(
                block,
                "text",
                None
            )

            if text is None:
                continue

            text = text.strip()

            if not text:
                continue

            # ------------------------------------------------------
            # Attempt JSON parsing
            # ------------------------------------------------------

            try:

                parsed_json = json.loads(
                    text
                )

                parsed.append(
                    parsed_json
                )

            except json.JSONDecodeError:

                # Preserve non-JSON text
                parsed.append(
                    {
                        "text": text
                    }
                )

        return parsed


# ==================================================================
# EXTERNAL CONNECTION MANAGER
# ==================================================================

class ExternalConnectionManager:

    @staticmethod
    def get_unfoldip_client(
        db: Session,
        user_id: int
    ) -> Optional[UnfoldIPClient]:

        print(
            f"\n[UNFOLDIP] Looking for connection "
            f"for user {user_id}"
        )

        # ----------------------------------------------------------
        # Find connected UnfoldIP account
        # ----------------------------------------------------------

        conn = (
            db.query(ExternalConnection)
            .filter(
                ExternalConnection.user_id == user_id,
                ExternalConnection.provider == "unfoldip",
                ExternalConnection.status == "connected"
            )
            .first()
        )

        if not conn:

            print(
                f"[UNFOLDIP] No connected account "
                f"found for user {user_id}"
            )

            return None

        print(
            f"[UNFOLDIP] Connected account found "
            f"for user {user_id}"
        )

        # ----------------------------------------------------------
        # Check access token
        # ----------------------------------------------------------

        if not conn.access_token:

            print(
                "[UNFOLDIP] Connection exists but "
                "access token is missing"
            )

            return None

        # ----------------------------------------------------------
        # Check expiry
        # ----------------------------------------------------------

        if conn.expires_at:

            expires_at = conn.expires_at

            # Make timezone-aware DB datetime comparable
            if expires_at.tzinfo is not None:

                expires_at = expires_at.replace(
                    tzinfo=None
                )

            if expires_at < datetime.utcnow():

                print(
                    f"[UNFOLDIP] Access token expired "
                    f"for user {user_id}"
                )

                conn.status = "expired"

                db.commit()

                return None

        # ----------------------------------------------------------
        # Create client
        # ----------------------------------------------------------

        print(
            f"[UNFOLDIP] Returning connected client "
            f"for user {user_id}"
        )

        return UnfoldIPClient(
            access_token=conn.access_token
        )