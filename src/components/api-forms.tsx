"use client";

import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { BadgeCheck, ExternalLink, FilePenLine, LoaderCircle, Sparkles, UploadCloud } from "lucide-react";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import type { AppRole, CertificateSummary, CompletionCertificateSummary, DriveOption } from "@/lib/api/contracts";
import { apiAbsoluteUrl } from "@/lib/api/client";
import {
  createDrive,
  createRegistration,
  importResult,
  issueVoucher,
  redeemVoucher,
  remindVoucher,
  resolveApproval,
  uploadCompletionCertificate,
} from "@/lib/api/operations";
import { requestDraft } from "@/lib/api/assistant";

function SubmitState({ message, error }: { message: string; error?: boolean }) {
  if (!message) {
    return null;
  }

  return (
    <p className={`text-sm ${error ? "text-rose-300" : "text-emerald-300"}`}>
      {message}
    </p>
  );
}

function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysToDateInput(value: string, days: number) {
  const base = value ? new Date(`${value}T00:00:00`) : new Date();
  base.setDate(base.getDate() + days);
  return toDateInputValue(base);
}

export function CreateDriveForm({
  role,
  disabled = false,
  disabledReason,
}: {
  role: AppRole;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setMessage("");
    setError(false);

    try {
      const response = await createDrive({
        name: String(formData.get("name") || ""),
        sponsor: String(formData.get("sponsor") || ""),
        owner: String(formData.get("owner") || ""),
        budget: Number(formData.get("budget") || 0),
        target_count: Number(formData.get("targetCount") || 0),
        pass_threshold: Number(formData.get("passThreshold") || 70),
        approval_levels: Number(formData.get("approvalLevels") || 1),
        description: String(formData.get("description") || ""),
        policy_url: String(formData.get("policyUrl") || "") || undefined,
        actor_role: role,
      });
      setMessage(response.message);
      router.refresh();
    } catch (submissionError) {
      setError(true);
      setMessage(submissionError instanceof Error ? submissionError.message : "Drive creation failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit(new FormData(event.currentTarget));
      }}
      className="mt-6 grid gap-4"
    >
      <Field label="Drive name">
        <Input name="name" placeholder="MAP4 - Jul to Dec 2026" required disabled={disabled} />
      </Field>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Sponsor">
          <Input name="sponsor" placeholder="L&D Mavericks" required disabled={disabled} />
        </Field>
        <Field label="Owner">
          <Input name="owner" placeholder="Program owner name" required disabled={disabled} />
        </Field>
        <Field label="Budget">
          <Input name="budget" type="number" min={1} defaultValue={80000} required disabled={disabled} />
        </Field>
        <Field label="Target candidates">
          <Input name="targetCount" type="number" min={1} defaultValue={20} required disabled={disabled} />
        </Field>
        <Field label="Pass threshold">
          <Input name="passThreshold" type="number" min={40} max={100} defaultValue={72} required disabled={disabled} />
        </Field>
        <Field label="Approval levels">
          <Input name="approvalLevels" type="number" min={0} max={2} defaultValue={1} required disabled={disabled} />
        </Field>
      </div>
      <Field label="Policy URL">
        <Input name="policyUrl" type="url" placeholder="https://example.com/policies/map-fy26" disabled={disabled} />
      </Field>
      <Field label="Description">
        <Textarea
          name="description"
          placeholder="Describe the drive goal, audience, funding limits, and scheduling boundaries."
          required
          disabled={disabled}
        />
      </Field>
      <div className="flex items-center justify-between gap-3 rounded-3xl border border-white/10 bg-slate-950/35 px-5 py-4">
        <div>
          <p className="max-w-xl text-sm text-slate-400">
            New drives now follow the MAP six-month cadence. Next guided step after creation: publish the registration link and monitor the approval queue.
          </p>
          {disabledReason ? <p className="mt-2 text-sm text-amber-300">{disabledReason}</p> : null}
          <SubmitState message={message} error={error} />
        </div>
        <Button type="submit" disabled={pending || disabled}>
          {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : null}
          Create drive
        </Button>
      </div>
    </form>
  );
}

