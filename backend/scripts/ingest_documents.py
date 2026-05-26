import asyncio

from backend.app.core.config import get_settings
from backend.app.genai.rag import ingest_documents


async def main() -> None:
    settings = get_settings()
    payload = await ingest_documents([settings.brd_document_path])
    print(f"Ingested {len(payload['documents'])} document chunks.")


if __name__ == "__main__":
    asyncio.run(main())
