from fastapi import APIRouter, HTTPException, status
from agents.context import AgentQueryRequest, AgentQueryResponse
from agents.orchestrator import Orchestrator

router = APIRouter(prefix="/api/v1/agent", tags=["agent_query"])
orchestrator = Orchestrator()

@router.post("/query", response_model=AgentQueryResponse)
async def agent_query_endpoint(request: AgentQueryRequest):
    """
    Query the multi-agent system with a natural language query.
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
