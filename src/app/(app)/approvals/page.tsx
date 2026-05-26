import { ApprovalActions, DraftActionCard } from "@/components/api-forms";
import { Badge, DataTable, GlassPanel, SectionHeading } from "@/components/ui";
import { getApprovalsData } from "@/lib/api/operations";
import { ensureCapability, getCurrentRole } from "@/lib/auth";
import { hasRoleCapability } from "@/lib/types";
import { formatDate, toTitleCase } from "@/lib/utils";

export default async function ApprovalsPage() {
  await ensureCapability("review_approvals");
  const role = await getCurrentRole();
  const data = await getApprovalsData();
  const canReviewApprovals = hasRoleCapability(role, "review_approvals");

  return (
    <main className="space-y-6">
      <SectionHeading
        eyebrow="Eligibility and approvals"
        title="Clear the queue before candidates lose momentum"
        description="This workflow handles the BRD requirement for 1-2 level approvals after rules evaluation."
      />

      <GlassPanel className="p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-400">Guided next step</p>
            <p className="text-xl font-semibold text-white">
              Review the oldest pending candidates first to protect approval SLA.
            </p>
          </div>
          <Badge tone={data.pending.length > 0 ? "amber" : "emerald"}>
            {data.pending.length} pending decisions
          </Badge>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6">
        <SectionHeading
          title="Pending approval queue"
          description="Rules have already validated eligibility signals. Approvers only need to resolve the last decision."
        />
        <div className="mt-6">
          <DataTable>
            <table>
              <thead className="border-b border-white/10 bg-white/4">
                <tr>
                  <th className="px-4 py-4 text-left">Candidate</th>
                  <th className="px-4 py-4 text-left">Drive</th>
                  <th className="px-4 py-4 text-left">Certification details</th>
                  <th className="px-4 py-4 text-left">Criteria snapshot</th>
                  <th className="px-4 py-4 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.pending.map((item) => {
                  const criteria = item.eligibility?.criteria as Record<string, boolean>;

                  return (
                    <tr key={item.id} className="border-b border-white/6 align-top last:border-b-0">
                      <td className="px-4 py-4">
                        <p className="font-medium text-white">{item.name}</p>
                        <p className="text-xs text-slate-400">
                          {item.emp_id} · {item.email} · submitted {formatDate(item.submitted_at)}
                        </p>
                      </td>
                      <td className="px-4 py-4">{item.drive_name}</td>
                      <td className="px-4 py-4">
                        <div>
                          <p className="font-medium text-white">{item.exam_track}</p>
                          <p className="text-xs text-slate-400">{item.exam_window_label ?? "Timeline not set"}</p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex max-w-sm flex-wrap gap-2">
                          {Object.entries(criteria).map(([key, value]) => (
                            <Badge key={key} tone={value ? "emerald" : "rose"}>
                              {key.replace(/([A-Z])/g, " $1").trim()}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <ApprovalActions
                          registrationId={item.id}
                          role={role}
                          disabled={!canReviewApprovals}
                          disabledReason={!canReviewApprovals ? "Your current role cannot approve or reject candidates." : undefined}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </DataTable>
        </div>
      </GlassPanel>

      <GlassPanel className="p-6">
        <SectionHeading
          title="Recent approval outcomes"
          description="Completed decisions stay visible for transparency, coaching, and audit support."
        />
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.recent_decisions.map((item) => (
            <div key={item.id} className="rounded-3xl border border-white/10 bg-slate-950/35 p-5">
              <Badge tone={item.decision === "APPROVED" ? "emerald" : "rose"}>{toTitleCase(item.decision)}</Badge>
              <p className="mt-4 text-lg font-semibold text-white">{item.registration_name}</p>
              <p className="mt-1 text-sm text-slate-400">{item.drive_name}</p>
              <p className="mt-4 text-sm text-slate-300">{item.reason ?? "Decision recorded without note."}</p>
            </div>
          ))}
        </div>
      </GlassPanel>

      {data.pending[0] ? (
        <DraftActionCard
          title="AI eligibility rationale"
          kind="eligibility_rationale"
          role={role}
          registrationId={data.pending[0].id}
        />
      ) : null}
    </main>
  );
}
