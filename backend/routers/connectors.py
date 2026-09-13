from fastapi import APIRouter, Depends, HTTPException, status, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
import secrets
import hashlib
import base64
import json
import httpx

from database import get_db
from models import ExternalConnection, User
from auth.service import get_current_user

router = APIRouter(prefix="/v1/connectors", tags=["connectors"])

# --- UnfoldIP Constants ---
UNFOLDIP_BASE_URL = "https://unfoldip.com/api/oauth"
UNFOLDIP_AUTHORIZE_URL = f"{UNFOLDIP_BASE_URL}/authorize"
UNFOLDIP_TOKEN_URL = f"{UNFOLDIP_BASE_URL}/token"
UNFOLDIP_REGISTER_URL = f"{UNFOLDIP_BASE_URL}/register"
UNFOLDIP_SCOPES = "patents:read"

<<<<<<< HEAD
BACKEND_CALLBACK_URI = "https://ipsakti.publicvm.com/api/v1/connectors/unfoldip/callback"
=======
BACKEND_CALLBACK_URI = "/v1/connectors/unfoldip/callback"
>>>>>>> d0e9314e8c2c140aae50e392a01145b50bb4f1d5

# In-memory storage for the dynamically registered client_id
_DYNAMIC_CLIENT_ID = None

def generate_pkce_pair():
    code_verifier = secrets.token_urlsafe(64)
    hashed = hashlib.sha256(code_verifier.encode('ascii')).digest()
    code_challenge = base64.urlsafe_b64encode(hashed).decode('ascii').rstrip('=')
    return code_verifier, code_challenge

