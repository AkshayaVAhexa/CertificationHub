from __future__ import annotations

from sqlmodel import Session

from backend.app.genai.llm import llm_gateway
from backend.app.genai.rag import retrieve
from backend.app.schemas.contracts import AssistantResponse
from backend.app.services.operations import get_ops_context


async def answer_ops_question(session: Session, message: str) -> AssistantResponse:
    citations = await retrieve(message)
    ops_context = get_ops_context(session)
    system_prompt = (
        "You are the Maverick Certification Hub operations copilot. "
        "Answer only from the supplied operational context and retrieved policy excerpts. "
        "Be concise, actionable, and explain the next best step for coordinators."
    )
    user_prompt = (
        f"Question: {message}\n\n"
        f"Operational context:\n{ops_context}\n\n"
        f"Retrieved citations:\n{[item.model_dump() for item in citations]}"
    )
    answer, model = await llm_gateway.complete(system_prompt=system_prompt, user_prompt=user_prompt)
    suggested_actions = [
        "Review pending approvals first if the queue is non-zero.",
        "Capture results for eligible candidates who are still waiting.",
        "Issue or remind vouchers before expiry windows slip.",
    ]
    return AssistantResponse(
        answer=answer,
        citations=citations,
        suggested_actions=suggested_actions,
        model=model,
        grounded=True,
    )


async def stream_ops_question(session: Session, message: str):
    citations = await retrieve(message)
    ops_context = get_ops_context(session)
    system_prompt = (
        "You are the Maverick Certification Hub operations copilot. "
        "Stay grounded in the provided operational context and policy excerpts."
    )
    user_prompt = (
        f"Question: {message}\n\n"
        f"Operational context:\n{ops_context}\n\n"
        f"Retrieved citations:\n{[item.model_dump() for item in citations]}"
    )
    async for event in llm_gateway.stream_complete(system_prompt=system_prompt, user_prompt=user_prompt):
        yield event
    yield {
        "type": "done",
        "citations": [item.model_dump() for item in citations],
        "suggested_actions": [
            "Review the pending approval queue.",
            "Import fresh assessment results.",
            "Issue or remind vouchers before expiry.",
        ],
    }
