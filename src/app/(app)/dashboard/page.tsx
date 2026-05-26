import type { Route } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CopilotPanel } from "@/components/copilot-panel";
import { Badge, Button, DataTable, GlassPanel, SectionHeading, StatCard } from "@/components/ui";
import { getDashboardData } from "@/lib/api/dashboard";
import { getCurrentRole } from "@/lib/auth";
import { hasRoleCapability } from "@/lib/types";
import { formatDate, toTitleCase } from "@/lib/utils";

export default async function DashboardPage() {
  const role = await getCurrentRole();
  const data = await getDashboardData();
  const visibleGuidedSteps = data.guided_steps.filter((step) => {
    if (step.href === "/drives") {
      return hasRoleCapability(role, "manage_drives");
    }
    if (step.href === "/approvals") {
      return hasRoleCapability(role, "review_approvals");
    }
    if (step.href === "/results") {
      return hasRoleCapability(role, "import_results");
    }
    if (step.href === "/vouchers") {
      return hasRoleCapability(role, "issue_vouchers");
    }
    if (step.href === "/analytics") {
      return hasRoleCapability(role, "view_analytics");
    }
    return true;
  });

  return (
    <main className="space-y-6">
      <SectionHeading
        eyebrow="Overview"
        title="Certification operations at a glance"
        description="A central, SLA-minded dashboard for the entire drive lifecycle with guided operational next steps."
      />

      <div className="grid gap-4 xl:grid-cols-5">
        <StatCard label="Active drives" value={data.stats.active_drives} detail="Currently open drive windows." />
        <StatCard label="Registrations" value={data.stats.registrations} detail="Candidate records across all drives." />
        <StatCard label="Pass rate" value={`${data.stats.pass_rate}%`} detail="Live pass trend from recorded results." />
        <StatCard label="Issued vouchers" value={data.stats.issued_count} detail="Secure voucher deliveries in-flight." />
        <StatCard label="Redeemed" value={data.stats.redeem_count} detail="Confirmed voucher utilization to date." />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <GlassPanel className="p-6">
          <SectionHeading
            title="Next guided steps"
            description="The system highlights the next actions relevant to your current role so no drive stalls between stages."
          />
          <div className="mt-6 grid gap-4">
            {visibleGuidedSteps.map((step) => (
              <div key={step.title} className="rounded-3xl border border-white/10 bg-slate-950/35 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <Badge tone={step.tone as "amber" | "emerald" | "sky" | "violet"}>{step.cta}</Badge>
                    <h3 className="mt-4 text-lg font-semibold text-white">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-400">{step.description}</p>
                  </div>
                  <Button asChild>
                    <Link href={step.href as Route}>
                      Open
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </GlassPanel>

        <GlassPanel className="p-6">
          <SectionHeading
            title="Drive posture"
            description="Use this board to understand capacity, status, and voucher readiness per drive."
          />
          <div className="mt-6 space-y-4">
            {data.drives.map((drive) => (
              <div key={drive.id} className="rounded-3xl border border-white/10 bg-slate-950/35 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-white">{drive.name}</p>
                    <p className="mt-1 text-sm text-slate-400">
                      {drive.registrations_count} registrations · {drive.vouchers_count} vouchers
                    </p>
                  </div>
                  <Badge tone={drive.status === "OPEN" ? "emerald" : drive.status === "DRAFT" ? "amber" : "slate"}>
                    {toTitleCase(drive.status)}
                  </Badge>
                </div>
                <p className="mt-4 text-sm text-slate-400">
                  Guided next step: {drive.status === "DRAFT" ? "publish and start registrations" : "continue orchestration"}
                </p>
              </div>
            ))}
          </div>
        </GlassPanel>
      </div>

      <CopilotPanel
        title="Operations copilot"
        description="Ask grounded questions over live drive data, approval queues, voucher posture, and the indexed BRD to get next-best actions."
        placeholder="Ask which drives are at SLA risk, why candidates were rejected, or what to do next."
        mode="ops"
        role={role}
        context={{ module: "dashboard", stats: data.stats }}
        suggestedPrompts={[
          "Which drives are most at risk right now?",
          "Summarize the highest priority approvals to clear next.",
          "What voucher actions should coordinators take today?",
        ]}
      />

      <GlassPanel className="p-6">
        <SectionHeading
          title="Recent audit trail"
          description="Immutable activity feed across key actions, aligned with the BRD audit expectations."
        />
        <div className="mt-6">
          <DataTable>
            <table>
              <thead className="border-b border-white/10 bg-white/4">
                <tr>
                  <th className="px-4 py-4 text-left">When</th>
                  <th className="px-4 py-4 text-left">Entity</th>
                  <th className="px-4 py-4 text-left">Action</th>
                  <th className="px-4 py-4 text-left">Actor</th>
                </tr>
              </thead>
              <tbody>
                {data.audit_events.map((event) => (
                  <tr key={event.id} className="border-b border-white/6 last:border-b-0">
                    <td className="px-4 py-4">{formatDate(event.timestamp, "dd MMM, hh:mm a")}</td>
                    <td className="px-4 py-4">{event.entity}</td>
                    <td className="px-4 py-4">{toTitleCase(event.action)}</td>
                    <td className="px-4 py-4">{event.actor_display}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTable>
        </div>
      </GlassPanel>
    </main>
  );
}
