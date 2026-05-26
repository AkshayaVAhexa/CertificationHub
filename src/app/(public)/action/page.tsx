import type { Route } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, ClipboardList, Search, Sparkles } from "lucide-react";
import { CopilotPanel } from "@/components/copilot-panel";
import { Badge, Button, GlassPanel, SectionHeading } from "@/components/ui";
import { getStatusLookupResults } from "@/lib/api/operations";
import { formatDate, toTitleCase } from "@/lib/utils";

type ActionPageProps = {
  searchParams: Promise<{
    registrationId?: string;
    query?: string;
    name?: string;
    driveId?: string;
    certificate?: string;
    examWindow?: string;
  }>;
};

export default async function ActionPage({ searchParams }: ActionPageProps) {
  const params = await searchParams;
  const query = params.query?.trim() ?? "";
  const data = query ? await getStatusLookupResults(query) : { records: [] };
  const record = data.records[0] ?? null;
  const candidateName = params.name?.trim() || record?.name || "Candidate";
  const certificate = params.certificate?.trim() || "Selected certification";
  const examWindow = params.examWindow?.trim() || record?.exam_window_label || "Exam timeline will appear here";
  const certificateDeadline = record ? formatDate(record.certificate_submission_deadline) : "Within 90 days of submission";
  const deadlineDetail =
    record && record.certificate_days_remaining >= 0
      ? `${record.certificate_days_remaining} days remaining`
      : record
        ? "Deadline elapsed"
        : "Deadline will appear after the first lookup";

  const actions: Array<{ title: string; detail: string; href: Route; cta: string; tone: "sky" | "violet" | "emerald" }> = [
    {
      title: "Track your status",
      detail: "Open the self-service tracker to monitor eligibility, results, voucher issuance, and final certificate upload.",
      href: `/status?query=${encodeURIComponent(query)}` as Route,
      cta: "Open status",
      tone: "sky",
    },
    {
      title: "Review certificate details",
      detail: "Revisit the official certification catalog before the assessment or voucher stage.",
      href: "/certificates",
      cta: "Open certificates",
      tone: "violet",
    },
    {
      title: "Start another registration",
      detail: "Return to the registration form if you need to enroll in another active MAP drive.",
      href: "/register",
      cta: "Register again",
      tone: "emerald",
    },
  ];

  return (
    <main className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
      <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
        <GlassPanel className="p-8">
          <Badge tone="emerald">Registration submitted</Badge>
          <SectionHeading
            title={`${candidateName}, your registration is in motion`}
            description="The platform has captured your details and moved your request into the guided certification workflow."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-3xl border border-white/10 bg-slate-950/30 p-5">
              <p className="text-sm text-slate-400">Tracking query</p>
              <p className="mt-2 text-lg font-semibold text-white">{query || "Not available"}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-slate-950/30 p-5">
              <p className="text-sm text-slate-400">Certificate</p>
              <p className="mt-2 text-lg font-semibold text-white">{certificate}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-slate-950/30 p-5 sm:col-span-2">
              <p className="text-sm text-slate-400">Exam window</p>
              <p className="mt-2 text-lg font-semibold text-white">{examWindow}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-slate-950/30 p-5 sm:col-span-2">
              <p className="text-sm text-slate-400">Completion certificate deadline</p>
              <p className="mt-2 text-lg font-semibold text-white">{certificateDeadline}</p>
              <p className="mt-1 text-sm text-slate-400">{deadlineDetail}</p>
            </div>
          </div>

          <div className="mt-8 rounded-3xl border border-white/10 bg-slate-950/30 p-5">
            <p className="text-sm font-medium text-white">Current workflow snapshot</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Eligibility</p>
                <p className="mt-2 font-semibold text-white">{toTitleCase(record?.eligibility?.decision ?? "submitted")}</p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Assessment</p>
                <p className="mt-2 font-semibold text-white">
                  {record?.assessment ? `${record.assessment.score} (${toTitleCase(record.assessment.outcome)})` : "Awaiting assessment"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Voucher</p>
                <p className="mt-2 font-semibold text-white">
                  {record?.voucher ? toTitleCase(record.voucher.status) : "Not issued"}
                </p>
              </div>
            </div>
            {record ? (
              <p className="mt-4 text-sm text-slate-400">
                Submitted on {formatDate(record.submitted_at, "dd MMM yyyy, hh:mm a")}. Use the action cards below to continue.
              </p>
            ) : (
              <p className="mt-4 text-sm text-slate-400">
                Your registration was accepted. The status tracker will reflect the record as soon as the next lookup runs.
              </p>
            )}
          </div>
        </GlassPanel>

        <div className="space-y-6">
          <GlassPanel className="p-8">
            <SectionHeading
              eyebrow="Action page"
              title="Next guided steps"
              description="Choose the next action you want to take after registration."
            />
            <div className="mt-6 grid gap-4">
              {actions.map((action) => (
                <div key={action.title} className="rounded-3xl border border-white/10 bg-slate-950/30 p-5">
                  <Badge tone={action.tone}>{action.cta}</Badge>
                  <h2 className="mt-4 text-lg font-semibold text-white">{action.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{action.detail}</p>
                  <Button asChild className="mt-5">
                    <Link href={action.href}>
                      {action.cta}
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel className="p-8">
            <div className="space-y-4 text-sm leading-7 text-slate-300">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-1 size-4 text-sky-300" />
                <p>The rules engine evaluates your registration immediately after submission.</p>
              </div>
              <div className="flex items-start gap-3">
                <ClipboardList className="mt-1 size-4 text-violet-300" />
                <p>If approvals are needed, the record moves into the approver queue automatically.</p>
              </div>
              <div className="flex items-start gap-3">
                <Search className="mt-1 size-4 text-emerald-300" />
                <p>Keep your email or employee ID handy because that is the fastest way to track progress later.</p>
              </div>
              {record?.completion_certificate ? (
                <div className="flex items-start gap-3">
                  <BadgeCheck className="mt-1 size-4 text-emerald-300" />
                  <p>Your completion certificate has already been uploaded and linked to the registration.</p>
                </div>
              ) : null}
            </div>
          </GlassPanel>

          <CopilotPanel
            title="Candidate next-step copilot"
            description="Use the GenAI assistant to understand approval flow, exam timing, and the 90-day completion-certificate policy for this registration."
            placeholder="Ask what to do next, when the certificate deadline ends, or how the exam window works."
            mode="candidate"
            context={{
              module: "action",
              candidate: candidateName,
              certificate,
              exam_window: examWindow,
              certificate_deadline: record?.certificate_submission_deadline ?? "within 90 days of submission",
              certificate_days_remaining: record?.certificate_days_remaining ?? null,
              workflow_state: {
                eligibility: record?.eligibility?.decision ?? "submitted",
                assessment: record?.assessment?.outcome ?? "awaiting_assessment",
                voucher: record?.voucher?.status ?? "not_issued",
              },
            }}
            suggestedPrompts={[
              "What are my next steps after registration?",
              "Explain the 90-day certificate upload rule in simple terms.",
              "What should I do first if my approval is still pending?",
            ]}
          />
        </div>
      </div>
    </main>
  );
}
