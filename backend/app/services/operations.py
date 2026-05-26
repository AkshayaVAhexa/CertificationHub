from __future__ import annotations

from collections import Counter
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any
from uuid import uuid4

from sqlalchemy import func
from sqlmodel import Session, select

from backend.app.core.config import get_settings
from backend.app.models.domain import (
    AssessmentOutcome,
    AssessmentResult,
    AuditLog,
    CompletionCertificate,
    Drive,
    DriveCertificateQuota,
    DriveStatus,
    Eligibility,
    EligibilityDecision,
    NotificationLog,
    Registration,
    RegistrationStatus,
    Role,
    Voucher,
    VoucherStatus,
)
from backend.app.schemas.contracts import (
    AnalyticsResponse,
    AnalyticsSeriesItem,
    ApprovalsResponse,
    AssessmentSummary,
    CompletionCertificateSummary,
    DashboardDrive,
    DashboardResponse,
    DashboardStats,
    DriveCreateRequest,
    DriveOption,
    DriveSummary,
    DriveVoucherQuotaSummary,
    DrivesResponse,
    EligibilityDecisionRequest,
    EligibilitySnapshot,
    GuidedStep,
    HomeResponse,
    MutationResponse,
    RecentDecision,
    RegistrationCreateRequest,
    RegistrationSummary,
    ResultImportRequest,
    ResultsResponse,
    StatusLookupResponse,
    StatusRecord,
    VoucherClaimResponse,
    VoucherIssueRequest,
    VoucherReminderRequest,
    VoucherSummary,
    VouchersResponse,
)
from backend.app.services.audit import write_audit_log
from backend.app.services.certificates import (
    default_certificate_face_value,
    default_certificate_vendor,
    default_certificate_voucher_limit,
    get_certificate_catalog,
)
from backend.app.services.notifications import create_notification
from backend.app.services.security import mask_voucher_code, seal_voucher_code, unseal_voucher_code


DRIVE_FOLDERS = ["01_Registrations", "02_Attendance", "03_Assessments", "04_Vouchers", "99_Audit"]
MAP_CADENCE_DAYS = 180
CERTIFICATE_UPDATE_WINDOW_DAYS = 90
CERTIFICATE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024
ALLOWED_CERTIFICATE_CONTENT_TYPES = {"application/pdf", "image/png", "image/jpeg"}
settings = get_settings()


def _slugify(value: str) -> str:
    return "-".join("".join(ch.lower() if ch.isalnum() else " " for ch in value).split())


def _now() -> datetime:
    return datetime.utcnow()


def _start_of_day_plus(days: int) -> datetime:
    baseline = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    return baseline + timedelta(days=days)


def _safe_file_stem(value: str) -> str:
    cleaned = "".join(ch.lower() if ch.isalnum() else "-" for ch in value)
    normalized = "-".join(part for part in cleaned.split("-") if part)
    return normalized or "certificate"


def _format_exam_window(start: date, end: date) -> str:
    return f"{start.isoformat()} to {end.isoformat()}"


def _parse_exam_window(value: str | None) -> tuple[date | None, date | None]:
    if not value or " to " not in value:
        return None, None
    start_raw, end_raw = value.split(" to ", 1)
    try:
        return date.fromisoformat(start_raw.strip()), date.fromisoformat(end_raw.strip())
    except ValueError:
        return None, None


def _resolve_exam_window(payload: RegistrationCreateRequest) -> tuple[date, date, str]:
    start = payload.exam_window_start or _now().date()
    end = payload.exam_window_end or (start + timedelta(days=9))
    if (end - start).days != 9:
        raise ValueError("Exam window must be exactly 10 days including the start and end dates.")
    return start, end, _format_exam_window(start, end)


def _certificate_submission_deadline(submitted_at: datetime) -> date:
    return submitted_at.date() + timedelta(days=CERTIFICATE_UPDATE_WINDOW_DAYS)


def _certificate_days_remaining(submitted_at: datetime) -> int:
    deadline = _certificate_submission_deadline(submitted_at)
    return (deadline - _now().date()).days


def _completion_certificate_summary(upload: CompletionCertificate) -> CompletionCertificateSummary:
    return CompletionCertificateSummary(
        id=upload.id,
        registration_id=upload.registration_id,
        file_name=upload.file_name,
        content_type=upload.content_type,
        uploaded_by=upload.uploaded_by,
        uploaded_at=upload.uploaded_at,
        file_path=f"/api/registrations/completion-certificates/{upload.id}/file",
    )


def _extract_certificate_code(exam_track: str) -> str:
    primary = exam_track.split(" - ", 1)[0].strip()
    return primary.upper()


def _issued_quota_counts(session: Session) -> Counter[tuple[str, str]]:
    registration_map = _load_registration_map(session)
    counts: Counter[tuple[str, str]] = Counter()
    for voucher in session.exec(select(Voucher)).all():
        if not voucher.assigned_registration_id:
            continue
        registration = registration_map.get(voucher.assigned_registration_id)
        if not registration:
            continue
        counts[(voucher.drive_id, _extract_certificate_code(registration.exam_track))] += 1
    return counts


def _ensure_drive_certificate_quotas(session: Session, drive: Drive) -> None:
    existing = {
        item.certificate_code: item
        for item in session.exec(select(DriveCertificateQuota).where(DriveCertificateQuota.drive_id == drive.id)).all()
    }
    created = False
    for item in get_certificate_catalog():
        code = item["code"].upper()
        if code in existing:
            continue
        session.add(
            DriveCertificateQuota(
                drive_id=drive.id,
                certificate_code=code,
                certificate_name=item["name"],
                provider=item["provider"],
                voucher_limit=default_certificate_voucher_limit(item),
                vendor=default_certificate_vendor(item),
                face_value=default_certificate_face_value(item),
            )
        )
        created = True
    if created:
        session.commit()


def _build_quota_summary(session: Session, drives: list[Drive]) -> list[DriveVoucherQuotaSummary]:
    quotas = session.exec(select(DriveCertificateQuota)).all()
    issued_counts = _issued_quota_counts(session)
    drive_map = {drive.id: drive for drive in drives}
    summaries = [
        DriveVoucherQuotaSummary(
            id=quota.id,
            drive_id=quota.drive_id,
            drive_name=drive_map[quota.drive_id].name if quota.drive_id in drive_map else "Unknown drive",
            certificate_code=quota.certificate_code,
            certificate_name=quota.certificate_name,
            provider=quota.provider,
            voucher_limit=quota.voucher_limit,
            vouchers_issued=issued_counts.get((quota.drive_id, quota.certificate_code), 0),
            vouchers_remaining=max(quota.voucher_limit - issued_counts.get((quota.drive_id, quota.certificate_code), 0), 0),
            vendor=quota.vendor,
            face_value=quota.face_value,
        )
        for quota in quotas
        if quota.drive_id in drive_map
    ]
    return sorted(summaries, key=lambda item: (item.drive_name, item.provider, item.certificate_code))


