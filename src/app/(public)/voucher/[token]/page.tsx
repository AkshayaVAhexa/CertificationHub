import { ShieldCheck, TicketCheck } from "lucide-react";
import { RedeemVoucherButton } from "@/components/api-forms";
import { Badge, Button, GlassPanel, SectionHeading } from "@/components/ui";
import { getVoucherClaim } from "@/lib/api/operations";
import { formatDate } from "@/lib/utils";

export default async function VoucherClaimPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ redeemed?: string }>;
}) {
  const resolvedParams = await params;
  await searchParams;
  const voucher = await getVoucherClaim(resolvedParams.token).catch(() => null);

  if (!voucher) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <GlassPanel className="p-10 text-center">
          <p className="text-2xl font-semibold text-white">Voucher link is invalid.</p>
          <p className="mt-3 text-sm text-slate-400">
            The secure token could not be matched. Please contact the certification operations team.
          </p>
        </GlassPanel>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <GlassPanel className="p-8 lg:p-10">
        <Badge tone="emerald">Secure voucher delivery</Badge>
        <SectionHeading
          title={`Voucher for ${voucher.candidate_name ?? "candidate"}`}
          description="This one-time tokenized view represents the secure delivery mechanism required by the BRD."
        />

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-emerald-400/20 bg-emerald-400/10 p-6">
            <ShieldCheck className="size-5 text-emerald-300" />
            <p className="mt-4 text-sm font-medium uppercase tracking-[0.3em] text-emerald-100/80">Voucher code</p>
            <p className="mt-3 text-3xl font-semibold tracking-[0.12em] text-white">{voucher.clear_code}</p>
            <p className="mt-3 text-sm text-emerald-50/80">
              Internal consoles and emails only expose the masked code. The full code is revealed here only
              through a secure tokenized route.
            </p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-slate-950/35 p-6">
            <TicketCheck className="size-5 text-sky-300" />
            <dl className="mt-4 space-y-4 text-sm text-slate-300">
              <div className="flex justify-between gap-4">
                <dt>Masked code</dt>
                <dd>{voucher.masked_code}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Drive</dt>
                <dd>{voucher.drive_name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Expiry</dt>
                <dd>{formatDate(voucher.expiry_date)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Status</dt>
                <dd>{voucher.status}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-slate-950/35 px-5 py-4">
          <p className="max-w-2xl text-sm text-slate-400">
            Next guided step: complete your exam booking using this voucher and then mark it redeemed so
            utilization dashboards remain accurate.
          </p>
          <RedeemVoucherButton token={resolvedParams.token} disabled={voucher.status === "REDEEMED"} />
        </div>
      </GlassPanel>
    </main>
  );
}
