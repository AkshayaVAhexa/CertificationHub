import { DraftActionCard, ResultCaptureForm } from "@/components/api-forms";
import { Badge, DataTable, GlassPanel, SectionHeading } from "@/components/ui";
import { getResultsData } from "@/lib/api/operations";
import { ensureCapability, getCurrentRole } from "@/lib/auth";
import { hasRoleCapability } from "@/lib/types";
import { formatDate, toTitleCase } from "@/lib/utils";

export default async function ResultsPage() {
  await ensureCapability("import_results");
  const role = await getCurrentRole();
  const data = await getResultsData();
  const canImportResults = hasRoleCapability(role, "import_results");

  return (
    <main className="space-y-6">
      <SectionHeading
        eyebrow="Assessment capture"
        title="Import results and move passing candidates toward vouchers"
        description="Result capture validates thresholds, updates candidate status, and triggers the next guided action."
      />

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <GlassPanel className="p-6">
          <SectionHeading
            title="Capture result evidence"
            description="Use this intake form to record results from CSV, vendor reports, or manual score capture."
          />
          <ResultCaptureForm
            role={role}
            options={data.ready_candidates.map((candidate) => ({
              id: candidate.id,
              label: `${candidate.name} · ${candidate.drive_name}`,
            }))}
            disabled={!canImportResults}
            disabledReason={!canImportResults ? "Your current role cannot capture assessment results." : undefined}
          />
        </GlassPanel>

        <GlassPanel className="p-6">
          <SectionHeading
            title="Recently captured results"
            description="This board makes it clear which candidates passed, failed, and are ready for voucher allocation."
          />
          <div className="mt-6">
            <DataTable>
              <table>
                <thead className="border-b border-white/10 bg-white/4">
                  <tr>
                    <th className="px-4 py-4 text-left">Candidate</th>
                    <th className="px-4 py-4 text-left">Drive</th>
                    <th className="px-4 py-4 text-left">Score</th>
                    <th className="px-4 py-4 text-left">Outcome</th>
                    <th className="px-4 py-4 text-left">Captured</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_results.map((result) => (
                    <tr key={result.id} className="border-b border-white/6 last:border-b-0">
                      <td className="px-4 py-4">
                        <p className="font-medium text-white">{result.candidate_name}</p>
                        <p className="text-xs text-slate-400">{result.candidate_email}</p>
                      </td>
                      <td className="px-4 py-4">{result.drive_name}</td>
                      <td className="px-4 py-4">{result.score}</td>
                      <td className="px-4 py-4">
                        <Badge tone={result.outcome === "PASSED" ? "emerald" : "rose"}>
                          {toTitleCase(result.outcome)}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">{formatDate(result.assessment_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTable>
          </div>
        </GlassPanel>
      </div>

      {data.recent_results[0] ? (
        <DraftActionCard
          title="AI result summary"
          kind="result_summary"
          role={role}
          registrationId={data.recent_results[0].registration_id}
        />
      ) : null}
    </main>
  );
}
