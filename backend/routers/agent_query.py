import json
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from agents.context import AgentQueryRequest, AgentQueryResponse
from agents.orchestrator import Orchestrator

# Patent MCP — isolated from the multi-agent system
from patent_mcp import PatentMCPHandler

router = APIRouter(prefix="/api/v1/agent", tags=["agent_query"])
orchestrator = Orchestrator()

# Connector handler registry — add new connectors here to extend the system
_patent_handler = PatentMCPHandler()

CONNECTOR_HANDLERS = {
    "patent_search": _patent_handler,
}


@router.post("/query", response_model=AgentQueryResponse)
async def agent_query_endpoint(request: AgentQueryRequest):
    """
    Query the multi-agent system with a natural language query (non-streaming).
    If a patent_search connector is attached, this returns a simplified JSON response
    (streaming is the preferred path for patent search).
    """
    # --- Explicit connector routing (non-streaming fallback) ---
    if request.has_connector("patent_search"):
        print(f"[AGENT_ROUTER] Connector: patent_search — routing to PatentMCPHandler")
        full_text = ""
        citations = []
        try:
            async for event in _patent_handler.search_patents_stream(request.query):
                if event.get("type") == "token":
                    full_text += event.get("content", "")
                elif event.get("type") == "meta":
                    citations = event.get("citations", [])
        except Exception as e:
            print(f"[AGENT_ROUTER] PatentMCP error: {e}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Patent search could not be completed. Please try again."
            )
        return AgentQueryResponse(
            request_id="patent_mcp",
            answer=full_text or "No patent results were found.",
            agents_used=["Lens Patent Search"],
            citations=citations,
            confidence={"score": 0.90, "level": "HIGH"},
            safety={"decision": "ANSWER"}
        )

    # --- Normal multi-agent path (unchanged) ---
    try:
        response = await orchestrator.run(request)
        return response
    except Exception as e:
        print(f"[AGENT_ROUTER] Error processing query: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The multi-agent analysis could not be completed. Please try again."
        )

@router.post("/query/stream")
async def agent_query_stream_endpoint(request: AgentQueryRequest):
    """
    Query the multi-agent system with real-time SSE token streaming.

    ROUTING DECISION (happens before any agent logic):
    ─────────────────────────────────────────────────
    connector = patent_search  →  PatentMCPHandler  →  Lens API
    no connector               →  Existing multi-agent system
    """

    async def event_generator():
        # ── EXPLICIT CONNECTOR ROUTING ─────────────────────────────────────
        if request.has_connector("patent_search"):
            print(f"[AGENT_STREAM_ROUTER] Connector: patent_search — bypassing multi-agent")
            try:
                async for event in _patent_handler.search_patents_stream(request.query):
                    yield f"data: {json.dumps(event)}\n\n"
            except Exception as e:
                print(f"[AGENT_STREAM_ROUTER] PatentMCP stream error: {e}")
                yield f"data: {json.dumps({'type': 'error', 'message': 'Patent search encountered an error. Please try again.'})}\n\n"
            return

        # ── NORMAL MULTI-AGENT PATH (completely unchanged) ─────────────────
        try:
            async for event in orchestrator.run_stream(request):
                yield f"data: {json.dumps(event)}\n\n"
        except Exception as e:
            print(f"[AGENT_STREAM_ROUTER] Error during streaming: {str(e)}")
            err_payload = {"type": "error", "message": str(e)}
            yield f"data: {json.dumps(err_payload)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )
