from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlmodel import Session

from backend.app.core.database import get_session
from backend.app.schemas.contracts import ApprovalsResponse, EligibilityDecisionRequest, MutationResponse
from backend.app.services.operations import get_approvals_data, resolve_eligibility


router = APIRouter(prefix="/approvals", tags=["approvals"])


@router.get("", response_model=ApprovalsResponse)
def read_approvals(session: Session = Depends(get_session)) -> ApprovalsResponse:
    return get_approvals_data(session)


@router.post("/decision", response_model=MutationResponse)
def post_approval_decision(
    payload: EligibilityDecisionRequest, session: Session = Depends(get_session)
) -> MutationResponse:
    return resolve_eligibility(session, payload)
