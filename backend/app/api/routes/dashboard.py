from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlmodel import Session

from backend.app.core.database import get_session
from backend.app.schemas.contracts import DashboardResponse, HomeResponse
from backend.app.services.operations import get_dashboard_data, get_home_summary


router = APIRouter(tags=["dashboard"])


@router.get("/home", response_model=HomeResponse)
def read_home(session: Session = Depends(get_session)) -> HomeResponse:
    return get_home_summary(session)


@router.get("/dashboard", response_model=DashboardResponse)
def read_dashboard(session: Session = Depends(get_session)) -> DashboardResponse:
    return get_dashboard_data(session)
