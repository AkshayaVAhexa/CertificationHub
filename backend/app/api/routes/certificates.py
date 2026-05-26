from __future__ import annotations

from fastapi import APIRouter, Query

from backend.app.schemas.contracts import CertificateSummary
from backend.app.services.certificates import list_certificates


router = APIRouter(prefix="/certificates", tags=["certificates"])


@router.get("", response_model=list[CertificateSummary])
def read_certificates(
    provider: str | None = Query(default=None),
    q: str | None = Query(default=None),
) -> list[CertificateSummary]:
    return [CertificateSummary(**item) for item in list_certificates(provider=provider, search=q)]