def _cleanup_legacy_unassigned_vouchers(session: Session) -> None:
    legacy_vouchers = session.exec(
        select(Voucher).where(Voucher.assigned_registration_id.is_(None), Voucher.status == VoucherStatus.AVAILABLE)
    ).all()
    if not legacy_vouchers:
        return
    for voucher in legacy_vouchers:
        session.delete(voucher)
    session.commit()


def _registration_criteria(registration: Registration) -> dict[str, bool]:
    return {
        "tenureMet": registration.tenure_days >= 90,
        "trainingCompleted": registration.training_completed,
        "managerApproved": registration.manager_approved,
        "attemptLimitMet": registration.prior_attempts < 2,
        "budgetApproved": registration.budget_approved,
    }


def _registration_summary(
    registration: Registration,
    drive_name: str,
    eligibility: Eligibility | None,
) -> RegistrationSummary:
    exam_window_start, exam_window_end = _parse_exam_window(registration.preferred_slot)
    return RegistrationSummary(
        id=registration.id,
        drive_id=registration.drive_id,
        emp_id=registration.emp_id,
        name=registration.name,
        email=registration.email,
        bu=registration.bu,
        location=registration.location,
        manager_email=registration.manager_email,
        exam_track=registration.exam_track,
        preferred_slot=registration.preferred_slot,
        exam_window_start=exam_window_start,
        exam_window_end=exam_window_end,
        exam_window_label=registration.preferred_slot,
        prior_attempts=registration.prior_attempts,
        tenure_days=registration.tenure_days,
        training_completed=registration.training_completed,
        manager_approved=registration.manager_approved,
        budget_approved=registration.budget_approved,
        status=registration.status,
        submitted_at=registration.submitted_at,
        drive_name=drive_name,
        eligibility=EligibilitySnapshot(
            id=eligibility.id,
            decision=eligibility.decision,
            criteria={key: bool(value) for key, value in eligibility.criteria.items()},
            reason=eligibility.reason,
            approver=eligibility.approver,
            decided_at=eligibility.decided_at,
        )
        if eligibility
        else None,
    )


def _assessment_summary(result: AssessmentResult, registration: Registration, drive_name: str) -> AssessmentSummary:
    return AssessmentSummary(
        id=result.id,
        registration_id=registration.id,
        score=result.score,
        assessment_date=result.assessment_date,
        outcome=result.outcome,
        evidence_url=result.evidence_url,
        imported_by=result.imported_by,
        candidate_name=registration.name,
        candidate_email=registration.email,
        drive_name=drive_name,
    )


def _voucher_summary(voucher: Voucher, drive_name: str, candidate_name: str | None) -> VoucherSummary:
    return VoucherSummary(
        id=voucher.id,
        drive_id=voucher.drive_id,
        vendor=voucher.vendor,
        face_value=voucher.face_value,
        masked_code=voucher.masked_code,
        expiry_date=voucher.expiry_date,
        status=voucher.status,
        assigned_registration_id=voucher.assigned_registration_id,
        assigned_to_email=voucher.assigned_to_email,
        delivery_token=voucher.delivery_token,
        delivered_at=voucher.delivered_at,
        reminded_at=voucher.reminded_at,
        redeemed_at=voucher.redeemed_at,
        drive_name=drive_name,
        candidate_name=candidate_name,
    )


def _load_drive_map(session: Session) -> dict[str, Drive]:
    return {item.id: item for item in session.exec(select(Drive)).all()}


def _load_registration_map(session: Session) -> dict[str, Registration]:
    return {item.id: item for item in session.exec(select(Registration)).all()}


def get_home_summary(session: Session) -> HomeResponse:
    drive_count = session.exec(select(func.count()).select_from(Drive)).one()
    registrations = session.exec(select(func.count()).select_from(Registration)).one()
    issued_vouchers = session.exec(
        select(func.count()).select_from(Voucher).where(Voucher.status.in_([VoucherStatus.ISSUED, VoucherStatus.DELIVERED, VoucherStatus.REDEEMED]))
    ).one()
    approval_queue = session.exec(
        select(func.count()).select_from(Eligibility).where(Eligibility.decision == EligibilityDecision.PENDING)
    ).one()
    return HomeResponse(
        drive_count=int(drive_count or 0),
        registrations=int(registrations or 0),
        issued_vouchers=int(issued_vouchers or 0),
        approval_queue=int(approval_queue or 0),
    )


def get_drive_options(session: Session) -> list[DriveOption]:
    drives = session.exec(select(Drive).where(Drive.status.in_([DriveStatus.OPEN, DriveStatus.DRAFT])).order_by(Drive.start_date)).all()
    return [
        DriveOption(
            id=drive.id,
            name=drive.name,
            status=drive.status,
            target_count=drive.target_count,
            pass_threshold=drive.pass_threshold,
        )
        for drive in drives
    ]


