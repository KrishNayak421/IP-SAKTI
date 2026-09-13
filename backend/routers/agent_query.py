import json
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from agents.context import AgentQueryRequest, AgentQueryResponse
from agents.orchestrator import Orchestrator

router = APIRouter(prefix="/api/v1/agent", tags=["agent_query"])
orchestrator = Orchestrator()

@router.post("/query", response_model=AgentQueryResponse)
async def agent_query_endpoint(request: AgentQueryRequest):
    """
    Query the multi-agent system with a natural language query (non-streaming).
    """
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
    """
    async def event_generator():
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
