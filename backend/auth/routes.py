from fastapi import APIRouter, Depends, HTTPException, Response, Request,status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
import httpx

from database import get_db
from models import User
from auth.config import settings
from auth.service import create_access_token, get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])

@router.get("/login")
def login():
    """Redirects the user to the Google OAuth2 consent screen."""
    google_auth_url = "https://accounts.google.com/o/oauth2/v2/auth"
    params = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "response_type": "code",
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
        "scope": "openid email profile",
        "access_type": "offline",
        "prompt": "consent",
    }
    url = f"{google_auth_url}?client_id={params['client_id']}&response_type={params['response_type']}&redirect_uri={params['redirect_uri']}&scope={params['scope']}&access_type={params['access_type']}&prompt={params['prompt']}"
    return RedirectResponse(url)

@router.get("/callback")
async def callback(code: str, response: Response, db: Session = Depends(get_db)):
    """Handles the callback from Google OAuth2."""
    token_url = "https://oauth2.googleapis.com/token"
    token_data = {
        "client_id": settings.GOOGLE_CLIENT_ID,
        "client_secret": settings.GOOGLE_CLIENT_SECRET,
        "code": code,
        "grant_type": "authorization_code",
        "redirect_uri": settings.GOOGLE_REDIRECT_URI,
    }
    
    timeout_config = httpx.Timeout(30.0, connect=15.0)
    async with httpx.AsyncClient(timeout=timeout_config) as client:
        try:
            token_res = await client.post(token_url, data=token_data)
        except httpx.ConnectTimeout:
            print(f"[AUTH_ROUTER] ConnectTimeout connecting to Google OAuth token endpoint: {token_url}")
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="Connection to Google authentication server timed out. Please verify outbound HTTPS connectivity or Security Group egress rules on the server."
            )
        except httpx.RequestError as exc:
            print(f"[AUTH_ROUTER] Network error requesting Google OAuth token: {exc}")
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Network error communicating with Google authentication server: {str(exc)}"
            )

        if token_res.status_code != 200:
            print(f"[AUTH_ROUTER] Google token error: {token_res.status_code} - {token_res.text}")
            raise HTTPException(status_code=400, detail=f"Failed to retrieve token from Google: {token_res.text}")
        
        token_json = token_res.json()
        access_token = token_json.get("access_token")
        
        if not access_token:
            raise HTTPException(status_code=400, detail="No access token returned")

        # Get user info from Google
        userinfo_url = "https://www.googleapis.com/oauth2/v3/userinfo"
        headers = {"Authorization": f"Bearer {access_token}"}
        try:
            userinfo_res = await client.get(userinfo_url, headers=headers)
        except httpx.RequestError as exc:
            print(f"[AUTH_ROUTER] Network error fetching userinfo: {exc}")
            raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Failed to fetch user info from Google.")
        
        if userinfo_res.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to get user info")
            
        userinfo = userinfo_res.json()

    google_id = userinfo.get("sub")
    email = userinfo.get("email")
    name = userinfo.get("name")
    picture = userinfo.get("picture")

    if not google_id or not email:
        raise HTTPException(status_code=400, detail="Incomplete user info returned from Google")

    # Find or create user
    user = db.query(User).filter(User.google_id == google_id).first()
    if not user:
        user = User(
            google_id=google_id,
            email=email,
            name=name,
            picture=picture
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # Generate our own JWT
    jwt_token = create_access_token(data={"sub": str(user.id)})
    
    # We redirect to the frontend with the cookie set
    redirect_response = RedirectResponse(url=settings.POST_LOGIN_REDIRECT_URL)
    redirect_response.set_cookie(
        key="access_token",
        value=jwt_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="none" if settings.COOKIE_SECURE else "lax",
        max_age=7 * 24 * 60 * 60, # 7 days
    )
    return redirect_response

@router.get("/demo-login")
@router.post("/demo-login")
def demo_login(user_id: int = 8, db: Session = Depends(get_db)):
    """
    Instantly authenticates as an existing user for verification / demo access.
    Defaults to User 8 (who owns multiple active products).
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        user = db.query(User).first()
    if not user:
        raise HTTPException(status_code=404, detail="No users found in database.")
    
    jwt_token = create_access_token(data={"sub": str(user.id)})
    redirect_response = RedirectResponse(url=settings.POST_LOGIN_REDIRECT_URL)
    redirect_response.set_cookie(
        key="access_token",
        value=jwt_token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="none" if settings.COOKIE_SECURE else "lax",
        max_age=7 * 24 * 60 * 60, # 7 days
    )
    return redirect_response

@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    """Returns the currently authenticated user."""
    return {
        "id": current_user.id,
        "email": current_user.email,
        "name": current_user.name,
        "picture": current_user.picture,
    }

@router.post("/logout")
def logout():
    """Clears the authentication cookie."""
    response = Response(status_code=status.HTTP_200_OK)
    response.set_cookie(
        key="access_token",
        value="",
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite="none" if settings.COOKIE_SECURE else "lax",
        max_age=0,
    )
    return {"message": "Logged out successfully"}