def get_dashboard_data(session: Session) -> DashboardResponse:
    drives = session.exec(select(Drive).order_by(Drive.start_date)).all()
    registrations = session.exec(select(Registration)).all()
    results = session.exec(select(AssessmentResult)).all()
    eligibilities = session.exec(select(Eligibility)).all()
    vouchers = session.exec(select(Voucher)).all()
    notifications = session.exec(select(NotificationLog)).all()
    audits = session.exec(select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(8)).all()

    reg_counts = Counter(item.drive_id for item in registrations)
    voucher_counts = Counter(item.drive_id for item in vouchers)
    pass_count = len([item for item in results if item.outcome == AssessmentOutcome.PASSED])
    active_drives = len([item for item in drives if item.status == DriveStatus.OPEN])
    approval_queue = len([item for item in eligibilities if item.decision == EligibilityDecision.PENDING])
    eligible_count = len([item for item in registrations if item.status == RegistrationStatus.ELIGIBLE])
    issued_count = len([item for item in vouchers if item.status in {VoucherStatus.ISSUED, VoucherStatus.DELIVERED}])
    redeem_count = len([item for item in vouchers if item.status == VoucherStatus.REDEEMED])
    recent_failures = len([item for item in notifications if item.status.value == "FAILED"])

    guided_steps = [
        GuidedStep(
            title="Review pending approvals",
            description=f"{approval_queue} registrations are waiting for a decision.",
            href="/approvals",
            cta="Resolve queue" if approval_queue > 0 else "Queue healthy",
            tone="amber" if approval_queue > 0 else "emerald",
        ),
        GuidedStep(
            title="Import assessment results",
            description=f"{eligible_count} approved candidates are ready for score capture.",
            href="/results",
            cta="Capture outcomes",
            tone="sky",
        ),
        GuidedStep(
            title="Issue vouchers securely",
            description=f"{issued_count + redeem_count} vouchers have been processed across active drives.",
            href="/vouchers",
            cta="Manage vouchers",
            tone="violet",
        ),
    ]

    return DashboardResponse(
        stats=DashboardStats(
            active_drives=active_drives,
            registrations=len(registrations),
            pass_rate=0 if not registrations else round((pass_count / len(registrations)) * 100),
            issued_count=issued_count,
            redeem_count=redeem_count,
            recent_failures=recent_failures,
        ),
        drives=[
            DashboardDrive(
                id=drive.id,
                name=drive.name,
                status=drive.status,
                registrations_count=reg_counts.get(drive.id, 0),
                vouchers_count=voucher_counts.get(drive.id, 0),
            )
            for drive in drives
        ],
        audit_events=[
            {
                "id": event.id,
                "entity": event.entity,
                "action": event.action,
                "actor_display": event.actor_display,
                "timestamp": event.timestamp,
            }
            for event in audits
        ],
        guided_steps=guided_steps,
    )


def get_drives_data(session: Session) -> DrivesResponse:
    drives = session.exec(select(Drive).order_by(Drive.start_date)).all()
    registrations = session.exec(select(Registration)).all()
    vouchers = session.exec(select(Voucher)).all()
    reg_counts = Counter(item.drive_id for item in registrations)
    voucher_counts = Counter(item.drive_id for item in vouchers)
    quota_summary = _build_quota_summary(session, drives)

    return DrivesResponse(
        stats={
            "drive_count": len(drives),
            "registration_count": len(registrations),
            "budget_total": sum(item.budget for item in drives),
        },
        drives=[
            DriveSummary(
                id=drive.id,
                name=drive.name,
                sponsor=drive.sponsor,
                owner=drive.owner,
                budget=drive.budget,
                start_date=drive.start_date,
                end_date=drive.end_date,
                target_count=drive.target_count,
                status=drive.status,
                approval_levels=drive.approval_levels,
                pass_threshold=drive.pass_threshold,
                repository_path=drive.repository_path,
                registrations_count=reg_counts.get(drive.id, 0),
                vouchers_count=voucher_counts.get(drive.id, 0),
            )
            for drive in drives
        ],
        quota_summary=quota_summary,
    )


def get_approvals_data(session: Session) -> ApprovalsResponse:
    drive_map = _load_drive_map(session)
    eligibilities = session.exec(select(Eligibility)).all()
    pending_eligibility_map = {
        item.registration_id: item for item in eligibilities if item.decision == EligibilityDecision.PENDING
    }
    registrations = session.exec(
        select(Registration)
        .where(Registration.id.in_(list(pending_eligibility_map.keys())) if pending_eligibility_map else False)
        .order_by(Registration.submitted_at)
    ).all()

    completed = [
        item for item in eligibilities if item.decision in {EligibilityDecision.APPROVED, EligibilityDecision.REJECTED}
    ]
    completed = sorted(completed, key=lambda item: item.decided_at or datetime.min, reverse=True)[:6]
    reg_map = _load_registration_map(session)

    return ApprovalsResponse(
        pending=[
            _registration_summary(item, drive_map[item.drive_id].name, pending_eligibility_map.get(item.id))
            for item in registrations
        ],
        recent_decisions=[
            RecentDecision(
                id=item.id,
                decision=item.decision,
                reason=item.reason,
                approver=item.approver,
                decided_at=item.decided_at,
                registration_name=reg_map[item.registration_id].name,
                drive_name=drive_map[reg_map[item.registration_id].drive_id].name,
            )
            for item in completed
        ],
    )


def get_results_data(session: Session) -> ResultsResponse:
    drive_map = _load_drive_map(session)
    eligible = session.exec(
        select(Registration).where(Registration.status == RegistrationStatus.ELIGIBLE).order_by(Registration.submitted_at)
    ).all()
    eligibility_map = {
        item.registration_id: item
        for item in session.exec(select(Eligibility).where(Eligibility.registration_id.in_([item.id for item in eligible]) if eligible else False)).all()
    }
    results = session.exec(select(AssessmentResult).order_by(AssessmentResult.assessment_date.desc()).limit(10)).all()
    reg_map = _load_registration_map(session)
    return ResultsResponse(
        ready_candidates=[
            _registration_summary(item, drive_map[item.drive_id].name, eligibility_map.get(item.id)) for item in eligible
        ],
        recent_results=[
            _assessment_summary(item, reg_map[item.registration_id], drive_map[reg_map[item.registration_id].drive_id].name)
            for item in results
        ],
    )


def get_vouchers_data(session: Session) -> VouchersResponse:
    drive_map = _load_drive_map(session)
    elig_map = {item.registration_id: item for item in session.exec(select(Eligibility)).all()}
    result_map = {item.registration_id: item for item in session.exec(select(AssessmentResult)).all()}
    vouchers = session.exec(select(Voucher).order_by(Voucher.status, Voucher.expiry_date).limit(24)).all()
    reg_map = _load_registration_map(session)
    voucher_reg_ids = {item.assigned_registration_id for item in vouchers if item.assigned_registration_id}
    all_voucher_assigned = {item.assigned_registration_id for item in session.exec(select(Voucher)).all() if item.assigned_registration_id}

    eligible_passes = [
        item
        for item in reg_map.values()
        if elig_map.get(item.id) and elig_map[item.id].decision == EligibilityDecision.APPROVED
        and result_map.get(item.id)
        and result_map[item.id].outcome == AssessmentOutcome.PASSED
        and item.id not in all_voucher_assigned
    ]
    eligible_passes = sorted(eligible_passes, key=lambda item: item.submitted_at)

    counts = Counter(item.status.value for item in session.exec(select(Voucher)).all())
    quota_summary = _build_quota_summary(session, list(drive_map.values()))

    return VouchersResponse(
        eligible_passes=[
            _registration_summary(item, drive_map[item.drive_id].name, elig_map.get(item.id)) for item in eligible_passes
        ],
        vouchers=[
            _voucher_summary(
                voucher,
                drive_map[voucher.drive_id].name,
                reg_map[voucher.assigned_registration_id].name if voucher.assigned_registration_id in reg_map else None,
            )
            for voucher in vouchers
        ],
        counts=[{"status": key, "_count": value} for key, value in counts.items()],
        quota_summary=quota_summary,
    )


