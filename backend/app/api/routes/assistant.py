from __future__ import annotations

import json

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlmodel import Session

from backend.app.core.database import get_session
from backend.app.genai.agents import draft_operational_content
from backend.app.genai.ops_copilot import answer_ops_question, stream_ops_question
from backend.app.schemas.contracts import AssistantRequest, AssistantResponse, DraftRequest, DraftResponse


router = APIRouter(prefix="/assistant", tags=["assistant"])


@router.post("/ops", response_model=AssistantResponse)
async def post_ops_assistant(
    payload: AssistantRequest, session: Session = Depends(get_session)
) -> AssistantResponse:
    return await answer_ops_question(session, payload.message)


@router.post("/ops/stream")
async def post_ops_assistant_stream(
    payload: AssistantRequest, session: Session = Depends(get_session)
) -> StreamingResponse:
    async def event_stream():
        async for event in stream_ops_question(session, payload.message):
            yield json.dumps(event) + "\n"

    return StreamingResponse(event_stream(), media_type="application/x-ndjson")


@router.post("/draft", response_model=DraftResponse)
async def post_draft_agent(
    payload: DraftRequest, session: Session = Depends(get_session)
) -> DraftResponse:
    return await draft_operational_content(session, payload)
