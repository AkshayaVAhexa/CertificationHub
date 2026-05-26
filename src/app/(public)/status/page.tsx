import { Search } from "lucide-react";
import { CompletionCertificateUpload } from "@/components/api-forms";
import { CopilotPanel } from "@/components/copilot-panel";
import { Badge, Button, DataTable, GlassPanel, Input, SectionHeading } from "@/components/ui";
import { getStatusLookupResults } from "@/lib/api/operations";
import { formatDate, toTitleCase } from "@/lib/utils";

export default async function StatusPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string }>;
}) {
  const params = await searchParams;
  const query = params.query?.trim() ?? "";
  const data = await getStatusLookupResults(query);
  const results = data.records;

  return (
    <main className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
      <GlassPanel className="p-8">
        <Badge tone="violet">Self-service lookup</Badge>
        <SectionHeading
          title="Track registration, eligibility, results, and voucher status"
          description="Candidates can search using email or employee ID to understand exactly where they are in the journey, then upload the final completion certificate after passing."
        />

        <form className="mt-8 flex flex-col gap-4 md:flex-row">
          <Input
            name="query"
            defaultValue={query}
            placeholder="Search by employee ID or email"
            className="md:flex-1"
          />
          <Button type="submit">
            <Search className="mr-2 size-4" />
            Find records
          </Button>
        </form>
      </GlassPanel>

      <div className="mt-8">
        {query && results.length === 0 ? (
          <GlassPanel className="p-8 text-center">
            <p className="text-lg font-medium text-white">No matching records yet.</p>
            <p className="mt-2 text-sm text-slate-400">
              Try a different employee ID or email, or complete registration first.
            </p>
          </GlassPanel>
        ) : null}

        {results.length > 0 ? (
          <DataTable>
            <table>
              <thead className="border-b border-white/10 bg-white/4">
                <tr>
                  <th className="px-4 py-4 text-left">Candidate</th>
                  <th className="px-4 py-4 text-left">Drive</th>
                  <th className="px-4 py-4 text-left">Eligibility</th>
                  <th className="px-4 py-4 text-left">Result</th>
                  <th className="px-4 py-4 text-left">Voucher</th>
                  <th className="px-4 py-4 text-left">Completion certificate</th>
                  <th className="px-4 py-4 text-left">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {results.map((item) => (
                  <tr key={item.id} className="border-b border-white/6 last:border-b-0">
                    <td className="px-4 py-4">
                      <div>
                        <p className="font-medium text-white">{item.name}</p>
                        <p className="text-xs text-slate-400">
                          {item.emp_id} · {item.email}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-white">{item.drive_name}</p>
                      <p className="text-xs text-slate-400">{item.exam_track}</p>
                      <p className="text-xs text-slate-500">{item.exam_window_label ?? "Timeline not set"}</p>
                    </td>
                    <td className="px-4 py-4">{toTitleCase(item.eligibility?.decision ?? "pending")}</td>
                    <td className="px-4 py-4">
                      {item.assessment ? `${item.assessment.score} (${item.assessment.outcome})` : "Awaiting assessment"}
                    </td>
                    <td className="px-4 py-4">
                      {item.voucher ? (
                        <span>
                          {item.voucher.masked_code} · {toTitleCase(item.voucher.status)}
                        </span>
                      ) : (
                        "Not issued"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {(() => {
                        const uploadOpen = item.assessment?.outcome === "PASSED" && item.certificate_window_open;
                        const deadlineLabel =
                          item.certificate_days_remaining >= 0
                            ? `AI-guided deadline: upload by ${formatDate(item.certificate_submission_deadline)} (${item.certificate_days_remaining} days left)`
                            : `Deadline passed on ${formatDate(item.certificate_submission_deadline)}`;
                        const disabledReason =
                          item.assessment?.outcome !== "PASSED"
                            ? "Certificate upload unlocks after the candidate passes the assessment."
                            : !item.certificate_window_open
                              ? "The 90-day certificate update window has closed for this registration."
                              : undefined;

                        return (
                          <CompletionCertificateUpload
                            registrationId={item.id}
                            existingCertificate={item.completion_certificate}
                            canUpload={uploadOpen}
                            deadlineLabel={deadlineLabel}
                            disabledReason={disabledReason}
                          />
                        );
                      })()}
                    </td>
                    <td className="px-4 py-4">{formatDate(item.submitted_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTable>
        ) : null}
      </div>

      <div className="mt-8">
        <CopilotPanel
          title="Candidate support assistant"
          description="Ask the assistant to explain your status, voucher path, exam window, or the 90-day completion-certificate deadline using grounded BRD context."
          placeholder="Ask why a registration is pending, when the 90-day certificate deadline ends, or how voucher delivery works."
          mode="candidate"
          context={{
            module: "status",
            query,
            registrations: results.map((item) => ({
              candidate: item.name,
              certificate: item.exam_track,
              exam_window: item.exam_window_label,
              certificate_deadline: item.certificate_submission_deadline,
              days_remaining: item.certificate_days_remaining,
              eligible: item.eligibility?.decision,
              result: item.assessment?.outcome,
              voucher: item.voucher?.status,
            })),
          }}
          suggestedPrompts={[
            "What does pending approval mean for a candidate?",
            "Explain how voucher issuance works after passing.",
            "How should I ask for a reschedule?",
            "When is my 90-day certificate upload deadline and what should I do next?",
          ]}
        />
      </div>
    </main>
  );
}