def get_analytics_data(session: Session) -> AnalyticsResponse:
    drives = session.exec(select(Drive).order_by(Drive.start_date)).all()
    registrations = session.exec(select(Registration)).all()
    results = session.exec(select(AssessmentResult)).all()
    vouchers = session.exec(select(Voucher)).all()

    result_map = {item.registration_id: item for item in results}
    voucher_reg_ids = {item.assigned_registration_id for item in vouchers if item.assigned_registration_id}

    funnel: list[AnalyticsSeriesItem] = []
    for drive in drives:
        drive_regs = [item for item in registrations if item.drive_id == drive.id]
        passed = len([item for item in drive_regs if result_map.get(item.id) and result_map[item.id].outcome == AssessmentOutcome.PASSED])
        issued = len([item for item in drive_regs if item.id in voucher_reg_ids])
        funnel.append(
            AnalyticsSeriesItem(
                name=drive.name,
                registrations=len(drive_regs),
                passed=passed,
                vouchers=issued,
            )
        )

    track_counter = Counter(item.exam_track for item in registrations)
    roi = [
        AnalyticsSeriesItem(
            name=item.name,
            roi=0 if not drive.budget else round(((item.passed or 0) * 100000) / drive.budget),
            utilization=0 if not item.registrations else round(((item.vouchers or 0) / item.registrations) * 100),
        )
        for item, drive in zip(funnel, drives, strict=False)
    ]

    return AnalyticsResponse(
        funnel=funnel,
        track_totals=[AnalyticsSeriesItem(name=name, total=count) for name, count in track_counter.items()],
        roi=roi,
    )


def get_status_lookup(session: Session, query: str) -> StatusLookupResponse:
    query = query.strip()
    if not query:
        return StatusLookupResponse(query=query, records=[])

    drive_map = _load_drive_map(session)
    regs = session.exec(
        select(Registration)
        .where((Registration.email.contains(query)) | (Registration.emp_id.contains(query)))
        .order_by(Registration.submitted_at.desc())
        .limit(10)
    ).all()
    elig_map = {item.registration_id: item for item in session.exec(select(Eligibility)).all()}
    result_map = {item.registration_id: item for item in session.exec(select(AssessmentResult)).all()}
    voucher_map = {item.assigned_registration_id: item for item in session.exec(select(Voucher)).all() if item.assigned_registration_id}
    certificate_map = {
        item.registration_id: item for item in session.exec(select(CompletionCertificate)).all()
    }

    return StatusLookupResponse(
        query=query,
        records=[
            StatusRecord(
                id=item.id,
                name=item.name,
                emp_id=item.emp_id,
                email=item.email,
                submitted_at=item.submitted_at,
                drive_name=drive_map[item.drive_id].name,
                exam_track=item.exam_track,
                exam_window_label=item.preferred_slot,
                certificate_submission_deadline=_certificate_submission_deadline(item.submitted_at),
                certificate_days_remaining=_certificate_days_remaining(item.submitted_at),
                certificate_window_open=_certificate_days_remaining(item.submitted_at) >= 0,
                eligibility=EligibilitySnapshot(
                    id=elig_map[item.id].id,
                    decision=elig_map[item.id].decision,
                    criteria={key: bool(value) for key, value in elig_map[item.id].criteria.items()},
                    reason=elig_map[item.id].reason,
                    approver=elig_map[item.id].approver,
                    decided_at=elig_map[item.id].decided_at,
                )
                if item.id in elig_map
                else None,
                assessment=_assessment_summary(result_map[item.id], item, drive_map[item.drive_id].name)
                if item.id in result_map
                else None,
                voucher=_voucher_summary(voucher_map[item.id], drive_map[item.drive_id].name, item.name)
                if item.id in voucher_map
                else None,
                completion_certificate=_completion_certificate_summary(certificate_map[item.id])
                if item.id in certificate_map
                else None,
            )
            for item in regs
        ],
    )


def upload_completion_certificate(
    session: Session,
    registration_id: str,
    file_name: str,
    content_type: str,
    file_bytes: bytes,
    uploaded_by: str,
) -> MutationResponse:
    registration = session.get(Registration, registration_id)
    if not registration:
        raise ValueError("Registration not found.")
    deadline = _certificate_submission_deadline(registration.submitted_at)
    if _now().date() > deadline:
        raise ValueError(
            f"Completion certificates must be uploaded or updated within {CERTIFICATE_UPDATE_WINDOW_DAYS} days of submission. "
            f"This record expired on {deadline.isoformat()}."
        )
    if registration.status not in {
        RegistrationStatus.PASSED,
        RegistrationStatus.VOUCHER_ISSUED,
        RegistrationStatus.VOUCHER_REDEEMED,
    }:
        raise ValueError("Completion certificates can only be uploaded after the candidate has passed.")
    if not file_bytes:
        raise ValueError("Certificate file is empty.")
    if len(file_bytes) > CERTIFICATE_UPLOAD_MAX_BYTES:
        raise ValueError("Certificate file exceeds the 5 MB upload limit.")
    if content_type not in ALLOWED_CERTIFICATE_CONTENT_TYPES:
        raise ValueError("Only PDF, PNG, and JPEG completion certificates are supported.")

    upload_dir = settings.completion_certificate_dir
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = Path(file_name or "completion-certificate.pdf").name
    suffix = Path(safe_name).suffix.lower() or ".pdf"
    stored_name = f"{registration.id}-{_safe_file_stem(registration.emp_id)}{suffix}"
    stored_path = upload_dir / stored_name
    existing = session.exec(
        select(CompletionCertificate).where(CompletionCertificate.registration_id == registration_id)
    ).first()

    if existing:
        previous_path = Path(existing.stored_path)
        if previous_path.exists() and previous_path != stored_path:
            previous_path.unlink(missing_ok=True)
        upload = existing
        action = "COMPLETION_CERTIFICATE_REPLACED"
    else:
        upload = CompletionCertificate(
            registration_id=registration_id,
            file_name=safe_name,
            stored_path=str(stored_path),
            content_type=content_type,
            uploaded_by=uploaded_by,
            uploaded_at=_now(),
        )
        action = "COMPLETION_CERTIFICATE_UPLOADED"

    stored_path.write_bytes(file_bytes)
    upload.file_name = safe_name
    upload.stored_path = str(stored_path)
    upload.content_type = content_type
    upload.uploaded_by = uploaded_by
    upload.uploaded_at = _now()
    upload.updated_at = _now()
    session.add(upload)
    session.commit()
    session.refresh(upload)

    write_audit_log(
        session,
        entity="CompletionCertificate",
        entity_id=upload.id,
        action=action,
        actor_role=Role.COORDINATOR,
        actor_display=uploaded_by,
        after={"registrationId": registration_id, "fileName": upload.file_name, "contentType": upload.content_type},
    )
    return MutationResponse(message="Completion certificate uploaded.", entity_id=upload.id)


