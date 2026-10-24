from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.config import settings
from backend.app.database import engine, Base, SessionLocal
from backend.app.seed import seed_database
from backend.app.api.auth import router as auth_router
from backend.app.api.protected_accounts import router as protected_router
from backend.app.api.vulnerable_baseline import router as vulnerable_router
from backend.app.api.audit import router as audit_router
from backend.app.api.intent_graph import router as graph_router
from backend.app.api.policy import router as policy_router
from backend.app.api.replay import router as replay_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Ensure tables exist and seed deterministic demo data
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield

app = FastAPI(
    title=settings.PROJECT_NAME,
    description=f"{settings.SUBTITLE} — {settings.TAGLINE}",
    version=settings.VERSION,
    lifespan=lifespan
)

# Enable CORS for local Vite development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-APISec-Decision", "X-APISec-Reason", "X-APISec-Event-ID"]
)

# Mount API routers
app.include_router(auth_router, prefix=settings.API_V1_PREFIX)
app.include_router(protected_router, prefix=settings.API_V1_PREFIX)
app.include_router(vulnerable_router, prefix=settings.API_V1_PREFIX)
app.include_router(audit_router, prefix=settings.API_V1_PREFIX)
app.include_router(graph_router, prefix=settings.API_V1_PREFIX)
app.include_router(policy_router, prefix=settings.API_V1_PREFIX)
app.include_router(replay_router, prefix=settings.API_V1_PREFIX)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "subtitle": settings.SUBTITLE,
        "tagline": settings.TAGLINE,
        "version": settings.VERSION
    }
