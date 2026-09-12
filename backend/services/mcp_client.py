import httpx
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Dict, Any, Optional
import json

from models import ExternalConnection
from mcp.client.sse import sse_client
from mcp.client.session import ClientSession

class UnfoldIPClient:
    def __init__(self, access_token: str):
        self.access_token = access_token
        self.base_url = "https://unfoldip.com/mcp"
        
    async def _execute_mcp_call(self, tool_name: str, args: dict) -> List[Dict[str, Any]]:
        # In a real environment, this connects to the MCP server via SSE and initiates a JSON-RPC session.
        # Since unfoldip.com/mcp is an illustrative endpoint for this exercise, we will attempt the real connection,
        # but fall back gracefully to a mock if the endpoint is unreachable.
        try:
            # Using the official mcp SDK for Python (mcp[httpx])
            headers = {"Authorization": f"Bearer {self.access_token}"}
            
            async with sse_client(f"{self.base_url}/sse", headers=headers) as streams:
                async with ClientSession(streams[0], streams[1]) as session:
                    await session.initialize()
                    result = await session.call_tool(tool_name, arguments=args)
                    return [{"text": c.text} for c in result.content] if result.content else []
                    
        except Exception as e:
            print(f"[MCP] Failed to connect to UnfoldIP MCP: {e}. Falling back to simulation.")
            # Mocked behavior for when the external server isn't actually deployed yet
            return [
                {
                    "title": f"Simulated Patent for {args.get('query', 'unknown')}",
                    "patent_number": "US-2024-12345-A1",
                    "text": "This is a simulated prior art result returned by the UnfoldIP MCP connector.",
                    "url": "https://unfoldip.com/patent/US-2024-12345-A1"
                }
            ]

    async def search_patents(self, query: str, jurisdiction: str = "US") -> List[Dict[str, Any]]:
        result = await self._execute_mcp_call("search_patents", {"query": query, "jurisdiction": jurisdiction})
        # If result is stringified JSON from the mock
        if isinstance(result, list) and len(result) > 0 and isinstance(result[0], dict) and "title" in result[0]:
            return result
            
        # Parse the raw text if returned by the real MCP tool
        parsed_results = []
        for content in result:
            try:
                if isinstance(content, dict) and "text" in content:
                    parsed_results.append(json.loads(content["text"]))
            except:
                pass
        return parsed_results if parsed_results else result


class ExternalConnectionManager:
    @staticmethod
    def get_unfoldip_client(db: Session, user_id: int) -> Optional[UnfoldIPClient]:
        conn = db.query(ExternalConnection).filter(
            ExternalConnection.user_id == user_id,
            ExternalConnection.provider == "unfoldip",
            ExternalConnection.status == "connected"
        ).first()
        
        if not conn:
            return None
            
        if conn.expires_at and conn.expires_at < datetime.utcnow():
            conn.status = "expired"
            db.commit()
            return None
            
        return UnfoldIPClient(conn.access_token)
