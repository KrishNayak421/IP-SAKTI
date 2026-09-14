import sys

# Cursor/Windows terminals often are not a TTY, so Python block-buffers stdout
# and print() logs never appear until the process exits or the buffer fills.
try:
    sys.stdout.reconfigure(line_buffering=True)
    sys.stderr.reconfigure(line_buffering=True)
except Exception:
    pass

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

cors_origins_list = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
origins = list(dict.fromkeys([
    *cors_origins_list,
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "https://ip-sakti-omega.vercel.app",
    "http://13.233.7.235:3000",
    "https://ipsakti.publicvm.com",
    "http://ipsakti.publicvm.com",
    "http://13.233.7.235",
    "https://13.233.7.235",
]))

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

all_routers = [
    auth_router,
    products_router,
    regulatory_router,
    agent_router,
    voice_router,
    connectors_router,
    risk_scanner_router,
    ip_strategy_router,
    chat_router,
]

for router in all_routers:
    app.include_router(router)
    app.include_router(router, prefix="/api")

@app.get("/health")
@app.get("/api/health")
def health_check():
    return {"status": "ok"}

@app.get("/docs", include_in_schema=False)
@app.get("/api/docs", include_in_schema=False)
async def custom_swagger_ui():
    return get_swagger_ui_html(
        openapi_url="/api/openapi.json",
        title="IP-SAKTI API Docs",
    )