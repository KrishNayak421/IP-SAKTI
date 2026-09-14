import json
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from pydantic import BaseModel

from database import get_db, SessionLocal
from models import ChatSession, ChatMessage, Product
from agents.orchestrator import Orchestrator
from agents.context import AgentQueryRequest, ConnectorSpec
from typing import Optional, List

router = APIRouter(prefix="/v1/chat", tags=["chat"])
orchestrator = Orchestrator()

class ChatSessionCreate(BaseModel):
    title: str

class ChatSessionUpdate(BaseModel):
    title: str

class ChatMessageCreate(BaseModel):
    text: str
    connectors: Optional[List[ConnectorSpec]] = None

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

@router.patch("/sessions/{session_id}")
@router.put("/sessions/{session_id}")
def update_session(session_id: int, session_data: ChatSessionUpdate, db: Session = Depends(get_db)):
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    clean_title = session_data.title.strip()
    if not clean_title:
        raise HTTPException(status_code=400, detail="Title cannot be empty")
    session.title = clean_title
    db.commit()
    db.refresh(session)
    return session

@router.delete("/sessions/{session_id}")
def delete_session(session_id: int, db: Session = Depends(get_db)):
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    db.delete(session)
    db.commit()
    return {"status": "success", "message": "Session deleted successfully", "id": session_id}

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

    # Fetch Product Context (with Upstash Redis cache)
    context_text = ""
    prod_cache_key = f"prod:ctx:{session.product_id}"
    cs = None
    try:
        from services.cache_service import get_cache_service
        cs = get_cache_service()
        cached_ctx = await cs.get(prod_cache_key)
        if cached_ctx:
            context_text = cached_ctx
    except Exception:
        pass

    if not context_text:
        product = db.query(Product).filter(Product.id == session.product_id).first()
        if product:
            context_parts = []
            if product.name: context_parts.append(f"Name: {product.name}")
            if product.description: context_parts.append(f"Description: {product.description}")
            if product.ingredients: context_parts.append(f"Ingredients: {product.ingredients}")
            if product.dosage_form: context_parts.append(f"Dosage Form: {product.dosage_form}")
            if product.shelf_life: context_parts.append(f"Shelf Life: {product.shelf_life}")
            if product.batch_size: context_parts.append(f"Batch Size: {product.batch_size}")
            if product.manufacturing_process: context_parts.append(f"Manufacturing Process: {product.manufacturing_process}")
            
            if context_parts:
                context_text = f"\n\n[System Note - Product Context for Analysis: {', '.join(context_parts)}]"
                if cs:
                    try:
                        await cs.set(prod_cache_key, context_text, ex=3600)
                    except Exception:
                        pass

    # 2. Query Agent Orchestrator
    try:
        user_id = session.product.user_id if session.product else None
        request = AgentQueryRequest(
            query=msg_data.text + context_text,
            user_id=user_id,
            connectors=msg_data.connectors or [],
        )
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

