from fastapi.openapi.docs import get_swagger_ui_html
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from auth.routes import router as auth_router
from products.routes import router as products_router
from routers.regulatory import router as regulatory_router
from routers.agent_query import router as agent_router
from risk_scanner.router import router as risk_scanner_router
from ip_strategy.router import router as ip_strategy_router
from routers.chat import router as chat_router
from routers.voice import router as voice_router
from routers.connectors import router as connectors_router
from auth.config import settings

from uvicorn.middleware.proxy_headers import ProxyHeadersMiddleware

# Create all tables (useful if Alembic is not being used immediately)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    openapi_url="/openapi.json",
    docs_url=None,
    root_path="/api",
    title="IP-SAKTI Sahayak"
)

# Handle Nginx reverse-proxy headers (X-Forwarded-Proto, X-Forwarded-For, Host)
app.add_middleware(ProxyHeadersMiddleware, trusted_hosts=["*"])

origins = [
    settings.CORS_ORIGINS,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://ip-sakti-omega.vercel.app",
    "http://13.233.7.235:3000",
    "https://ipsakti.publicvm.com",
    "http://ipsakti.publicvm.com",
    "http://13.233.7.235",
    "https://13.233.7.235",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(products_router)
app.include_router(regulatory_router)
app.include_router(agent_router)
app.include_router(voice_router)
app.include_router(connectors_router)
app.include_router(risk_scanner_router)
app.include_router(ip_strategy_router)
app.include_router(chat_router)

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.get("/docs", include_in_schema=False)
async def custom_swagger_ui():
    return get_swagger_ui_html(
        openapi_url="/api/openapi.json",
        title="IP-SAKTI API Docs",
    )