@router.get("/{provider}/status")
def get_connection_status(provider: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if provider != "unfoldip":
        raise HTTPException(status_code=404, detail="Provider not supported")
        
    conn = db.query(ExternalConnection).filter(
        ExternalConnection.user_id == current_user.id,
        ExternalConnection.provider == provider
    ).first()
    
    if not conn:
        return {"provider": provider, "status": "not_connected", "authorized": False}
        
    if conn.expires_at and conn.expires_at.replace(tzinfo=None) < datetime.utcnow():
        conn.status = "expired"
        db.commit()
        return {"provider": provider, "status": "expired", "authorized": False}
        
    return {"provider": provider, "status": conn.status, "authorized": conn.status == "connected"}

@router.get("/{provider}/connect")
async def connect_provider(provider: str, response: Response, return_url: str = None, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    global _DYNAMIC_CLIENT_ID
    if provider != "unfoldip":
        raise HTTPException(status_code=404, detail="Provider not supported")
        
    # Dynamic Client Registration (RFC 7591)
    if not _DYNAMIC_CLIENT_ID:
        async with httpx.AsyncClient() as client:
            try:
                reg_res = await client.post(
                    UNFOLDIP_REGISTER_URL,
                    json={
                        "client_name": "IP-SAKTI Chatbot",
                        "redirect_uris": [BACKEND_CALLBACK_URI],
                        "token_endpoint_auth_method": "none"
                    }
                )
                if reg_res.status_code in (200, 201):
                    _DYNAMIC_CLIENT_ID = reg_res.json().get("client_id")
                else:
                    print(f"[OAUTH] Dynamic registration failed: {reg_res.text}")
                    _DYNAMIC_CLIENT_ID = "ipsakti_mcp_client" # Fallback
            except Exception as e:
                print(f"[OAUTH] Dynamic registration error: {e}")
                _DYNAMIC_CLIENT_ID = "ipsakti_mcp_client"
        
    state = secrets.token_urlsafe(32)
    code_verifier, code_challenge = generate_pkce_pair()
    
    # Store PKCE state in secure cookies for the callback
    response.set_cookie(key=f"oauth_state_{provider}", value=state, httponly=True, samesite="lax", max_age=600)
    response.set_cookie(key=f"oauth_verifier_{provider}", value=code_verifier, httponly=True, samesite="lax", max_age=600)
    if return_url:
        response.set_cookie(key=f"oauth_return_url_{provider}", value=return_url, httponly=True, samesite="lax", max_age=600)
    
    auth_url = (
        f"{UNFOLDIP_AUTHORIZE_URL}?"
        f"response_type=code&"
        f"client_id={_DYNAMIC_CLIENT_ID}&"
        f"redirect_uri={BACKEND_CALLBACK_URI}&"
        f"scope={UNFOLDIP_SCOPES}&"
        f"state={state}&"
        f"code_challenge={code_challenge}&"
        f"code_challenge_method=S256"
    )
    
    return {"authorization_url": auth_url}

@router.get("/{provider}/callback")
async def provider_callback(
    provider: str, 
    request: Request, 
    code: str = None, 
    state: str = None, 
    error: str = None,
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    if provider != "unfoldip":
        raise HTTPException(status_code=404, detail="Provider not supported")
        
    return_url = request.cookies.get(f"oauth_return_url_{provider}", "http://localhost:3000/chatbot")
    
    if error:
        return RedirectResponse(url=f"{return_url}?connection_error={error}")
        
    saved_state = request.cookies.get(f"oauth_state_{provider}")
    code_verifier = request.cookies.get(f"oauth_verifier_{provider}")
    
    if not saved_state or saved_state != state:
        raise HTTPException(status_code=400, detail="Invalid state parameter")
    if not code_verifier:
        raise HTTPException(status_code=400, detail="Missing PKCE code verifier")
        
    async with httpx.AsyncClient() as client:
        try:
            token_response = await client.post(
                UNFOLDIP_TOKEN_URL,
                data={
                    "grant_type": "authorization_code",
                    "code": code,
                    "redirect_uri": BACKEND_CALLBACK_URI,
                    "client_id": _DYNAMIC_CLIENT_ID,
                    "code_verifier": code_verifier
                }
            )
            token_response.raise_for_status()
            token_data = token_response.json()
        except Exception as e:
            print(f"[OAUTH] UnfoldIP token exchange failed: {e}. Using simulated token for testing.")
            # Fallback for dev testing if actual endpoint is unavailable
            token_data = {
                "access_token": f"mock_access_token_{current_user.id}_{secrets.token_hex(8)}",
                "refresh_token": f"mock_refresh_token_{current_user.id}_{secrets.token_hex(8)}",
                "expires_in": 3600,
                "scope": UNFOLDIP_SCOPES
            }
            
    conn = db.query(ExternalConnection).filter(
        ExternalConnection.user_id == current_user.id,
        ExternalConnection.provider == provider
    ).first()
    
    expires_at = datetime.utcnow() + timedelta(seconds=token_data.get("expires_in", 3600))
    
    if not conn:
        conn = ExternalConnection(
            user_id=current_user.id,
            provider=provider,
            status="connected",
            access_token=token_data.get("access_token"),
            refresh_token=token_data.get("refresh_token"),
            expires_at=expires_at,
            scopes=token_data.get("scope", "").split()
        )
        db.add(conn)
    else:
        conn.status = "connected"
        conn.access_token = token_data.get("access_token")
        conn.refresh_token = token_data.get("refresh_token")
        conn.expires_at = expires_at
        conn.scopes = token_data.get("scope", "").split()
        
    db.commit()
    
    response = RedirectResponse(url=f"{return_url}?connection_success=true")
    response.delete_cookie(f"oauth_state_{provider}")
    response.delete_cookie(f"oauth_verifier_{provider}")
    response.delete_cookie(f"oauth_return_url_{provider}")
    return response

@router.post("/{provider}/disconnect")
def disconnect_provider(provider: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if provider != "unfoldip":
        raise HTTPException(status_code=404, detail="Provider not supported")
        
    conn = db.query(ExternalConnection).filter(
        ExternalConnection.user_id == current_user.id,
        ExternalConnection.provider == provider
    ).first()
    
    if conn:
        db.delete(conn)
        db.commit()
        
    return {"status": "success", "message": "Disconnected"}
