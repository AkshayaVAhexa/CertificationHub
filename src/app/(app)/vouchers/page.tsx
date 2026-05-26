import { DraftActionCard, IssueVoucherButton, ReminderButton } from "@/components/api-forms";
import { Badge, DataTable, GlassPanel, SectionHeading } from "@/components/ui";
import { getVouchersData } from "@/lib/api/operations";
import { ensureCapability, getCurrentRole } from "@/lib/auth";
import { hasRoleCapability } from "@/lib/types";
import { formatDate, toTitleCase } from "@/lib/utils";

export default async function VouchersPage() {
  await ensureCapability("issue_vouchers");
  const role = await getCurrentRole();
  const data = await getVouchersData();
  const canIssueVouchers = hasRoleCapability(role, "issue_vouchers");
  const quotaByDriveAndCode = new Map(
    data.quota_summary.map((item) => [`${item.drive_id}:${item.certificate_code}`, item] as const),
  );

  return (
    <main className="space-y-6">
      <SectionHeading
        eyebrow="Voucher orchestration"
        title="Prevent duplicates and keep secure delivery moving"
        description="The voucher module enforces certificate-specific limits per drive, allocates only one code per eligible pass candidate, and exposes a tokenized delivery link."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {data.counts.map((item) => (
          <GlassPanel key={item.status} className="p-5">
            <p className="text-sm text-slate-300">{toTitleCase(item.status)}</p>
            <p className="mt-3 text-3xl font-semibold text-white">{item._count}</p>
          </GlassPanel>
        ))}
      </div>

      <GlassPanel className="p-6">
        <SectionHeading
          title="Certificate voucher quotas"
          description="Each drive carries certificate-specific voucher limits. Issuance stops automatically when a certificate quota is exhausted."
        />
        <div className="mt-6">
          <DataTable>
            <table>
              <thead className="border-b border-white/10 bg-white/4">
                <tr>
                  <th className="px-4 py-4 text-left">Drive</th>
                  <th className="px-4 py-4 text-left">Certificate</th>
                  <th className="px-4 py-4 text-left">Vendor</th>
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
                    <td className="px-4 py-4 text-sm text-slate-300">{quota.vendor}</td>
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

      <GlassPanel className="p-6">
        <SectionHeading
          title="Ready for issuance"
          description="Candidates listed here have passed and cleared eligibility, but do not yet have a voucher."
        />
        <div className="mt-6 grid gap-4">
          {data.eligible_passes.map((candidate) => {
            const certificateCode = candidate.exam_track.split(" - ")[0].trim().toUpperCase();
            const quota = quotaByDriveAndCode.get(`${candidate.drive_id}:${certificateCode}`);
            const quotaBlocked = !quota || quota.vouchers_remaining <= 0;
            const disabledReason = !canIssueVouchers
              ? "Your current role cannot issue vouchers."
              : quotaBlocked
                ? `${certificateCode} quota is exhausted for this drive.`
                : undefined;

            return (
              <div key={candidate.id} className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-slate-950/35 p-5 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-lg font-semibold text-white">{candidate.name}</p>
                  <p className="mt-1 text-sm text-slate-400">
                    {candidate.drive_name} · {candidate.exam_track} · status {toTitleCase(candidate.status)}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    Next guided step: allocate a voucher now to maintain the post-result SLA.
                  </p>
                  {quota ? (
                    <p className="mt-2 text-xs text-slate-400">
                      Quota: {quota.certificate_code} issued {quota.vouchers_issued} / {quota.voucher_limit}, remaining {quota.vouchers_remaining}
                    </p>
                  ) : null}
                </div>
                <IssueVoucherButton
                  registrationId={candidate.id}
                  role={role}
                  disabled={!canIssueVouchers || quotaBlocked}
                  disabledReason={disabledReason}
                />
              </div>
            );
          })}
        </div>
      </GlassPanel>

      <GlassPanel className="p-6">
        <SectionHeading
          title="Voucher pool and utilization"
          description="Issued vouchers, secure links, reminder cadence, and redemption states are all visible here."
        />
        <div className="mt-6">
          <DataTable>
            <table>
              <thead className="border-b border-white/10 bg-white/4">
                <tr>
                  <th className="px-4 py-4 text-left">Voucher</th>
                  <th className="px-4 py-4 text-left">Drive</th>
                  <th className="px-4 py-4 text-left">Candidate</th>
                  <th className="px-4 py-4 text-left">Status</th>
                  <th className="px-4 py-4 text-left">Secure link</th>
                  <th className="px-4 py-4 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.vouchers.map((voucher) => (
                  <tr key={voucher.id} className="border-b border-white/6 align-top last:border-b-0">
                    <td className="px-4 py-4">
                      <p className="font-medium text-white">{voucher.masked_code}</p>
                      <p className="text-xs text-slate-400">
                        {voucher.vendor} · expires {formatDate(voucher.expiry_date)}
                      </p>
                    </td>
                    <td className="px-4 py-4">{voucher.drive_name}</td>
                    <td className="px-4 py-4">
                      {voucher.candidate_name ? (
                        <div>
                          <p className="font-medium text-white">{voucher.candidate_name}</p>
                          <p className="text-xs text-slate-400">{voucher.assigned_to_email}</p>
                        </div>
                      ) : (
                        "Unassigned"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <Badge
                        tone={
                          voucher.status === "AVAILABLE"
                            ? "slate"
                            : voucher.status === "REDEEMED"
                              ? "emerald"
                              : "violet"
                        }
                      >
                        {toTitleCase(voucher.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-4">
                      {voucher.delivery_token ? (
                        <a className="text-sky-300 underline-offset-4 hover:underline" href={`/voucher/${voucher.delivery_token}`}>
                          /voucher/{voucher.delivery_token}
                        </a>
                      ) : (
                        "Generated on issue"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {voucher.delivery_token ? (
                        <ReminderButton
                          voucherId={voucher.id}
                          role={role}
                          disabled={!canIssueVouchers}
                          disabledReason={!canIssueVouchers ? "Your current role cannot send voucher reminders." : undefined}
                        />
                      ) : (
                        "Awaiting assignment"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTable>
        </div>
      </GlassPanel>

      {data.vouchers[0] ? (
        <DraftActionCard
          title="AI voucher communication"
          kind="voucher_communication"
          role={role}
          voucherId={data.vouchers[0].id}
        />
      ) : null}
    </main>
  );
}
