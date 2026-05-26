import { FolderTree } from "lucide-react";
import { CreateDriveForm, DraftActionCard } from "@/components/api-forms";
import { Badge, DataTable, GlassPanel, SectionHeading } from "@/components/ui";
import { getDrivesData } from "@/lib/api/operations";
import { ensureCapability, getCurrentRole } from "@/lib/auth";
import { hasRoleCapability } from "@/lib/types";
import { formatDate, toTitleCase } from "@/lib/utils";

export default async function DrivesPage() {
  await ensureCapability("manage_drives");
  const role = await getCurrentRole();
  const data = await getDrivesData();
  const canManageDrives = hasRoleCapability(role, "manage_drives");

  return (
    <main className="space-y-6">
      <SectionHeading
        eyebrow="Drive management"
        title="Create and govern certification campaigns"
        description="MAP drives follow a six-month cadence, with MAP3 positioned as the current active cycle for registrations, results, vouchers, and completion certificates."
      />

      <GlassPanel className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-sky-300">MAP cadence</p>
            <p className="mt-3 text-2xl font-semibold text-white">MAP1, MAP2, and the latest cycle MAP3</p>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
              Each Maverick Assessment Program cycle is planned for a six-month window. Historic cycles stay visible for audit and analytics, while the latest cycle remains open for new registrations.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="slate">MAP1</Badge>
            <Badge tone="slate">MAP2</Badge>
            <Badge tone="emerald">MAP3 latest</Badge>
          </div>
        </div>
      </GlassPanel>

      <div className="grid gap-4 md:grid-cols-3">
        <GlassPanel className="p-5">
          <p className="text-sm text-slate-300">Drive count</p>
          <p className="mt-3 text-3xl font-semibold text-white">{data.stats.drive_count}</p>
        </GlassPanel>
        <GlassPanel className="p-5">
          <p className="text-sm text-slate-300">Registrations under management</p>
          <p className="mt-3 text-3xl font-semibold text-white">{data.stats.registration_count}</p>
        </GlassPanel>
        <GlassPanel className="p-5">
          <p className="text-sm text-slate-300">Budget envelope</p>
          <p className="mt-3 text-3xl font-semibold text-white">
            {new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
              data.stats.budget_total,
            )}
          </p>
        </GlassPanel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <GlassPanel className="p-6">
          <SectionHeading
            title="Launch a new drive"
            description="The form provisions repository folders, follows the six-month MAP cadence, and makes the drive available to the public registration flow."
          />
          <CreateDriveForm
            role={role}
            disabled={!canManageDrives}
            disabledReason={!canManageDrives ? "Your current role is view-only for drive creation." : undefined}
          />
        </GlassPanel>

        <GlassPanel className="p-6">
          <SectionHeading
            title="Repository and drive inventory"
            description="Folder structures mirror the BRD convention for registrations, attendance, assessments, vouchers, and audit artifacts."
          />
          <div className="mt-6">
            <DataTable>
              <table>
                <thead className="border-b border-white/10 bg-white/4">
                  <tr>
                    <th className="px-4 py-4 text-left">Drive</th>
                    <th className="px-4 py-4 text-left">Status</th>
                    <th className="px-4 py-4 text-left">Volume</th>
                    <th className="px-4 py-4 text-left">Repository</th>
                  </tr>
                </thead>
                <tbody>
                  {data.drives.map((drive) => (
                    <tr key={drive.id} className="border-b border-white/6 align-top last:border-b-0">
                      <td className="px-4 py-4">
                        <p className="font-medium text-white">{drive.name}</p>
                        <p className="text-xs text-slate-400">
                          {formatDate(drive.start_date)} to {formatDate(drive.end_date)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={drive.status === "OPEN" ? "emerald" : drive.status === "DRAFT" ? "amber" : "slate"}>
                          {toTitleCase(drive.status)}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        {drive.registrations_count} regs / {drive.vouchers_count} vouchers
                      </td>
                      <td className="px-4 py-4">
                        <div className="max-w-xs space-y-2">
                          <div className="flex items-center gap-2 text-sky-200">
                            <FolderTree className="size-4" />
                            <span className="text-xs">{drive.repository_path ?? "Not provisioned"}</span>
                          </div>
                          <p className="text-xs text-slate-500">
                            01_Registrations, 02_Attendance, 03_Assessments, 04_Vouchers, 99_Audit
                          </p>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTable>
          </div>
        </GlassPanel>
      </div>

      <GlassPanel className="p-6">
        <SectionHeading
          title="Drive voucher allocations"
          description="Every drive carries certificate-specific voucher caps, so quotas like PCEP 50 and PCAP 20 are visible and auditable."
        />
        <div className="mt-6">
          <DataTable>
            <table>
              <thead className="border-b border-white/10 bg-white/4">
                <tr>
                  <th className="px-4 py-4 text-left">Drive</th>
                  <th className="px-4 py-4 text-left">Certificate</th>
                  <th className="px-4 py-4 text-left">Limit</th>
                  <th className="px-4 py-4 text-left">Issued</th>
                  <th className="px-4 py-4 text-left">Remaining</th>
                </tr>
              </thead>
              <tbody>
                {data.quota_summary.map((quota) => (
                  <tr key={quota.id} className="border-b border-white/6 last:border-b-0">
                    <td className="px-4 py-4">{quota.drive_name}</td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-white">{quota.certificate_code}</p>
                      <p className="text-xs text-slate-400">{quota.certificate_name}</p>
                    </td>
                    <td className="px-4 py-4">{quota.voucher_limit}</td>
                    <td className="px-4 py-4">{quota.vouchers_issued}</td>
                    <td className="px-4 py-4">
                      <Badge tone={quota.vouchers_remaining > 0 ? "emerald" : "rose"}>{quota.vouchers_remaining}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTable>
        </div>
      </GlassPanel>

      <DraftActionCard title="Coordinator drive summary" kind="coordinator_summary" role={role} />
    </main>
  );
}
