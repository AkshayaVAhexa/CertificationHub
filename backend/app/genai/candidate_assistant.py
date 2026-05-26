from __future__ import annotations

from backend.app.genai.llm import llm_gateway
from backend.app.genai.rag import retrieve
from backend.app.schemas.contracts import AssistantResponse


async def answer_candidate_question(message: str, *, context: dict | None = None) -> AssistantResponse:
    citations = await retrieve(message)
    system_prompt = (
        "You are the Maverick Certification Hub candidate assistant. "
        "Help candidates with registration guidance, policy FAQs, status explanations, and support intents like STATUS, HELP, and RESCHEDULE. "
        "Stay grounded in the provided context and retrieved policy excerpts."
    )
    user_prompt = (
        f"Candidate message: {message}\n\n"
        f"Context: {context or {}}\n\n"
        f"Retrieved citations: {[item.model_dump() for item in citations]}"
    )
    answer, model = await llm_gateway.complete(system_prompt=system_prompt, user_prompt=user_prompt)
    return AssistantResponse(
        answer=answer,
        citations=citations,
        suggested_actions=[
            "Complete any missing registration fields.",
            "Use the status lookup if you already submitted a registration.",
            "Ask for reschedule guidance if your preferred slot changed.",
        ],
        model=model,
        grounded=True,
    )


async def stream_candidate_question(message: str, *, context: dict | None = None):
    citations = await retrieve(message)
    system_prompt = (
        "You are the Maverick Certification Hub candidate assistant. "
        "Be clear, friendly, and grounded in the provided certification policy excerpts."
    )
    user_prompt = (
        f"Candidate message: {message}\n\n"
        f"Context: {context or {}}\n\n"
        f"Retrieved citations: {[item.model_dump() for item in citations]}"
    )
    async for event in llm_gateway.stream_complete(system_prompt=system_prompt, user_prompt=user_prompt):
        yield event
    yield {
        "type": "done",
        "citations": [item.model_dump() for item in citations],
        "suggested_actions": [
            "Finish registration if your profile is still incomplete.",
            "Use status lookup after submitting.",
            "Ask for reschedule support when needed.",
        ],
    }