def get_completion_certificate(session: Session, upload_id: str) -> CompletionCertificate | None:
    return session.get(CompletionCertificate, upload_id)


def create_drive(session: Session, payload: DriveCreateRequest) -> MutationResponse:
    slug = _slugify(payload.name)
    repo_base = Path("storage") / "drives" / slug
    repo_base.mkdir(parents=True, exist_ok=True)
    for folder in DRIVE_FOLDERS:
        (repo_base / folder).mkdir(exist_ok=True)

    drive = Drive(
        name=payload.name,
        sponsor=payload.sponsor,
        owner=payload.owner,
        budget=payload.budget,
        start_date=_now(),
        end_date=_now() + timedelta(days=MAP_CADENCE_DAYS),
        target_count=payload.target_count,
        status=DriveStatus.OPEN,
        policy_url=payload.policy_url,
        description=payload.description,
        approval_levels=payload.approval_levels,
        pass_threshold=payload.pass_threshold,
        repository_path=str(repo_base),
    )
    session.add(drive)
    session.commit()
    session.refresh(drive)
    _ensure_drive_certificate_quotas(session, drive)

    write_audit_log(
        session,
        entity="Drive",
        entity_id=drive.id,
        action="DRIVE_CREATED",
        actor_role=payload.actor_role,
        actor_display="Operations Console",
        after={"drive_id": drive.id, "repository_path": drive.repository_path, "subfolders": DRIVE_FOLDERS},
    )
    return MutationResponse(message="Drive created.", entity_id=drive.id)


def evaluate_registration_eligibility(session: Session, registration_id: str, actor_role: Role) -> Eligibility:
    registration = session.get(Registration, registration_id)
    if not registration:
        raise ValueError("Registration not found.")

    drive = session.get(Drive, registration.drive_id)
    criteria = _registration_criteria(registration)
    blocked = [key for key, value in criteria.items() if not value]
    decision = (
        EligibilityDecision.REJECTED
        if blocked
        else EligibilityDecision.PENDING if drive and drive.approval_levels > 0 else EligibilityDecision.APPROVED
    )
    status = (
        RegistrationStatus.REJECTED
        if decision == EligibilityDecision.REJECTED
        else RegistrationStatus.PENDING_APPROVAL if decision == EligibilityDecision.PENDING else RegistrationStatus.ELIGIBLE
    )

    eligibility = session.exec(select(Eligibility).where(Eligibility.registration_id == registration_id)).first()
    if not eligibility:
        eligibility = Eligibility(registration_id=registration_id, decision=decision, criteria=criteria)
    eligibility.decision = decision
    eligibility.criteria = criteria
    eligibility.reason = (
        f"Blocked by rules: {', '.join(blocked)}"
        if blocked
        else "Pending manual approval."
        if decision == EligibilityDecision.PENDING
        else "Auto-approved."
    )
    eligibility.approver = "Rules Engine" if blocked else None
    eligibility.decided_at = _now() if decision != EligibilityDecision.PENDING else None
    eligibility.updated_at = _now()
    session.add(eligibility)

    registration.status = status
    registration.updated_at = _now()
    session.add(registration)
    session.commit()
    session.refresh(eligibility)

    write_audit_log(
        session,
        entity="Eligibility",
        entity_id=eligibility.id,
        action="ELIGIBILITY_EVALUATED",
        actor_role=actor_role,
        actor_display="Rules Engine",
        after={"decision": decision.value, "status": status.value, "criteria": criteria},
    )

    if decision == EligibilityDecision.REJECTED and drive:
        create_notification(
            session,
            registration_id=registration.id,
            recipient=registration.email,
            template_key="eligibility_rejected",
            subject=f"{drive.name}: eligibility update",
            preview="Your registration is currently not eligible. Review the rule details in the portal.",
            metadata={"blockedReasons": blocked},
        )

    return eligibility


def create_registration(session: Session, payload: RegistrationCreateRequest) -> MutationResponse:
    exam_window_start, exam_window_end, exam_window_label = _resolve_exam_window(payload)
    registration = Registration(
        drive_id=payload.drive_id,
        emp_id=payload.emp_id,
        name=payload.name,
        email=str(payload.email),
        bu=payload.bu,
        location=payload.location,
        manager_email=str(payload.manager_email),
        exam_track=payload.exam_track,
        preferred_slot=exam_window_label,
        prior_attempts=payload.prior_attempts,
        tenure_days=payload.tenure_days,
        training_completed=payload.training_completed,
        manager_approved=payload.manager_approved,
        budget_approved=payload.budget_approved,
    )
    session.add(registration)
    session.commit()
    session.refresh(registration)

    drive = session.get(Drive, payload.drive_id)
    create_notification(
        session,
        registration_id=registration.id,
        recipient=registration.email,
        template_key="registration_ack",
        subject=f"Registration received for {drive.name if drive else 'Maverick drive'}",
        preview="We have recorded your registration and started the eligibility evaluation.",
    )
    write_audit_log(
        session,
        entity="Registration",
        entity_id=registration.id,
        action="REGISTRATION_CREATED",
        actor_role=Role.COORDINATOR,
        actor_display=registration.name,
        after={
            "drive_id": registration.drive_id,
            "email": registration.email,
            "exam_track": registration.exam_track,
            "exam_window_start": exam_window_start.isoformat(),
            "exam_window_end": exam_window_end.isoformat(),
        },
    )
    evaluate_registration_eligibility(session, registration.id, Role.COORDINATOR)
    return MutationResponse(message="Registration created.", entity_id=registration.id)


