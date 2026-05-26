from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlmodel import Session

from backend.app.core.database import get_session
from backend.app.schemas.contracts import DriveCreateRequest, DriveOption, DrivesResponse, MutationResponse
from backend.app.services.operations import create_drive, get_drive_options, get_drives_data


router = APIRouter(prefix="/drives", tags=["drives"])


@router.get("", response_model=DrivesResponse)
def read_drives(session: Session = Depends(get_session)) -> DrivesResponse:
    return get_drives_data(session)


@router.get("/options", response_model=list[DriveOption])
def read_drive_options(session: Session = Depends(get_session)) -> list[DriveOption]:
    return get_drive_options(session)


@router.post("", response_model=MutationResponse)
def post_drive(payload: DriveCreateRequest, session: Session = Depends(get_session)) -> MutationResponse:
    return create_drive(session, payload)
