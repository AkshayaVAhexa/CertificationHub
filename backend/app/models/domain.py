from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any
from uuid import uuid4

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel


def new_id() -> str:
    return uuid4().hex


class Role(str, Enum):
    ADMIN = "ADMIN"
    COORDINATOR = "COORDINATOR"
    APPROVER = "APPROVER"
    MAVERICK = "MAVERICK"
    READ_ONLY = "READ_ONLY"


class DriveStatus(str, Enum):
    DRAFT = "DRAFT"
    OPEN = "OPEN"
    CLOSED = "CLOSED"
    ARCHIVED = "ARCHIVED"


class RegistrationStatus(str, Enum):
    SUBMITTED = "SUBMITTED"
    PENDING_APPROVAL = "PENDING_APPROVAL"
    ELIGIBLE = "ELIGIBLE"
    REJECTED = "REJECTED"
    PASSED = "PASSED"
    FAILED = "FAILED"
    VOUCHER_ISSUED = "VOUCHER_ISSUED"
    VOUCHER_REDEEMED = "VOUCHER_REDEEMED"


class EligibilityDecision(str, Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class AssessmentOutcome(str, Enum):
    PASSED = "PASSED"
    FAILED = "FAILED"
    NOT_ATTEMPTED = "NOT_ATTEMPTED"


class VoucherStatus(str, Enum):
    AVAILABLE = "AVAILABLE"
    ISSUED = "ISSUED"
    DELIVERED = "DELIVERED"
    REDEEMED = "REDEEMED"
    REVOKED = "REVOKED"
    EXPIRED = "EXPIRED"


class NotificationChannel(str, Enum):
    EMAIL = "EMAIL"
    SYSTEM = "SYSTEM"


class NotificationStatus(str, Enum):
    QUEUED = "QUEUED"
    SENT = "SENT"
    FAILED = "FAILED"
    OPENED = "OPENED"


class Drive(SQLModel, table=True):
    __tablename__ = "drives"

    id: str = Field(default_factory=new_id, primary_key=True)
    name: str
    sponsor: str
    owner: str
    budget: float
    start_date: datetime
    end_date: datetime
    target_count: int
    status: DriveStatus = Field(default=DriveStatus.DRAFT, index=True)
    policy_url: str | None = None
    description: str | None = None
    approval_levels: int = 1
    pass_threshold: int = 70
    repository_path: str | None = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class DriveCertificateQuota(SQLModel, table=True):
    __tablename__ = "drive_certificate_quotas"

    id: str = Field(default_factory=new_id, primary_key=True)
    drive_id: str = Field(foreign_key="drives.id", index=True)
    certificate_code: str = Field(index=True)
    certificate_name: str
    provider: str
    voucher_limit: int
    vendor: str
    face_value: float
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Registration(SQLModel, table=True):
    __tablename__ = "registrations"

    id: str = Field(default_factory=new_id, primary_key=True)
    drive_id: str = Field(foreign_key="drives.id", index=True)
    emp_id: str = Field(index=True)
    name: str
    email: str = Field(index=True)
    bu: str
    location: str
    manager_email: str
    exam_track: str
    preferred_slot: str
    prior_attempts: int = 0
    tenure_days: int = 0
    training_completed: bool = False
    manager_approved: bool = False
    budget_approved: bool = True
    status: RegistrationStatus = Field(default=RegistrationStatus.SUBMITTED, index=True)
    submitted_at: datetime = Field(default_factory=datetime.utcnow)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Eligibility(SQLModel, table=True):
    __tablename__ = "eligibilities"

    id: str = Field(default_factory=new_id, primary_key=True)
    registration_id: str = Field(foreign_key="registrations.id", index=True, unique=True)
    decision: EligibilityDecision
    criteria: dict[str, Any] = Field(default_factory=dict, sa_column=Column(JSON))
    reason: str | None = None
    approver: str | None = None
    decided_at: datetime | None = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class AssessmentResult(SQLModel, table=True):
    __tablename__ = "assessment_results"

    id: str = Field(default_factory=new_id, primary_key=True)
    registration_id: str = Field(foreign_key="registrations.id", index=True, unique=True)
    score: int
    assessment_date: datetime
    outcome: AssessmentOutcome = Field(index=True)
    evidence_url: str | None = None
    imported_by: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Voucher(SQLModel, table=True):
    __tablename__ = "vouchers"

    id: str = Field(default_factory=new_id, primary_key=True)
    drive_id: str = Field(foreign_key="drives.id", index=True)
    vendor: str
    face_value: float
    code_ciphertext: str
    masked_code: str
    expiry_date: datetime = Field(index=True)
    status: VoucherStatus = Field(default=VoucherStatus.AVAILABLE, index=True)
    assigned_registration_id: str | None = Field(default=None, foreign_key="registrations.id", unique=True)
    assigned_to_email: str | None = None
    delivery_token: str | None = Field(default=None, unique=True)
    delivered_at: datetime | None = None
    reminded_at: datetime | None = None
    redeemed_at: datetime | None = None
    revoked_at: datetime | None = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class CompletionCertificate(SQLModel, table=True):
    __tablename__ = "completion_certificates"

    id: str = Field(default_factory=new_id, primary_key=True)
    registration_id: str = Field(foreign_key="registrations.id", index=True, unique=True)
    file_name: str
    stored_path: str
    content_type: str
    uploaded_by: str = "Candidate Self-Service"
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class AuditLog(SQLModel, table=True):
    __tablename__ = "audit_logs"

    id: str = Field(default_factory=new_id, primary_key=True)
    entity: str = Field(index=True)
    entity_id: str = Field(index=True)
    action: str
    actor_role: Role
    actor_display: str
    timestamp: datetime = Field(default_factory=datetime.utcnow, index=True)
    before: dict[str, Any] | None = Field(default=None, sa_column=Column(JSON, nullable=True))
    after: dict[str, Any] | None = Field(default=None, sa_column=Column(JSON, nullable=True))
    metadata_json: dict[str, Any] | None = Field(
        default=None,
        sa_column=Column("metadata", JSON, nullable=True),
    )


class NotificationLog(SQLModel, table=True):
    __tablename__ = "notification_logs"

    id: str = Field(default_factory=new_id, primary_key=True)
    registration_id: str | None = Field(default=None, foreign_key="registrations.id", index=True)
    voucher_id: str | None = Field(default=None, foreign_key="vouchers.id", index=True)
    channel: NotificationChannel = NotificationChannel.EMAIL
    template_key: str = Field(index=True)
    recipient: str = Field(index=True)
    status: NotificationStatus = NotificationStatus.SENT
    subject: str
    preview: str
    sent_at: datetime = Field(default_factory=datetime.utcnow)
    opened_at: datetime | None = None
    metadata_json: dict[str, Any] | None = Field(
        default=None,
        sa_column=Column("metadata", JSON, nullable=True),
    )
