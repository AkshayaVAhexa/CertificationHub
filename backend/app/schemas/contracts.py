from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, EmailStr, Field

from backend.app.models.domain import (
    AssessmentOutcome,
    DriveStatus,
    EligibilityDecision,
    RegistrationStatus,
    Role,
    VoucherStatus,
)


class HomeSummary(BaseModel):
    drive_count: int
    registrations: int
    issued_vouchers: int
    approval_queue: int


class CertificateSummary(BaseModel):
    id: str
    code: str
    name: str
    provider: str
    level: str
    category: str
    official_url: str
    summary: str


class CompletionCertificateSummary(BaseModel):
    id: str
    registration_id: str
    file_name: str
    content_type: str
    uploaded_by: str
    uploaded_at: datetime
    file_path: str


class GuidedStep(BaseModel):
    title: str
    description: str
    href: str
    cta: str
    tone: Literal["amber", "emerald", "sky", "violet"]


class AuditEvent(BaseModel):
    id: str
    entity: str
    action: str
    actor_display: str
    timestamp: datetime


class DashboardDrive(BaseModel):
    id: str
    name: str
    status: DriveStatus
    registrations_count: int
    vouchers_count: int


class DashboardStats(BaseModel):
    active_drives: int
    registrations: int
    pass_rate: int
    issued_count: int
    redeem_count: int
    recent_failures: int


class DashboardResponse(BaseModel):
    stats: DashboardStats
    drives: list[DashboardDrive]
    audit_events: list[AuditEvent]
    guided_steps: list[GuidedStep]


class DriveOption(BaseModel):
    id: str
    name: str
    status: DriveStatus
    target_count: int
    pass_threshold: int


class DriveSummary(BaseModel):
    id: str
    name: str
    sponsor: str
    owner: str
    budget: float
    start_date: datetime
    end_date: datetime
    target_count: int
    status: DriveStatus
    approval_levels: int
    pass_threshold: int
    repository_path: str | None
    registrations_count: int
    vouchers_count: int


class DriveVoucherQuotaSummary(BaseModel):
    id: str
    drive_id: str
    drive_name: str
    certificate_code: str
    certificate_name: str
    provider: str
    voucher_limit: int
    vouchers_issued: int
    vouchers_remaining: int
    vendor: str
    face_value: float


class DrivesResponse(BaseModel):
    stats: dict[str, Any]
    drives: list[DriveSummary]
    quota_summary: list[DriveVoucherQuotaSummary]


class EligibilitySnapshot(BaseModel):
    id: str
    decision: EligibilityDecision
    criteria: dict[str, bool]
    reason: str | None
    approver: str | None
    decided_at: datetime | None


class RecentDecision(BaseModel):
    id: str
    decision: EligibilityDecision
    reason: str | None
    approver: str | None
    decided_at: datetime | None
    registration_name: str
    drive_name: str


class RegistrationSummary(BaseModel):
    id: str
    drive_id: str
    emp_id: str
    name: str
    email: str
    bu: str
    location: str
    manager_email: str
    exam_track: str
    preferred_slot: str | None = None
    exam_window_start: date | None = None
    exam_window_end: date | None = None
    exam_window_label: str | None = None
    prior_attempts: int
    tenure_days: int
    training_completed: bool
    manager_approved: bool
    budget_approved: bool
    status: RegistrationStatus
    submitted_at: datetime
    drive_name: str
    eligibility: EligibilitySnapshot | None = None


class AssessmentSummary(BaseModel):
    id: str
    registration_id: str
    score: int
    assessment_date: datetime
    outcome: AssessmentOutcome
    evidence_url: str | None
    imported_by: str
    candidate_name: str
    candidate_email: str
    drive_name: str


class VoucherSummary(BaseModel):
    id: str
    drive_id: str
    vendor: str
    face_value: float
    masked_code: str
    expiry_date: datetime
    status: VoucherStatus
    assigned_registration_id: str | None
    assigned_to_email: str | None
    delivery_token: str | None
    delivered_at: datetime | None
    reminded_at: datetime | None
    redeemed_at: datetime | None
    drive_name: str
    candidate_name: str | None


