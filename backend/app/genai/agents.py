from __future__ import annotations

from sqlmodel import Session, select

from backend.app.genai.llm import llm_gateway
from backend.app.genai.rag import retrieve
from backend.app.models.domain import Drive, Eligibility, Registration, Voucher
from backend.app.schemas.contracts import DraftRequest, DraftResponse


async def draft_operational_content(session: Session, request: DraftRequest) -> DraftResponse:
    citations = await retrieve(request.kind.replace("_", " "))
    context: dict[str, object] = {"kind": request.kind}

    if request.registration_id:
        registration = session.get(Registration, request.registration_id)
        eligibility = session.exec(select(Eligibility).where(Eligibility.registration_id == request.registration_id)).first()
        context["registration"] = registration.model_dump() if registration else {}
        context["eligibility"] = eligibility.model_dump() if eligibility else {}
    if request.voucher_id:
        voucher = session.get(Voucher, request.voucher_id)
        context["voucher"] = voucher.model_dump() if voucher else {}
    if request.drive_id:
        drive = session.get(Drive, request.drive_id)
        context["drive"] = drive.model_dump() if drive else {}

    titles = {
        "eligibility_rationale": "Eligibility rationale draft",
        "result_summary": "Assessment result summary draft",
        "voucher_communication": "Voucher communication draft",
        "coordinator_summary": "Coordinator action summary draft",
    }
    system_prompt = (
        "You are an operations drafting agent for Maverick Certification Hub. "
        "Create concise, review-ready drafts grounded in the supplied domain context and citations."
    )
    user_prompt = f"Draft kind: {request.kind}\n\nContext: {context}\n\nCitations: {[item.model_dump() for item in citations]}"
    content, _ = await llm_gateway.complete(system_prompt=system_prompt, user_prompt=user_prompt)
    return DraftResponse(
        title=titles[request.kind],
        content=content,
        citations=citations,
        suggested_actions=[
            "Review the draft before sending or approving.",
            "Compare the output against policy rules and audit history.",
        ],
    )
