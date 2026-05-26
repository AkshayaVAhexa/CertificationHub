from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = Field(default="Maverick Certification Hub GenAI", alias="APP_NAME")
    app_env: str = Field(default="development", alias="APP_ENV")
    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://127.0.0.1:3000"],
        alias="CORS_ORIGINS",
    )
    backend_database_url: str = Field(
        default="sqlite:///./backend/data/maverick_genai.db",
        alias="BACKEND_DATABASE_URL",
    )
    voucher_secret: str = Field(default="maverick-demo-secret-rotate-in-production", alias="VOUCHER_SECRET")
    llm_api_key: str | None = Field(default=None, alias="LLM_API_KEY")
    llm_api_base: str | None = Field(default=None, alias="LLM_API_BASE")
    llm_model: str = Field(default="gpt-4.1-mini", alias="LLM_MODEL")
    embedding_model: str = Field(default="text-embedding-3-small", alias="EMBEDDING_MODEL")
    llm_provider_name: str = Field(default="openai-compatible", alias="LLM_PROVIDER_NAME")
    docs_chunk_size: int = Field(default=1100, alias="DOCS_CHUNK_SIZE")
    docs_chunk_overlap: int = Field(default=160, alias="DOCS_CHUNK_OVERLAP")

    @property
    def project_root(self) -> Path:
        return Path(__file__).resolve().parents[3]

    @property
    def backend_data_dir(self) -> Path:
        return self.project_root / "backend" / "data"

    @property
    def sqlalchemy_database_url(self) -> str:
        value = self.backend_database_url

        if value.startswith("file:"):
            relative_path = value.removeprefix("file:")
            normalized = relative_path.lstrip("./\\").replace("\\", "/")
            return f"sqlite:///{normalized}"

        return value

    @property
    def vector_index_path(self) -> Path:
        return self.backend_data_dir / "rag_index.json"

    @property
    def completion_certificate_dir(self) -> Path:
        return self.backend_data_dir / "completion-certificates"

    @property
    def brd_document_path(self) -> Path:
        return self.project_root / "Maverick Certification Hub BRD.pdf"


@lru_cache
def get_settings() -> Settings:
    return Settings()
