export type AppRole = "ADMIN" | "COORDINATOR" | "APPROVER" | "MAVERICK";

export type DriveStatus = "DRAFT" | "OPEN" | "CLOSED" | "ARCHIVED";
export type RegistrationStatus =
  | "SUBMITTED"
  | "PENDING_APPROVAL"
  | "ELIGIBLE"
  | "REJECTED"
  | "PASSED"
  | "FAILED"
  | "VOUCHER_ISSUED"
  | "VOUCHER_REDEEMED";
export type EligibilityDecision = "PENDING" | "APPROVED" | "REJECTED";
export type AssessmentOutcome = "PASSED" | "FAILED" | "NOT_ATTEMPTED";
export type VoucherStatus = "AVAILABLE" | "ISSUED" | "DELIVERED" | "REDEEMED" | "REVOKED" | "EXPIRED";

export type HomeResponse = {
  drive_count: number;
  registrations: number;
  issued_vouchers: number;
  approval_queue: number;
};

export type CertificateSummary = {
  id: string;
  code: string;
  name: string;
  provider: string;
  level: string;
  category: string;
  official_url: string;
  summary: string;
};

export type CompletionCertificateSummary = {
  id: string;
  registration_id: string;
  file_name: string;
  content_type: string;
  uploaded_by: string;
  uploaded_at: string;
  file_path: string;
};

export type GuidedStep = {
  title: string;
  description: string;
  href: string;
  cta: string;
  tone: "amber" | "emerald" | "sky" | "violet";
};

export type DashboardResponse = {
  stats: {
    active_drives: number;
    registrations: number;
    pass_rate: number;
    issued_count: number;
    redeem_count: number;
    recent_failures: number;
  };
  drives: Array<{
    id: string;
    name: string;
    status: DriveStatus;
    registrations_count: number;
    vouchers_count: number;
  }>;
  audit_events: Array<{
    id: string;
    entity: string;
    action: string;
    actor_display: string;
    timestamp: string;
  }>;
  guided_steps: GuidedStep[];
};

export type DriveOption = {
  id: string;
  name: string;
  status: DriveStatus;
  target_count: number;
  pass_threshold: number;
};

export type DrivesResponse = {
  stats: {
    drive_count: number;
    registration_count: number;
    budget_total: number;
  };
  drives: Array<{
    id: string;
    name: string;
    sponsor: string;
    owner: string;
    budget: number;
    start_date: string;
    end_date: string;
    target_count: number;
    status: DriveStatus;
    approval_levels: number;
    pass_threshold: number;
    repository_path: string | null;
    registrations_count: number;
    vouchers_count: number;
  }>;
  quota_summary: Array<{
    id: string;
    drive_id: string;
    drive_name: string;
    certificate_code: string;
    certificate_name: string;
    provider: string;
    voucher_limit: number;
    vouchers_issued: number;
    vouchers_remaining: number;
    vendor: string;
    face_value: number;
  }>;
};

export type EligibilitySnapshot = {
  id: string;
  decision: EligibilityDecision;
  criteria: Record<string, boolean>;
  reason: string | null;
  approver: string | null;
  decided_at: string | null;
};

export type RegistrationSummary = {
  id: string;
  drive_id: string;
  emp_id: string;
  name: string;
  email: string;
  bu: string;
  location: string;
  manager_email: string;
  exam_track: string;
  preferred_slot: string | null;
  exam_window_start: string | null;
  exam_window_end: string | null;
  exam_window_label: string | null;
  prior_attempts: number;
  tenure_days: number;
  training_completed: boolean;
  manager_approved: boolean;
  budget_approved: boolean;
  status: RegistrationStatus;
  submitted_at: string;
  drive_name: string;
  eligibility: EligibilitySnapshot | null;
};

export type AssessmentSummary = {
  id: string;
  registration_id: string;
  score: number;
  assessment_date: string;
  outcome: AssessmentOutcome;
  evidence_url: string | null;
  imported_by: string;
  candidate_name: string;
  candidate_email: string;
  drive_name: string;
};

export type VoucherSummary = {
  id: string;
  drive_id: string;
  vendor: string;
  face_value: number;
  masked_code: string;
  expiry_date: string;
  status: VoucherStatus;
  assigned_registration_id: string | null;
  assigned_to_email: string | null;
  delivery_token: string | null;
  delivered_at: string | null;
  reminded_at: string | null;
  redeemed_at: string | null;
  drive_name: string;
  candidate_name: string | null;
};

export type ApprovalsResponse = {
  pending: RegistrationSummary[];
  recent_decisions: Array<{
    id: string;
    decision: EligibilityDecision;
    reason: string | null;
    approver: string | null;
    decided_at: string | null;
    registration_name: string;
    drive_name: string;
  }>;
};

export type ResultsResponse = {
  ready_candidates: RegistrationSummary[];
  recent_results: AssessmentSummary[];
};

export type VouchersResponse = {
  eligible_passes: RegistrationSummary[];
  vouchers: VoucherSummary[];
  counts: Array<{ status: VoucherStatus; _count: number }>;
  quota_summary: DrivesResponse["quota_summary"];
};

export type AnalyticsResponse = {
  funnel: Array<{ name: string; registrations?: number; passed?: number; vouchers?: number }>;
  track_totals: Array<{ name: string; total?: number }>;
  roi: Array<{ name: string; roi?: number; utilization?: number }>;
};

export type StatusLookupResponse = {
  query: string;
  records: Array<{
    id: string;
    name: string;
    emp_id: string;
    email: string;
    submitted_at: string;
    drive_name: string;
    exam_track: string;
    exam_window_label: string | null;
    certificate_submission_deadline: string;
    certificate_days_remaining: number;
    certificate_window_open: boolean;
    eligibility: EligibilitySnapshot | null;
    assessment: AssessmentSummary | null;
    voucher: VoucherSummary | null;
    completion_certificate: CompletionCertificateSummary | null;
  }>;
};

export type AssistantResponse = {
  answer: string;
  citations: Array<{
    source: string;
    chunk_id: string;
    excerpt: string;
    score: number;
  }>;
  suggested_actions: string[];
  model: string;
  grounded: boolean;
};

export type DraftResponse = {
  title: string;
  content: string;
  citations: AssistantResponse["citations"];
  suggested_actions: string[];
};

export type MutationResponse = {
  ok: boolean;
  message: string;
  entity_id: string | null;
};

export type VoucherClaimResponse = {
  id: string;
  clear_code: string;
  masked_code: string;
  drive_name: string;
  candidate_name: string | null;
  expiry_date: string;
  status: VoucherStatus;
};