def resolve_eligibility(session: Session, payload: EligibilityDecisionRequest) -> MutationResponse:
    registration = session.get(Registration, payload.registration_id)
    eligibility = session.exec(select(Eligibility).where(Eligibility.registration_id == payload.registration_id)).first()
    if not registration or not eligibility:
        raise ValueError("Eligibility record not found.")
    drive = session.get(Drive, registration.drive_id)

    previous = eligibility.decision
    eligibility.decision = EligibilityDecision(payload.decision)
    eligibility.approver = payload.approver_name
    eligibility.reason = "Approved by reviewer." if payload.decision == "APPROVED" else "Rejected by reviewer."
    eligibility.decided_at = _now()
    eligibility.updated_at = _now()
    session.add(eligibility)

    registration.status = (
        RegistrationStatus.ELIGIBLE if payload.decision == "APPROVED" else RegistrationStatus.REJECTED
    )
    registration.updated_at = _now()
    session.add(registration)
    session.commit()

    write_audit_log(
        session,
        entity="Eligibility",
        entity_id=eligibility.id,
        action="ELIGIBILITY_APPROVED" if payload.decision == "APPROVED" else "ELIGIBILITY_REJECTED",
        actor_role=payload.actor_role,
        actor_display=payload.approver_name,
        before={"priorDecision": previous.value},
        after={"nextDecision": payload.decision, "status": registration.status.value},
    )
    if drive:
        create_notification(
            session,
            registration_id=registration.id,
            recipient=registration.email,
            template_key="eligibility_approved" if payload.decision == "APPROVED" else "eligibility_rejected",
            subject=f"{drive.name}: approval decision",
            preview="You are cleared for scheduling and assessment."
            if payload.decision == "APPROVED"
            else "Your registration was not approved for this drive.",
        )
    return MutationResponse(message="Eligibility decision recorded.", entity_id=eligibility.id)


def import_result(session: Session, payload: ResultImportRequest) -> MutationResponse:
    registration = session.get(Registration, payload.registration_id)
    if not registration:
        raise ValueError("Registration not found.")
    drive = session.get(Drive, registration.drive_id)
    passed = payload.score >= (drive.pass_threshold if drive else 70)
    outcome = AssessmentOutcome.PASSED if passed else AssessmentOutcome.FAILED
    result = session.exec(select(AssessmentResult).where(AssessmentResult.registration_id == payload.registration_id)).first()
    if not result:
        result = AssessmentResult(
            registration_id=payload.registration_id,
            score=payload.score,
            assessment_date=_now(),
            outcome=outcome,
            evidence_url=payload.evidence_url,
            imported_by="Operations Console",
        )
    else:
        result.score = payload.score
        result.assessment_date = _now()
        result.outcome = outcome
        result.evidence_url = payload.evidence_url
        result.imported_by = "Operations Console"
        result.updated_at = _now()
    session.add(result)

    registration.status = RegistrationStatus.PASSED if passed else RegistrationStatus.FAILED
    registration.updated_at = _now()
    session.add(registration)
    session.commit()
    session.refresh(result)

    write_audit_log(
        session,
        entity="AssessmentResult",
        entity_id=result.id,
        action="RESULT_CAPTURED",
        actor_role=payload.actor_role,
        actor_display="Operations Console",
        after={"score": payload.score, "outcome": outcome.value, "registration_id": registration.id},
    )
    if drive:
        create_notification(
            session,
            registration_id=registration.id,
            recipient=registration.email,
            template_key="result_passed" if passed else "result_failed",
            subject=f"{drive.name}: assessment result available",
            preview="Congratulations, you passed. Your voucher can now be allocated."
            if passed
            else "The result has been captured. Please check retake guidance in the portal.",
        )
    return MutationResponse(message="Assessment result captured.", entity_id=result.id)


def issue_voucher(session: Session, payload: VoucherIssueRequest) -> MutationResponse:
    registration = session.get(Registration, payload.registration_id)
    if not registration:
        raise ValueError("Registration not found.")
    eligibility = session.exec(select(Eligibility).where(Eligibility.registration_id == registration.id)).first()
    result = session.exec(select(AssessmentResult).where(AssessmentResult.registration_id == registration.id)).first()
    existing = session.exec(select(Voucher).where(Voucher.assigned_registration_id == registration.id)).first()
    drive = session.get(Drive, registration.drive_id)
    if existing:
        raise ValueError("A voucher has already been issued for this candidate.")
    if not eligibility or eligibility.decision != EligibilityDecision.APPROVED or not result or result.outcome != AssessmentOutcome.PASSED:
        raise ValueError("Only approved candidates with passing results can receive vouchers.")
    certificate_code = _extract_certificate_code(registration.exam_track)
    quota = session.exec(
        select(DriveCertificateQuota).where(
            DriveCertificateQuota.drive_id == registration.drive_id,
            DriveCertificateQuota.certificate_code == certificate_code,
        )
    ).first()
    if not quota:
        raise ValueError(f"No voucher quota has been configured for {certificate_code} in this drive.")

    issued_counts = _issued_quota_counts(session)
    issued_for_track = issued_counts.get((registration.drive_id, certificate_code), 0)
    if issued_for_track >= quota.voucher_limit:
        raise ValueError(
            f"{certificate_code} voucher limit reached for this drive. Configured limit: {quota.voucher_limit}."
        )

    raw_code = f"{certificate_code}-{registration.emp_id}-{100000 + issued_for_track + 1}"
    issued_voucher = Voucher(
        drive_id=registration.drive_id,
        vendor=quota.vendor,
        face_value=quota.face_value,
        code_ciphertext=seal_voucher_code(raw_code),
        masked_code=mask_voucher_code(raw_code),
        expiry_date=_start_of_day_plus(90),
        status=VoucherStatus.ISSUED,
        assigned_registration_id=registration.id,
        assigned_to_email=registration.email,
        delivery_token=uuid4().hex,
        delivered_at=_now(),
        updated_at=_now(),
    )
    session.add(issued_voucher)

    registration.status = RegistrationStatus.VOUCHER_ISSUED
    registration.updated_at = _now()
    session.add(registration)
    session.commit()
    session.refresh(issued_voucher)

    if drive:
        create_notification(
            session,
            registration_id=registration.id,
            voucher_id=issued_voucher.id,
            recipient=registration.email,
            template_key="voucher_issued",
            subject=f"{drive.name}: secure voucher issued",
            preview=f"Use your tokenized link to securely access voucher {issued_voucher.masked_code}.",
            metadata={"maskedCode": issued_voucher.masked_code, "token": issued_voucher.delivery_token, "certificateCode": certificate_code},
        )
    write_audit_log(
        session,
        entity="Voucher",
        entity_id=issued_voucher.id,
        action="VOUCHER_ISSUED",
        actor_role=payload.actor_role,
        actor_display=payload.actor_display,
        after={
            "assignedRegistrationId": registration.id,
            "assignedToEmail": registration.email,
            "maskedCode": issued_voucher.masked_code,
            "certificateCode": certificate_code,
            "quotaLimit": quota.voucher_limit,
            "issuedCount": issued_for_track + 1,
        },
    )
    return MutationResponse(message=f"{certificate_code} voucher issued.", entity_id=issued_voucher.id)


