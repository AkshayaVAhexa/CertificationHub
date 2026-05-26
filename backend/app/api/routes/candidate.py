from __future__ import annotations

import json

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from backend.app.genai.candidate_assistant import answer_candidate_question, stream_candidate_question
from backend.app.schemas.contracts import AssistantRequest, AssistantResponse


router = APIRouter(prefix="/candidate", tags=["candidate"])


@router.post("/assistant", response_model=AssistantResponse)
async def post_candidate_assistant(payload: AssistantRequest) -> AssistantResponse:
    return await answer_candidate_question(payload.message, context=payload.context)


@router.post("/assistant/stream")
async def post_candidate_assistant_stream(payload: AssistantRequest) -> StreamingResponse:
    async def event_stream():
        async for event in stream_candidate_question(payload.message, context=payload.context):
            yield json.dumps(event) + "\n"

    return StreamingResponse(event_stream(), media_type="application/x-ndjson")