class ApprovalsResponse(BaseModel):
    pending: list[RegistrationSummary]
    recent_decisions: list[RecentDecision]


class ResultsResponse(BaseModel):
    ready_candidates: list[RegistrationSummary]
    recent_results: list[AssessmentSummary]


class VouchersResponse(BaseModel):
    eligible_passes: list[RegistrationSummary]
    vouchers: list[VoucherSummary]
    counts: list[dict[str, Any]]
    quota_summary: list[DriveVoucherQuotaSummary]


class AnalyticsSeriesItem(BaseModel):
    name: str
    registrations: int | None = None
    passed: int | None = None
    vouchers: int | None = None
    total: int | None = None
    roi: int | None = None
    utilization: int | None = None


class AnalyticsResponse(BaseModel):
    funnel: list[AnalyticsSeriesItem]
    track_totals: list[AnalyticsSeriesItem]
    roi: list[AnalyticsSeriesItem]


class HomeResponse(BaseModel):
    drive_count: int
    registrations: int
    issued_vouchers: int
    approval_queue: int


class StatusRecord(BaseModel):
    id: str
    name: str
    emp_id: str
    email: str
    submitted_at: datetime
    drive_name: str
    exam_track: str
    exam_window_label: str | None = None
    certificate_submission_deadline: date
    certificate_days_remaining: int
    certificate_window_open: bool
    eligibility: EligibilitySnapshot | None
    assessment: AssessmentSummary | None
    voucher: VoucherSummary | None
    completion_certificate: CompletionCertificateSummary | None


class StatusLookupResponse(BaseModel):
    query: str
    records: list[StatusRecord]


class Citation(BaseModel):
    source: str
    chunk_id: str
    excerpt: str
    score: float


class AssistantRequest(BaseModel):
    message: str = Field(min_length=3)
    role: Role = Role.COORDINATOR
    context: dict[str, Any] = Field(default_factory=dict)


class AssistantResponse(BaseModel):
    answer: str
    citations: list[Citation]
    suggested_actions: list[str]
    model: str
    grounded: bool = True


class DraftRequest(BaseModel):
    kind: Literal["eligibility_rationale", "result_summary", "voucher_communication", "coordinator_summary"]
    registration_id: str | None = None
    voucher_id: str | None = None
    drive_id: str | None = None
    role: Role = Role.COORDINATOR


class DraftResponse(BaseModel):
    title: str
    content: str
    citations: list[Citation]
    suggested_actions: list[str]


class DriveCreateRequest(BaseModel):
    name: str
    sponsor: str
    owner: str
    budget: float
    target_count: int
    pass_threshold: int
    approval_levels: int
    description: str
    policy_url: str | None = None
    actor_role: Role = Role.ADMIN


class RegistrationCreateRequest(BaseModel):
    drive_id: str
    emp_id: str
    name: str
    email: EmailStr
    bu: str
    location: str
    manager_email: EmailStr
    exam_track: str
    preferred_slot: str | None = None
    exam_window_start: date | None = None
    exam_window_end: date | None = None
    prior_attempts: int = 0
    tenure_days: int = 0
    training_completed: bool = True
    manager_approved: bool = True
    budget_approved: bool = True


class EligibilityDecisionRequest(BaseModel):
    registration_id: str
    decision: Literal["APPROVED", "REJECTED"]
    approver_name: str
    actor_role: Role = Role.APPROVER


class ResultImportRequest(BaseModel):
    registration_id: str
    score: int
    evidence_url: str | None = None
    actor_role: Role = Role.COORDINATOR


class VoucherIssueRequest(BaseModel):
    registration_id: str
    actor_role: Role = Role.COORDINATOR
    actor_display: str = "Voucher Operations"


class VoucherReminderRequest(BaseModel):
    voucher_id: str
    actor_role: Role = Role.COORDINATOR


class VoucherRedeemRequest(BaseModel):
    token: str


class MutationResponse(BaseModel):
    ok: bool = True
    message: str
    entity_id: str | None = None


class VoucherClaimResponse(BaseModel):
    id: str
    clear_code: str
    masked_code: str
    drive_name: str
    candidate_name: str | None
    expiry_date: datetime
    status: VoucherStatus
