from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlmodel import Session

from backend.app.core.database import get_session
from backend.app.schemas.contracts import MutationResponse, ResultImportRequest, ResultsResponse
from backend.app.services.operations import get_results_data, import_result


router = APIRouter(prefix="/results", tags=["results"])


@router.get("", response_model=ResultsResponse)
def read_results(session: Session = Depends(get_session)) -> ResultsResponse:
    return get_results_data(session)


@router.post("", response_model=MutationResponse)
def post_result(payload: ResultImportRequest, session: Session = Depends(get_session)) -> MutationResponse:
    return import_result(session, payload)
