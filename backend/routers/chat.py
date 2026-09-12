from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from pydantic import BaseModel

from database import get_db
from models import ChatSession, ChatMessage
from agents.orchestrator import Orchestrator
from agents.context import AgentQueryRequest

router = APIRouter(prefix="/api/v1/chat", tags=["chat"])
orchestrator = Orchestrator()

class ChatSessionCreate(BaseModel):
    title: str

class ChatMessageCreate(BaseModel):
    text: str

@router.get("/sessions/{product_id}")
def get_sessions(product_id: int, db: Session = Depends(get_db)):
    sessions = db.query(ChatSession).filter(ChatSession.product_id == product_id).order_by(ChatSession.updated_at.desc()).all()
    return sessions

@router.post("/sessions/{product_id}")
def create_session(product_id: int, session_data: ChatSessionCreate, db: Session = Depends(get_db)):
    db_session = ChatSession(product_id=product_id, title=session_data.title)
    db.add(db_session)
    db.commit()
    db.refresh(db_session)
    return db_session

@router.get("/sessions/{session_id}/messages")
def get_messages(session_id: int, db: Session = Depends(get_db)):
    messages = db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(ChatMessage.created_at.asc()).all()
    return messages

@router.post("/sessions/{session_id}/message")
async def send_message(session_id: int, msg_data: ChatMessageCreate, db: Session = Depends(get_db)):
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # 1. Save User Message
    user_msg = ChatMessage(session_id=session_id, sender="user", text=msg_data.text)
    db.add(user_msg)
    db.commit()

    # 2. Query Agent Orchestrator
    try:
        user_id = session.product.user_id if session.product else None
        request = AgentQueryRequest(query=msg_data.text, user_id=user_id)
        agent_response = await orchestrator.run(request)
        
        # 3. Save Agent Message
        # Handle dicts or pydantic models in citations
        citations_json = []
        if agent_response.citations:
            for c in agent_response.citations:
                is_dict = isinstance(c, dict)
                citations_json.append({
                    "title": c.get("source_title", "Reference") if is_dict else getattr(c, "source_title", "Reference"),
                    "ref": c.get("chunk_id", "") if is_dict else getattr(c, "chunk_id", ""),
                    "snippet": c.get("text", "") if is_dict else getattr(c, "text", "")
                })
        
        agent_msg = ChatMessage(
            session_id=session_id,
            sender="agent",
            text=agent_response.answer,
            citations=citations_json
        )
        db.add(agent_msg)
        
        # Update session updated_at
        from sqlalchemy.sql import func
        session.updated_at = func.now()
        
        db.commit()
        db.refresh(agent_msg)
        db.refresh(user_msg)
        
        return {
            "user_message": user_msg,
            "agent_message": agent_msg,
            "confidence": agent_response.confidence if isinstance(agent_response.confidence, dict) else (agent_response.confidence.model_dump() if hasattr(agent_response.confidence, 'model_dump') else agent_response.confidence),
            "agents_used": agent_response.agents_used,
            "quick_actions": agent_response.quick_actions
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"[CHAT_ROUTER] Error processing query: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The multi-agent analysis could not be completed. Please try again."
        )
