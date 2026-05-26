from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlmodel import Session

from backend.app.core.database import get_session
from backend.app.schemas.contracts import MutationResponse, RegistrationCreateRequest, StatusLookupResponse
from backend.app.services.operations import (
    create_registration,
    get_completion_certificate,
    get_status_lookup,
    upload_completion_certificate,
)


router = APIRouter(prefix="/registrations", tags=["registrations"])


@router.get("/status", response_model=StatusLookupResponse)
def lookup_status(query: str = Query(default=""), session: Session = Depends(get_session)) -> StatusLookupResponse:
    return get_status_lookup(session, query)


@router.post("", response_model=MutationResponse)
def post_registration(
    payload: RegistrationCreateRequest, session: Session = Depends(get_session)
) -> MutationResponse:
    return create_registration(session, payload)


@router.post("/{registration_id}/completion-certificate", response_model=MutationResponse)
async def post_completion_certificate(
    registration_id: str,
    file: UploadFile = File(...),
    uploader_name: str = Form(default="Candidate Self-Service"),
    session: Session = Depends(get_session),
) -> MutationResponse:
    file_bytes = await file.read()
    return upload_completion_certificate(
        session,
        registration_id=registration_id,
        file_name=file.filename or "completion-certificate.pdf",
        content_type=file.content_type or "application/octet-stream",
        file_bytes=file_bytes,
        uploaded_by=uploader_name,
    )


@router.get("/completion-certificates/{upload_id}/file")
def read_completion_certificate_file(upload_id: str, session: Session = Depends(get_session)) -> FileResponse:
    upload = get_completion_certificate(session, upload_id)
    if not upload:
        raise HTTPException(status_code=404, detail="Completion certificate not found.")
    file_path = Path(upload.stored_path)
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Uploaded certificate file not found.")
    return FileResponse(path=file_path, media_type=upload.content_type, filename=upload.file_name)
