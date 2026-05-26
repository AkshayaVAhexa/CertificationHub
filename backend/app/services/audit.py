from __future__ import annotations

from typing import Any

from sqlmodel import Session

from backend.app.models.domain import AuditLog, Role


def write_audit_log(
    session: Session,
    *,
    entity: str,
    entity_id: str,
    action: str,
    actor_role: Role,
    actor_display: str,
    before: dict[str, Any] | None = None,
    after: dict[str, Any] | None = None,
    metadata: dict[str, Any] | None = None,
) -> AuditLog:
    audit = AuditLog(
      entity=entity,
      entity_id=entity_id,
      action=action,
      actor_role=actor_role,
      actor_display=actor_display,
      before=before,
      after=after,
      metadata_json=metadata,
    )
    session.add(audit)
    session.commit()
    session.refresh(audit)
    return audit