export function RegistrationForm({
  drives,
  certificates,
  defaultExamTrack,
  defaultCandidateName,
  defaultEmail,
}: {
  drives: DriveOption[];
  certificates: CertificateSummary[];
  defaultExamTrack?: string;
  defaultCandidateName?: string;
  defaultEmail?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [examWindowStart, setExamWindowStart] = useState(() => toDateInputValue(new Date()));
  const certificateGroups = useMemo(() => {
    return certificates.reduce<Record<string, CertificateSummary[]>>((groups, certificate) => {
      groups[certificate.provider] ??= [];
      groups[certificate.provider].push(certificate);
      return groups;
    }, {});
  }, [certificates]);
  const examWindowEnd = useMemo(() => addDaysToDateInput(examWindowStart, 9), [examWindowStart]);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setMessage("");
    setError(false);
    try {
      const response = await createRegistration({
        drive_id: String(formData.get("driveId") || ""),
        emp_id: String(formData.get("empId") || ""),
        name: String(formData.get("name") || ""),
        email: String(formData.get("email") || ""),
        bu: String(formData.get("bu") || ""),
        location: String(formData.get("location") || ""),
        manager_email: String(formData.get("managerEmail") || ""),
        exam_track: String(formData.get("examTrack") || ""),
        exam_window_start: String(formData.get("examWindowStart") || ""),
        exam_window_end: String(formData.get("examWindowEnd") || ""),
        prior_attempts: Number(formData.get("priorAttempts") || 0),
        tenure_days: Number(formData.get("tenureDays") || 0),
        training_completed: formData.get("trainingCompleted") === "on",
        manager_approved: formData.get("managerApproved") === "on",
        budget_approved: formData.get("budgetApproved") === "on",
      });
      const query = String(formData.get("email") || formData.get("empId") || "").trim();
      const candidateName = String(formData.get("name") || "").trim();
      const driveId = String(formData.get("driveId") || "").trim();
      const examTrack = String(formData.get("examTrack") || "").trim();
      const examWindow = `${String(formData.get("examWindowStart") || "").trim()} to ${String(formData.get("examWindowEnd") || "").trim()}`;
      const targetRoute =
        `/action?registrationId=${encodeURIComponent(response.entity_id || "")}&query=${encodeURIComponent(query)}&name=${encodeURIComponent(candidateName)}&driveId=${encodeURIComponent(driveId)}&certificate=${encodeURIComponent(examTrack)}&examWindow=${encodeURIComponent(examWindow)}` as Route;
      router.push(targetRoute);
      router.refresh();
    } catch (submissionError) {
      setError(true);
      setMessage(submissionError instanceof Error ? submissionError.message : "Registration failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit(new FormData(event.currentTarget));
      }}
      className="grid gap-5 md:grid-cols-2"
    >
      <Field label="Drive">
        <Select name="driveId" required defaultValue="">
          <option value="" disabled>
            Select a drive
          </option>
          {drives.map((drive) => (
            <option key={drive.id} value={drive.id}>
              {drive.name} ({drive.status})
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Employee ID">
        <Input name="empId" placeholder="HX1024" required />
      </Field>
      <Field label="Candidate name">
        <Input name="name" placeholder="Enter full name" required defaultValue={defaultCandidateName} />
      </Field>
      <Field label="Email address">
        <Input name="email" type="email" placeholder="name@hexaware.example" required defaultValue={defaultEmail} />
      </Field>
      <Field label="Business unit">
        <Input name="bu" placeholder="Cloud" required />
      </Field>
      <Field label="Location">
        <Input name="location" placeholder="Chennai" required />
      </Field>
      <Field label="Manager email">
        <Input name="managerEmail" type="email" placeholder="manager@hexaware.example" required />
      </Field>
      <Field label="Exam track">
        <Select name="examTrack" required defaultValue={defaultExamTrack ?? ""}>
          <option value="" disabled>
            Select a certificate
          </option>
          {Object.entries(certificateGroups).map(([provider, items]) => (
            <optgroup key={provider} label={provider}>
              {items.map((certificate) => (
                <option key={certificate.id} value={`${certificate.code} - ${certificate.name}`}>
                  {certificate.code} - {certificate.name}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </Field>
      <Field label="Exam window start date" hint="The exam window is fixed to 10 days from the selected start date.">
        <Input
          name="examWindowStart"
          type="date"
          required
          value={examWindowStart}
          onChange={(event) => setExamWindowStart(event.target.value)}
        />
      </Field>
      <Field label="Exam window end date">
        <Input name="examWindowEnd" type="date" required readOnly value={examWindowEnd} />
      </Field>
      <Field label="Prior attempts in last 365 days">
        <Input name="priorAttempts" type="number" min={0} max={5} defaultValue={0} required />
      </Field>
      <Field label="Tenure in days">
        <Input name="tenureDays" type="number" min={0} defaultValue={120} required />
      </Field>
      <div className="rounded-3xl border border-white/10 bg-slate-950/30 p-4">
        <p className="text-sm font-medium text-white">Eligibility signals</p>
        <div className="mt-4 space-y-3 text-sm text-slate-300">
          <label className="flex items-center gap-3">
            <input type="checkbox" name="trainingCompleted" defaultChecked className="size-4 rounded" />
            Training completed
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" name="managerApproved" defaultChecked className="size-4 rounded" />
            Manager approval already secured
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" name="budgetApproved" defaultChecked className="size-4 rounded" />
            Budget available for this registration
          </label>
        </div>
      </div>
      <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/10 bg-slate-950/30 px-5 py-4">
        <div>
          <p className="max-w-xl text-sm text-slate-400">
            Next guided step after submission: the app will auto-evaluate eligibility and route the record
            into approval or results-readiness immediately.
          </p>
          <p className="mt-2 text-sm text-sky-300">
            Need the official syllabus first?{" "}
            <Link href="/certificates" className="underline decoration-sky-400/60 underline-offset-4">
              Browse the certificate catalog
            </Link>
            .
          </p>
          <SubmitState message={message} error={error} />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : null}
          Submit registration
        </Button>
      </div>
    </form>
  );
}

export function ApprovalActions({
  registrationId,
  role,
  disabled = false,
  disabledReason,
}: {
  registrationId: string;
  role: AppRole;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<"APPROVED" | "REJECTED" | null>(null);

  async function handleDecision(decision: "APPROVED" | "REJECTED") {
    setPending(decision);
    try {
      await resolveApproval({
        registration_id: registrationId,
        decision,
        approver_name: "Maverick Approver",
        actor_role: role,
      });
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Button type="button" onClick={() => void handleDecision("APPROVED")} disabled={Boolean(pending) || disabled}>
          {pending === "APPROVED" ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : null}
          Approve
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => void handleDecision("REJECTED")}
          disabled={Boolean(pending) || disabled}
        >
          {pending === "REJECTED" ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : null}
          Reject
        </Button>
      </div>
      {disabledReason ? <p className="text-xs text-amber-300">{disabledReason}</p> : null}
    </div>
  );
}

export function ResultCaptureForm({
  role,
  options,
  disabled = false,
  disabledReason,
}: {
  role: AppRole;
  options: Array<{ id: string; label: string }>;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setMessage("");
    setError(false);
    try {
      const response = await importResult({
        registration_id: String(formData.get("registrationId") || ""),
        score: Number(formData.get("score") || 0),
        evidence_url: String(formData.get("evidenceUrl") || "") || undefined,
        actor_role: role,
      });
      setMessage(response.message);
      router.refresh();
    } catch (submissionError) {
      setError(true);
      setMessage(submissionError instanceof Error ? submissionError.message : "Result capture failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit(new FormData(event.currentTarget));
      }}
      className="mt-6 grid gap-4"
    >
      <Field label="Eligible candidate">
        <Select name="registrationId" required defaultValue="" disabled={disabled}>
          <option value="" disabled>
            Select a candidate
          </option>
          {options.map((candidate) => (
            <option key={candidate.id} value={candidate.id}>
              {candidate.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Score">
        <Input name="score" type="number" min={0} max={100} defaultValue={82} required disabled={disabled} />
      </Field>
      <Field label="Evidence URL">
        <Input name="evidenceUrl" type="url" placeholder="https://example.com/result-evidence.pdf" disabled={disabled} />
      </Field>
      <div className="flex items-center justify-between gap-3 rounded-3xl border border-white/10 bg-slate-950/35 px-5 py-4">
        <div>
          <p className="max-w-xl text-sm text-slate-400">
            Next guided step after a passing result: issue a secure voucher within the certificate quota for that drive.
          </p>
          {disabledReason ? <p className="mt-2 text-sm text-amber-300">{disabledReason}</p> : null}
          <SubmitState message={message} error={error} />
        </div>
        <Button type="submit" disabled={pending || disabled}>
          {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : null}
          Capture result
        </Button>
      </div>
    </form>
  );
}

export function IssueVoucherButton({
  registrationId,
  role,
  disabled = false,
  disabledReason,
}: {
  registrationId: string;
  role: AppRole;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        disabled={pending || disabled}
        onClick={async () => {
          setPending(true);
          try {
            await issueVoucher({ registration_id: registrationId, actor_role: role, actor_display: "Voucher Operations" });
            router.refresh();
          } finally {
            setPending(false);
          }
        }}
      >
        {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : null}
        Issue secure voucher
      </Button>
      {disabledReason ? <p className="max-w-xs text-xs text-amber-300">{disabledReason}</p> : null}
    </div>
  );
}

export function ReminderButton({
  voucherId,
  role,
  disabled = false,
  disabledReason,
}: {
  voucherId: string;
  role: AppRole;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
        disabled={pending || disabled}
        onClick={async () => {
          setPending(true);
          try {
            await remindVoucher({ voucher_id: voucherId, actor_role: role });
            router.refresh();
          } finally {
            setPending(false);
          }
        }}
      >
        {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : null}
        Send reminder
      </Button>
      {disabledReason ? <p className="max-w-xs text-xs text-amber-300">{disabledReason}</p> : null}
    </div>
  );
}

export function RedeemVoucherButton({
  token,
  disabled,
}: {
  token: string;
  disabled: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      type="button"
      disabled={disabled || pending}
      onClick={async () => {
        setPending(true);
        try {
          await redeemVoucher({ token });
          router.refresh();
        } finally {
          setPending(false);
        }
      }}
    >
      {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : null}
      Mark as redeemed
    </Button>
  );
}

export function CompletionCertificateUpload({
  registrationId,
  existingCertificate,
  canUpload,
  deadlineLabel,
  disabledReason,
}: {
  registrationId: string;
  existingCertificate: CompletionCertificateSummary | null;
  canUpload: boolean;
  deadlineLabel?: string;
  disabledReason?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  return (
    <div className="min-w-[18rem] space-y-2">
      {existingCertificate ? (
        <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-3">
          <div className="flex items-center gap-2 text-emerald-200">
            <BadgeCheck className="size-4" />
            <p className="text-sm font-medium">Certificate uploaded</p>
          </div>
          <p className="mt-2 break-words text-xs text-slate-200">{existingCertificate.file_name}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button asChild variant="ghost" className="px-0 py-0 text-sky-300 hover:bg-transparent">
              <a href={apiAbsoluteUrl(existingCertificate.file_path)} target="_blank" rel="noreferrer">
                View file
                <ExternalLink className="ml-2 size-4" />
              </a>
            </Button>
          </div>
        </div>
      ) : null}

      {canUpload ? (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            const file = formData.get("certificateFile");
            if (!(file instanceof File) || !file.size) {
              setError(true);
              setMessage("Choose a PDF, PNG, or JPG certificate file first.");
              return;
            }

            void (async () => {
              setPending(true);
              setError(false);
              setMessage("");
              try {
                const response = await uploadCompletionCertificate({
                  registration_id: registrationId,
                  file,
                });
                setMessage(response.message);
                router.refresh();
              } catch (submissionError) {
                setError(true);
                setMessage(
                  submissionError instanceof Error ? submissionError.message : "Certificate upload failed.",
                );
              } finally {
                setPending(false);
              }
            })();
          }}
        >
          <input
            type="file"
            name="certificateFile"
            accept=".pdf,image/png,image/jpeg"
            className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-full file:border-0 file:bg-sky-400/15 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-sky-200 hover:file:bg-sky-400/25"
          />
          <Button type="submit" variant="secondary" disabled={pending} className="w-full">
            {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <UploadCloud className="mr-2 size-4" />}
            {existingCertificate ? "Replace certificate" : "Upload certificate"}
          </Button>
        </form>
      ) : (
        <p className="text-xs text-slate-500">
          {disabledReason || "Certificate upload unlocks after the candidate passes the assessment."}
        </p>
      )}

      {deadlineLabel ? <p className="text-xs text-slate-400">{deadlineLabel}</p> : null}
      {message ? <p className={`text-xs ${error ? "text-rose-300" : "text-emerald-300"}`}>{message}</p> : null}
    </div>
  );
}

export function DraftActionCard({
  title,
  kind,
  role,
  registrationId,
  voucherId,
  driveId,
}: {
  title: string;
  kind: "eligibility_rationale" | "result_summary" | "voucher_communication" | "coordinator_summary";
  role: AppRole;
  registrationId?: string;
  voucherId?: string;
  driveId?: string;
}) {
  const [pending, setPending] = useState(false);
  const [content, setContent] = useState("");

  const payload = useMemo(
    () => ({
      kind,
      role,
      registration_id: registrationId,
      voucher_id: voucherId,
      drive_id: driveId,
    }),
    [driveId, kind, registrationId, role, voucherId],
  );

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/35 p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-lg font-semibold text-white">{title}</p>
          <p className="mt-1 text-sm text-slate-400">
            Review-first GenAI draft for hackathon workflows.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={async () => {
            setPending(true);
            try {
              const response = await requestDraft(payload);
              setContent(response.content);
            } finally {
              setPending(false);
            }
          }}
        >
          {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <FilePenLine className="mr-2 size-4" />}
          Draft
        </Button>
      </div>
      {content ? <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-300">{content}</p> : null}
    </div>
  );
}
