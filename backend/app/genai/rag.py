from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

from pypdf import PdfReader

from backend.app.core.config import get_settings
from backend.app.genai.llm import llm_gateway
from backend.app.schemas.contracts import Citation


settings = get_settings()


def _chunk_text(text: str, *, size: int, overlap: int) -> list[str]:
    cleaned = " ".join(text.split())
    chunks: list[str] = []
    start = 0
    while start < len(cleaned):
        end = min(len(cleaned), start + size)
        chunks.append(cleaned[start:end])
        if end >= len(cleaned):
            break
        start = max(0, end - overlap)
    return [chunk for chunk in chunks if chunk.strip()]


def _cosine_similarity(left: list[float], right: list[float]) -> float:
    if not left or not right:
        return 0.0
    numerator = sum(l * r for l, r in zip(left, right, strict=False))
    left_norm = math.sqrt(sum(value * value for value in left)) or 1.0
    right_norm = math.sqrt(sum(value * value for value in right)) or 1.0
    return numerator / (left_norm * right_norm)


def _load_pdf_text(path: Path) -> str:
    reader = PdfReader(str(path))
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def _load_index() -> dict[str, Any]:
    if not settings.vector_index_path.exists():
        return {"documents": []}
    return json.loads(settings.vector_index_path.read_text(encoding="utf-8"))


async def ensure_default_index() -> None:
    settings.backend_data_dir.mkdir(parents=True, exist_ok=True)
    if settings.vector_index_path.exists():
        return
    await ingest_documents([settings.brd_document_path])


async def ingest_documents(paths: list[Path]) -> dict[str, Any]:
    settings.backend_data_dir.mkdir(parents=True, exist_ok=True)
    documents: list[dict[str, Any]] = []
    for path in paths:
      if not path.exists():
          continue
      raw_text = _load_pdf_text(path) if path.suffix.lower() == ".pdf" else path.read_text(encoding="utf-8")
      chunks = _chunk_text(
          raw_text,
          size=settings.docs_chunk_size,
          overlap=settings.docs_chunk_overlap,
      )
      embeddings = await llm_gateway.embed_many(chunks)
      for index, (chunk, embedding) in enumerate(zip(chunks, embeddings, strict=False)):
          documents.append(
              {
                  "chunk_id": f"{path.stem}-{index}",
                  "source": path.name,
                  "text": chunk,
                  "embedding": embedding,
              }
          )
    payload = {"documents": documents}
    settings.vector_index_path.write_text(json.dumps(payload), encoding="utf-8")
    return payload


async def retrieve(query: str, *, limit: int = 4) -> list[Citation]:
    if not query.strip():
        return []
    if not settings.vector_index_path.exists():
        await ensure_default_index()
    index = _load_index()
    query_embedding = await llm_gateway.embed_one(query)
    ranked = []
    for item in index.get("documents", []):
        score = _cosine_similarity(query_embedding, item.get("embedding", []))
        ranked.append((score, item))
    ranked.sort(key=lambda pair: pair[0], reverse=True)
    return [
        Citation(
            source=item["source"],
            chunk_id=item["chunk_id"],
            excerpt=item["text"][:320],
            score=round(score, 4),
        )
        for score, item in ranked[:limit]
    ]