@router.post("/sessions/{session_id}/message/stream")
async def send_message_stream(session_id: int, msg_data: ChatMessageCreate, db: Session = Depends(get_db)):
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    # 1. Save User Message immediately
    user_msg = ChatMessage(session_id=session_id, sender="user", text=msg_data.text)
    db.add(user_msg)
    db.commit()
    db.refresh(user_msg)

    # 2. Fetch Product Context
    context_text = ""
    prod_cache_key = f"prod:ctx:{session.product_id}"
    cs = None
    try:
        from services.cache_service import get_cache_service
        cs = get_cache_service()
        cached_ctx = await cs.get(prod_cache_key)
        if cached_ctx:
            context_text = cached_ctx
    except Exception:
        pass

    if not context_text:
        product = db.query(Product).filter(Product.id == session.product_id).first()
        if product:
            context_parts = []
            if product.name: context_parts.append(f"Name: {product.name}")
            if product.description: context_parts.append(f"Description: {product.description}")
            if product.ingredients: context_parts.append(f"Ingredients: {product.ingredients}")
            if product.dosage_form: context_parts.append(f"Dosage Form: {product.dosage_form}")
            if product.shelf_life: context_parts.append(f"Shelf Life: {product.shelf_life}")
            if product.batch_size: context_parts.append(f"Batch Size: {product.batch_size}")
            if product.manufacturing_process: context_parts.append(f"Manufacturing Process: {product.manufacturing_process}")
            
            if context_parts:
                context_text = f"\n\n[System Note - Product Context for Analysis: {', '.join(context_parts)}]"
                if cs:
                    try:
                        await cs.set(prod_cache_key, context_text, ex=3600)
                    except Exception:
                        pass

    user_id = session.product.user_id if session.product else None
    request = AgentQueryRequest(
        query=msg_data.text + context_text,
        user_id=user_id,
        connectors=msg_data.connectors or [],
    )
    user_msg_id = user_msg.id
    user_msg_time = user_msg.created_at.isoformat() if user_msg.created_at else None

    # Handle explicit connectors that bypass standard orchestration
    if request.has_connector("patent_search"):
        from patent_mcp.handler import PatentMCPHandler
        from patent_mcp.schemas import PatentSearchRequest

        async def patent_event_generator():
            yield f"data: {json.dumps({'type': 'user_message', 'id': user_msg_id, 'created_at': user_msg_time})}\n\n"
            
            handler = PatentMCPHandler()
            
            full_answer = ""
            citations_list = []
            
            try:
                print(f"[SSE_DEBUG] Starting patent event stream for query: {msg_data.text}")
                async for event in handler.search_patents_stream(request.query):
                    print(f"[SSE_DEBUG] Yielding event type={event.get('type')}: {str(event)[:150]}")
                    yield f"data: {json.dumps(event)}\n\n"
                    
                    if event.get("type") == "token":
                        full_answer += event.get("content", "")
                    elif event.get("type") == "meta":
                        citations_list = event.get("citations", [])
                print("[SSE_DEBUG] Patent event stream completed successfully")
                
                # Persist agent message to DB upon completion
                with SessionLocal() as stream_db:
                    citations_json = []
                    for c in citations_list:
                        citations_json.append({
                            "title": c.get("source_title", "Reference"),
                            "ref": c.get("chunk_id", ""),
                            "snippet": c.get("snippet", c.get("text", ""))
                        })

                    agent_msg = ChatMessage(
                        session_id=session_id,
                        sender="agent",
                        text=full_answer,
                        citations=citations_json
                    )
                    stream_db.add(agent_msg)
                    stream_db.commit()
                    stream_db.refresh(agent_msg)
                    
                    # Yield done event with the db ID
                    yield f"data: {json.dumps({'type': 'done', 'agent_message_id': agent_msg.id})}\n\n"

                    s = stream_db.query(ChatSession).filter(ChatSession.id == session_id).first()
                    if s:
                        from sqlalchemy.sql import func
                        s.updated_at = func.now()
                        stream_db.commit()

            except Exception as e:
                import traceback
                traceback.print_exc()
                yield f"data: {json.dumps({'type': 'error', 'message': str(e)})}\n\n"
        
        return StreamingResponse(patent_event_generator(), media_type="text/event-stream")

    async def event_generator():
        # First notify frontend of saved user message
        yield f"data: {json.dumps({'type': 'user_message', 'id': user_msg_id, 'created_at': user_msg_time})}\n\n"

        full_answer = ""
        citations_list = []

        try:
            async for event in orchestrator.run_stream(request):
                event_type = event.get("type")
                if event_type == "token":
                    full_answer += event.get("content", "")
                elif event_type == "meta":
                    citations_list = event.get("citations", [])

                if event_type != "done":
                    yield f"data: {json.dumps(event)}\n\n"

            # Persist agent message to DB upon completion
            with SessionLocal() as stream_db:
                citations_json = []
                for c in citations_list:
                    citations_json.append({
                        "title": c.get("source_title", "Reference"),
                        "ref": c.get("chunk_id", ""),
                        "snippet": c.get("snippet", c.get("text", ""))
                    })

                agent_msg = ChatMessage(
                    session_id=session_id,
                    sender="agent",
                    text=full_answer,
                    citations=citations_json
                )
                stream_db.add(agent_msg)

                s = stream_db.query(ChatSession).filter(ChatSession.id == session_id).first()
                if s:
                    from sqlalchemy.sql import func
                    s.updated_at = func.now()

                stream_db.commit()
                stream_db.refresh(agent_msg)

                done_payload = {
                    "type": "done",
                    "agent_message_id": agent_msg.id,
                    "created_at": agent_msg.created_at.isoformat() if agent_msg.created_at else None,
                    "citations": citations_json
                }
                yield f"data: {json.dumps(done_payload)}\n\n"

        except Exception as e:
            print(f"[CHAT_STREAM_ROUTER] Error during streaming: {str(e)}")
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
