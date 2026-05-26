from __future__ import annotations

import asyncio
import math
from collections import Counter
from typing import Any

from openai import AsyncOpenAI, BadRequestError

from backend.app.core.config import get_settings


settings = get_settings()


class LlmGateway:
    def __init__(self) -> None:
        self._client: AsyncOpenAI | None = None
        if settings.llm_api_key:
            self._client = AsyncOpenAI(
                api_key=settings.llm_api_key,
                base_url=settings.llm_api_base,
            )

    @property
    def configured(self) -> bool:
        return self._client is not None

    def _default_temperature_only_model(self) -> bool:
        model = settings.llm_model.strip().lower()
        return model.startswith("gpt-5")

    def _build_chat_request(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        temperature: float | None,
        stream: bool,
    ) -> dict[str, Any]:
        request: dict[str, Any] = {
            "model": settings.llm_model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "stream": stream,
        }
        if temperature is not None:
            request["temperature"] = temperature
        return request

    def _temperature_unsupported(self, exc: BadRequestError) -> bool:
        body = exc.body if isinstance(exc.body, dict) else {}
        error = body.get("error") if isinstance(body, dict) else {}
        message = str(exc).lower()
        param = None
        code = None

        if isinstance(error, dict):
            message = f"{message} {str(error.get('message', '')).lower()}".strip()
            param = error.get("param")
            code = error.get("code")

        return param == "temperature" or (code == "unsupported_value" and "temperature" in message) or (
            "temperature" in message and "default (1)" in message
        )

    async def _create_chat_completion(
        self,
        *,
        system_prompt: str,
        user_prompt: str,
        temperature: float | None,
        stream: bool,
    ):
        if not self._client:
            raise RuntimeError("LLM client is not configured.")

        resolved_temperature = None if self._default_temperature_only_model() else temperature
        request = self._build_chat_request(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            temperature=resolved_temperature,
            stream=stream,
        )
        try:
            return await self._client.chat.completions.create(**request)
        except BadRequestError as exc:
            if resolved_temperature is None or not self._temperature_unsupported(exc):
                raise

            retry_request = self._build_chat_request(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                temperature=None,
                stream=stream,
            )
            return await self._client.chat.completions.create(**retry_request)

    async def complete(self, *, system_prompt: str, user_prompt: str, temperature: float = 0.2) -> tuple[str, str]:
        if not self._client:
            answer = (
                "Running in fallback GenAI mode because no LLM API key is configured. "
                "The assistant is still grounding answers on retrieved certification data and BRD content."
            )
            return answer, "fallback-grounded"

        response = await self._create_chat_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            temperature=temperature,
            stream=False,
        )
        content = response.choices[0].message.content or "No response generated."
        return content, response.model or settings.llm_model

    async def stream_complete(self, *, system_prompt: str, user_prompt: str, temperature: float = 0.2):
        if not self._client:
            fallback, model = await self.complete(
                system_prompt=system_prompt,
                user_prompt=user_prompt,
                temperature=temperature,
            )
            for token in fallback.split(" "):
                yield {"type": "chunk", "delta": f"{token} "}
                await asyncio.sleep(0.01)
            yield {"type": "meta", "model": model}
            return

        stream = await self._create_chat_completion(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            temperature=temperature,
            stream=True,
        )
        async for chunk in stream:
            delta = chunk.choices[0].delta.content or ""
            if delta:
                yield {"type": "chunk", "delta": delta}
        yield {"type": "meta", "model": settings.llm_model}

    async def embed_many(self, texts: list[str]) -> list[list[float]]:
        if not texts:
            return []
        if not self._client:
            return [self._fallback_embedding(text) for text in texts]

        response = await self._client.embeddings.create(
            model=settings.embedding_model,
            input=texts,
        )
        return [item.embedding for item in response.data]

    async def embed_one(self, text: str) -> list[float]:
        return (await self.embed_many([text]))[0]

    def _fallback_embedding(self, text: str, size: int = 96) -> list[float]:
        counts = Counter(token.lower() for token in text.split())
        vector = [0.0] * size
        for token, weight in counts.items():
            vector[hash(token) % size] += float(weight)
        norm = math.sqrt(sum(value * value for value in vector)) or 1.0
        return [value / norm for value in vector]


llm_gateway = LlmGateway()
