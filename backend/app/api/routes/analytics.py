from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlmodel import Session

from backend.app.core.database import get_session
from backend.app.schemas.contracts import AnalyticsResponse
from backend.app.services.operations import get_analytics_data


router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("", response_model=AnalyticsResponse)
def read_analytics(session: Session = Depends(get_session)) -> AnalyticsResponse:
    return get_analytics_data(session)
