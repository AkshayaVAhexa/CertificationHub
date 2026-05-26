from __future__ import annotations

from typing import Any

from sqlmodel import Session

from backend.app.models.domain import NotificationChannel, NotificationLog, NotificationStatus


def create_notification(
    session: Session,
    *,
    recipient: str,
    template_key: str,
    subject: str,
    preview: str,
    registration_id: str | None = None,
    voucher_id: str | None = None,
    metadata: dict[str, Any] | None = None,
) -> NotificationLog:
    notification = NotificationLog(
        registration_id=registration_id,
        voucher_id=voucher_id,
        channel=NotificationChannel.EMAIL,
        template_key=template_key,
        recipient=recipient,
        status=NotificationStatus.SENT,
        subject=subject,
        preview=preview,
        metadata_json=metadata,
    )
    session.add(notification)
    session.commit()
    session.refresh(notification)
    return notification