def send_voucher_reminder(session: Session, voucher_id: str, actor_role: Role) -> MutationResponse:
    voucher = session.get(Voucher, voucher_id)
    if not voucher or not voucher.assigned_registration_id or not voucher.assigned_to_email:
        raise ValueError("Voucher or recipient information not found.")
    registration = session.get(Registration, voucher.assigned_registration_id)
    drive = session.get(Drive, voucher.drive_id)
    voucher.reminded_at = _now()
    voucher.updated_at = _now()
    session.add(voucher)
    session.commit()
    if drive and registration:
        create_notification(
            session,
            registration_id=registration.id,
            voucher_id=voucher.id,
            recipient=voucher.assigned_to_email,
            template_key="voucher_reminder",
            subject=f"{drive.name}: voucher reminder",
            preview=f"Reminder for voucher {voucher.masked_code}. Complete redemption before {voucher.expiry_date.date().isoformat()}.",
        )
    write_audit_log(
        session,
        entity="Voucher",
        entity_id=voucher.id,
        action="VOUCHER_REMINDER_SENT",
        actor_role=actor_role,
        actor_display="Reminder Automation",
        after={"remindedAt": voucher.reminded_at.isoformat()},
    )
    return MutationResponse(message="Voucher reminder sent.", entity_id=voucher.id)


def redeem_voucher_by_token(session: Session, token: str) -> MutationResponse:
    voucher = session.exec(select(Voucher).where(Voucher.delivery_token == token)).first()
    if not voucher:
        raise ValueError("Voucher not found.")
    voucher.status = VoucherStatus.REDEEMED
    voucher.redeemed_at = voucher.redeemed_at or _now()
    voucher.updated_at = _now()
    session.add(voucher)
    if voucher.assigned_registration_id:
        registration = session.get(Registration, voucher.assigned_registration_id)
        if registration:
            registration.status = RegistrationStatus.VOUCHER_REDEEMED
            registration.updated_at = _now()
            session.add(registration)
    session.commit()
    write_audit_log(
        session,
        entity="Voucher",
        entity_id=voucher.id,
        action="VOUCHER_REDEEMED",
        actor_role=Role.COORDINATOR,
        actor_display="Candidate",
        after={"redeemedAt": voucher.redeemed_at.isoformat() if voucher.redeemed_at else None},
    )
    return MutationResponse(message="Voucher redeemed.", entity_id=voucher.id)


def open_voucher_by_token(session: Session, token: str) -> VoucherClaimResponse | None:
    voucher = session.exec(select(Voucher).where(Voucher.delivery_token == token)).first()
    if not voucher:
        return None
    if not voucher.delivered_at:
        voucher.delivered_at = _now()
        if voucher.status == VoucherStatus.ISSUED:
            voucher.status = VoucherStatus.DELIVERED
        voucher.updated_at = _now()
        session.add(voucher)
        session.commit()
    registration = session.get(Registration, voucher.assigned_registration_id) if voucher.assigned_registration_id else None
    drive = session.get(Drive, voucher.drive_id)
    return VoucherClaimResponse(
        id=voucher.id,
        clear_code=unseal_voucher_code(voucher.code_ciphertext),
        masked_code=voucher.masked_code,
        drive_name=drive.name if drive else "Unknown drive",
        candidate_name=registration.name if registration else None,
        expiry_date=voucher.expiry_date,
        status=voucher.status,
    )


def get_ops_context(session: Session) -> dict[str, Any]:
    dashboard = get_dashboard_data(session)
    pending = get_approvals_data(session).pending[:3]
    vouchers = get_vouchers_data(session).vouchers[:5]
    return {
        "stats": dashboard.stats.model_dump(),
        "guided_steps": [item.model_dump() for item in dashboard.guided_steps],
        "pending_approvals": [item.model_dump() for item in pending],
        "voucher_risks": [
            item.model_dump() for item in vouchers if item.status in {VoucherStatus.ISSUED, VoucherStatus.DELIVERED}
        ],
    }


def align_map_drive_program(session: Session) -> None:
    _cleanup_legacy_unassigned_vouchers(session)
    migration_specs = [
        {
            "legacy_name": "MAP FY26 Cloud Certifications",
            "name": "MAP1 - Jan to Jun 2025",
            "status": DriveStatus.CLOSED,
            "owner": "Shyamala",
            "description": "MAP1 launched the first six-month certification cycle with cloud fundamentals and administrator tracks.",
            "start_offset": -360,
        },
        {
            "legacy_name": "MAP FY26 Data Accelerator",
            "name": "MAP2 - Jul to Dec 2025",
            "status": DriveStatus.CLOSED,
            "owner": "Vignesh",
            "description": "MAP2 expanded the six-month cycle into data and analytics certifications, including Python and Snowflake tracks.",
            "start_offset": -180,
        },
        {
            "legacy_name": "MAP FY26 Security Readiness",
            "name": "MAP3 - Jan to Jun 2026",
            "status": DriveStatus.OPEN,
            "owner": "Anitha",
            "description": "MAP3 is the latest six-month Maverick cycle and now includes cloud, data, security, and Python Institute certifications.",
            "start_offset": 0,
        },
    ]
    changed = False
    for spec in migration_specs:
        drive = session.exec(select(Drive).where(Drive.name == spec["legacy_name"])).first()
        if not drive:
            continue
        drive.name = spec["name"]
        drive.owner = spec["owner"]
        drive.status = spec["status"]
        drive.description = spec["description"]
        drive.start_date = _start_of_day_plus(spec["start_offset"])
        drive.end_date = _start_of_day_plus(spec["start_offset"] + MAP_CADENCE_DAYS)
        drive.updated_at = _now()
        session.add(drive)
        changed = True
    if changed:
        session.commit()
    for drive in session.exec(select(Drive)).all():
        _ensure_drive_certificate_quotas(session, drive)


