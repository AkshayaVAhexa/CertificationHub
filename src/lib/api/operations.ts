import type {
  ApprovalsResponse,
  AppRole,
  CertificateSummary,
  CompletionCertificateSummary,
  DriveOption,
  DrivesResponse,
  MutationResponse,
  RegistrationSummary,
  ResultsResponse,
  StatusLookupResponse,
  VoucherClaimResponse,
  VouchersResponse,
} from "@/lib/api/contracts";
import { apiAbsoluteUrl, browserApiFetch, postJson, serverApiFetch } from "@/lib/api/client";

export async function getDriveOptions() {
  return serverApiFetch<DriveOption[]>("/api/drives/options");
}

export async function getCertificates(params?: { provider?: string; q?: string }) {
  const search = new URLSearchParams();
  if (params?.provider) {
    search.set("provider", params.provider);
  }
  if (params?.q) {
    search.set("q", params.q);
  }
  const query = search.toString();
  return serverApiFetch<CertificateSummary[]>(`/api/certificates${query ? `?${query}` : ""}`);
}

export async function getDrivesData() {
  return serverApiFetch<DrivesResponse>("/api/drives");
}

export async function getApprovalsData() {
  return serverApiFetch<ApprovalsResponse>("/api/approvals");
}

export async function getResultsData() {
  return serverApiFetch<ResultsResponse>("/api/results");
}

export async function getVouchersData() {
  return serverApiFetch<VouchersResponse>("/api/vouchers");
}

export async function getStatusLookupResults(query: string) {
  return serverApiFetch<StatusLookupResponse>(`/api/registrations/status?query=${encodeURIComponent(query)}`);
}

export async function getVoucherClaim(token: string) {
  return serverApiFetch<VoucherClaimResponse>(`/api/vouchers/claim/${token}`);
}

export async function createDrive(payload: {
  name: string;
  sponsor: string;
  owner: string;
  budget: number;
  target_count: number;
  pass_threshold: number;
  approval_levels: number;
  description: string;
  policy_url?: string;
  actor_role: AppRole;
}) {
  return postJson<MutationResponse>("/api/drives", payload);
}

export async function createRegistration(payload: {
  drive_id: string;
  emp_id: string;
  name: string;
  email: string;
  bu: string;
  location: string;
  manager_email: string;
  exam_track: string;
  preferred_slot?: string;
  exam_window_start: string;
  exam_window_end: string;
  prior_attempts: number;
  tenure_days: number;
  training_completed: boolean;
  manager_approved: boolean;
  budget_approved: boolean;
}) {
  return postJson<MutationResponse>("/api/registrations", payload);
}

export async function uploadCompletionCertificate(payload: {
  registration_id: string;
  file: File;
  uploader_name?: string;
}) {
  const formData = new FormData();
  formData.set("file", payload.file);
  formData.set("uploader_name", payload.uploader_name || "Candidate Self-Service");

  const response = await fetch(apiAbsoluteUrl(`/api/registrations/${payload.registration_id}/completion-certificate`), {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.json() as Promise<MutationResponse>;
}

export async function resolveApproval(payload: {
  registration_id: string;
  decision: "APPROVED" | "REJECTED";
  approver_name: string;
  actor_role: AppRole;
}) {
  return postJson<MutationResponse>("/api/approvals/decision", payload);
}

export async function importResult(payload: {
  registration_id: string;
  score: number;
  evidence_url?: string;
  actor_role: AppRole;
}) {
  return postJson<MutationResponse>("/api/results", payload);
}

export async function issueVoucher(payload: {
  registration_id: string;
  actor_role: AppRole;
  actor_display?: string;
}) {
  return postJson<MutationResponse>("/api/vouchers/issue", payload);
}

export async function remindVoucher(payload: {
  voucher_id: string;
  actor_role: AppRole;
}) {
  return postJson<MutationResponse>("/api/vouchers/remind", payload);
}

export async function redeemVoucher(payload: { token: string }) {
  return postJson<MutationResponse>("/api/vouchers/redeem", payload);
}

export async function browserHealthcheck() {
  return browserApiFetch<{ status: string }>("/health");
}

export type QueueRegistration = RegistrationSummary;
export type UploadedCompletionCertificate = CompletionCertificateSummary;
