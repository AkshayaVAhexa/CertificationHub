from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session

from backend.app.api.routes.analytics import router as analytics_router
from backend.app.api.routes.approvals import router as approvals_router
from backend.app.api.routes.assistant import router as assistant_router
from backend.app.api.routes.candidate import router as candidate_router
from backend.app.api.routes.certificates import router as certificates_router
from backend.app.api.routes.dashboard import router as dashboard_router
from backend.app.api.routes.drives import router as drives_router
from backend.app.api.routes.registrations import router as registrations_router
from backend.app.api.routes.results import router as results_router
from backend.app.api.routes.system import router as system_router
from backend.app.api.routes.vouchers import router as vouchers_router
from backend.app.core.config import get_settings
from backend.app.core.database import create_db_and_tables, engine
from backend.app.genai.rag import ensure_default_index
from backend.app.services.operations import seed_demo_data


settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    create_db_and_tables()
    with Session(engine) as session:
        seed_demo_data(session)
    await ensure_default_index()
    yield


app = FastAPI(title=settings.app_name, lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(system_router)
app.include_router(dashboard_router, prefix="/api")
app.include_router(certificates_router, prefix="/api")
app.include_router(drives_router, prefix="/api")
app.include_router(registrations_router, prefix="/api")
app.include_router(approvals_router, prefix="/api")
app.include_router(results_router, prefix="/api")
app.include_router(vouchers_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(assistant_router, prefix="/api")
app.include_router(candidate_router, prefix="/api")