def seed_demo_data(session: Session) -> None:
    if session.exec(select(func.count()).select_from(Drive)).one():
        align_map_drive_program(session)
        return

    business_units = ["Cloud", "Data", "Engineering", "Security", "Consulting"]
    locations = ["Chennai", "Bengaluru", "Pune", "Hyderabad", "Remote"]
    tracks = [
        "PCEP - Certified Entry-Level Python Programmer",
        "PCAP - Certified Associate Python Programmer",
        "AZ-104 - Azure Administrator Associate",
        "SnowPro Core Certification",
    ]

    drive_configs = [
        {
            "name": "MAP1 - Jan to Jun 2025",
            "sponsor": "L&D Mavericks",
            "owner": "Shyamala",
            "budget": 120000,
            "target_count": 30,
            "pass_threshold": 72,
            "approval_levels": 1,
            "status": DriveStatus.CLOSED,
            "description": "MAP1 launched the first six-month certification cycle focused on foundational cloud and Python tracks.",
            "start_offset": -360,
        },
        {
            "name": "MAP2 - Jul to Dec 2025",
            "sponsor": "Data Excellence COE",
            "owner": "Vignesh",
            "budget": 95000,
            "target_count": 24,
            "pass_threshold": 75,
            "approval_levels": 2,
            "status": DriveStatus.CLOSED,
            "description": "MAP2 continued the six-month cadence with advanced analytics, Python, and data platform certifications.",
            "start_offset": -180,
        },
        {
            "name": "MAP3 - Jan to Jun 2026",
            "sponsor": "Cyber Security Office",
            "owner": "Anitha",
            "budget": 70000,
            "target_count": 18,
            "pass_threshold": 78,
            "approval_levels": 1,
            "status": DriveStatus.OPEN,
            "description": "MAP3 is the latest six-month Maverick cycle and includes Python Institute certifications such as PCEP and PCAP.",
            "start_offset": 0,
        },
    ]

    for drive_index, config in enumerate(drive_configs):
        start_offset = int(config["start_offset"])
        drive = Drive(
            **{key: value for key, value in config.items() if key != "start_offset"},
            start_date=_start_of_day_plus(start_offset),
            end_date=_start_of_day_plus(start_offset + MAP_CADENCE_DAYS),
            policy_url="https://example.com/policies/maverick-drive",
            repository_path=f"storage/drives/{_slugify(config['name'])}",
        )
        session.add(drive)
        session.commit()
        session.refresh(drive)
        _ensure_drive_certificate_quotas(session, drive)
        write_audit_log(
            session,
            entity="Drive",
            entity_id=drive.id,
            action="DRIVE_CREATED",
            actor_role=Role.ADMIN,
            actor_display="Seed System",
            after={"driveId": drive.id, "status": drive.status.value},
        )

        created_regs: list[Registration] = []
        for index in range(24):
            registration = Registration(
                drive_id=drive.id,
                emp_id=f"HX{drive_index + 1}{1000 + index}",
                name=f"Candidate {drive_index + 1}-{index + 1}",
                email=f"candidate{drive_index + 1}{index + 1}@hexaware.example",
                bu=business_units[(index + drive_index) % len(business_units)],
                location=locations[(index + drive_index) % len(locations)],
                manager_email=f"manager{(index % 8) + 1}@hexaware.example",
                exam_track=tracks[(index + drive_index) % len(tracks)],
                preferred_slot=_format_exam_window(
                    _start_of_day_plus(drive_index + index).date(),
                    _start_of_day_plus(drive_index + index + 9).date(),
                ),
                prior_attempts=2 if index % 11 == 0 else 1 if index % 4 == 0 else 0,
                tenure_days=45 + ((index * 17) % 220),
                training_completed=index % 7 != 0,
                manager_approved=index % 6 != 0,
                budget_approved=index % 10 != 0,
                submitted_at=_start_of_day_plus(-(drive_index * 2 + index)),
            )
            session.add(registration)
            session.commit()
            session.refresh(registration)
            create_notification(
                session,
                registration_id=registration.id,
                recipient=registration.email,
                template_key="registration_ack",
                subject=f"Registration received for {drive.name}",
                preview=f"{registration.name}, your registration has been recorded and is under evaluation.",
            )
            write_audit_log(
                session,
                entity="Registration",
                entity_id=registration.id,
                action="REGISTRATION_CREATED",
                actor_role=Role.COORDINATOR,
                actor_display="Seed System",
                after={"registrationId": registration.id, "driveId": drive.id},
            )
            evaluate_registration_eligibility(session, registration.id, Role.COORDINATOR)
            created_regs.append(session.get(Registration, registration.id))

        approved = [
            item for item in created_regs
            if session.exec(select(Eligibility).where(Eligibility.registration_id == item.id)).first().decision
            == EligibilityDecision.APPROVED
        ]
        for index, registration in enumerate(approved):
            if index % 4 == 0:
                continue
            score = drive.pass_threshold + 5 + (index % 12) if index % 3 != 0 else drive.pass_threshold - 8
            import_result(
                session,
                ResultImportRequest(
                    registration_id=registration.id,
                    score=score,
                    evidence_url=f"https://example.com/evidence/{registration.id}.pdf",
                    actor_role=Role.COORDINATOR,
                ),
            )

        passed = session.exec(
            select(Registration)
            .where(Registration.drive_id == drive.id, Registration.status == RegistrationStatus.PASSED)
            .order_by(Registration.submitted_at)
        ).all()
        for index, registration in enumerate(passed):
            if index >= 18:
                break
            issue_voucher(
                session,
                VoucherIssueRequest(
                    registration_id=registration.id,
                    actor_role=Role.APPROVER,
                    actor_display="Seed Issuance Bot",
                ),
            )
            voucher = session.exec(select(Voucher).where(Voucher.assigned_registration_id == registration.id)).first()
            if not voucher:
                continue
            if index % 4 == 0:
                voucher.status = VoucherStatus.REDEEMED
                voucher.redeemed_at = _start_of_day_plus(-(index % 3))
                registration.status = RegistrationStatus.VOUCHER_REDEEMED
                session.add(voucher)
                session.add(registration)
                session.commit()
            elif index % 3 == 0:
                send_voucher_reminder(session, voucher.id, Role.APPROVER)
