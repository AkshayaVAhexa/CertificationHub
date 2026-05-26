import type { Route } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, LayoutDashboard, MailCheck, ShieldCheck } from "lucide-react";
import { ProfilePill } from "@/components/auth-widgets";
import { Badge, Button, GlassPanel, SectionHeading, StatCard } from "@/components/ui";
import { getCurrentProfile } from "@/lib/auth";
import { getHomeData } from "@/lib/api/dashboard";
import { isInternalRole } from "@/lib/types";

const appName = process.env.NEXT_PUBLIC_APP_NAME || "Maverick Certification Hub";
const heroTitle =
  process.env.NEXT_PUBLIC_HERO_TITLE ||
  "An award-ready GenAI command center for certification drives, copilots, vouchers, and ROI.";
const heroDescription =
  process.env.NEXT_PUBLIC_APP_DESCRIPTION ||
  "Maverick Certification Hub combines a premium workflow console with Python-backed copilots, policy-grounded RAG, agentic drafting, secure voucher orchestration, and leadership analytics.";

export default async function HomePage() {
  const [data, profile] = await Promise.all([getHomeData(), getCurrentProfile()]);
  const showOperations = profile.isLoggedIn && isInternalRole(profile.role);
  const nextStepCards = [
    {
      title: "Candidate journey",
      detail: "Open the registration flow, submit details, then verify your status in the portal.",
      href: "/register",
    },
    {
      title: "Certificate catalog",
      detail: "Browse supported certifications and jump to the official provider page for each track.",
      href: "/certificates",
    },
    ...(showOperations
      ? [
          {
            title: "Operations command center",
            detail: "Review approvals, import results, issue vouchers, and keep SLAs healthy.",
            href: "/dashboard",
          },
          {
            title: "Leadership view",
            detail: "Use the analytics board to track pass rates, utilization, and ROI across drives.",
            href: "/analytics",
          },
        ]
      : [
          {
            title: "Track my certification",
            detail: "Use the candidate tracker to monitor approval, assessment, voucher, and certificate status.",
            href: "/status",
          },
        ]),
  ];

  return (
    <main className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-10 lg:px-10">
      <header className="flex items-center justify-between">
        <div>
          <Badge tone="sky">{appName}</Badge>
        </div>
        <div className="flex items-center gap-3">
          <ProfilePill profile={profile} />
          <Button asChild variant="ghost">
            <Link href="/certificates">Certificates</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/status">Status lookup</Link>
          </Button>
          {showOperations ? (
            <Button asChild variant="secondary">
              <Link href="/dashboard">Operations console</Link>
            </Button>
          ) : null}
        </div>
      </header>

      <section className="mt-10 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <GlassPanel className="overflow-hidden p-8 lg:p-10">
          <div className="max-w-2xl space-y-6">
            <Badge tone="violet">GenAI hackathon build</Badge>
            <div className="space-y-4">
              <h1 className="text-5xl font-semibold tracking-tight text-white">
                {heroTitle}
              </h1>
              <p className="max-w-xl text-lg leading-8 text-slate-300">
                {heroDescription}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/register">
                  Start registration
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/certificates">Browse certificates</Link>
              </Button>
              {showOperations ? (
                <Button asChild variant="secondary">
                  <Link href="/dashboard">Launch operations console</Link>
                </Button>
              ) : (
                <Button asChild variant="secondary">
                  <Link href="/status">Track my journey</Link>
                </Button>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: MailCheck,
                  title: "Agentic communications",
                  detail: "AI-assisted acknowledgements, summaries, and voucher communications with human review.",
                },
                {
                  icon: ShieldCheck,
                  title: "Secure voucher control",
                  detail: "Encrypted codes, masked UI, tokenized access, and duplicate prevention.",
                },
                {
                  icon: BadgeCheck,
                  title: "Grounded policy intelligence",
                  detail: "RAG-backed answers over the BRD and future policy artifacts for candidates and coordinators.",
                },
                {
                  icon: LayoutDashboard,
                  title: "Ops and leadership copilots",
                  detail: "Ask natural-language questions about drive risk, approvals, utilization, and next actions.",
                },
              ].map((item) => (
                <div key={item.title} className="rounded-3xl border border-white/8 bg-slate-950/30 p-4">
                  <item.icon className="size-5 text-sky-300" />
                  <h3 className="mt-4 font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </GlassPanel>

        <div className="grid gap-4">
          <StatCard label="Active drives" value={data.drive_count} detail="Configured certification campaigns." />
          <StatCard
            label="Registrations tracked"
            value={data.registrations}
            detail="Candidate records already available in the seeded environment."
          />
          <StatCard
            label="Vouchers issued"
            value={data.issued_vouchers}
            detail="Secure voucher workflows already populated for demo and validation."
          />
          <StatCard
            label="Approval queue"
            value={data.approval_queue}
            detail="Pending eligibility decisions that need guided next actions."
          />
        </div>
      </section>

      <section className="mt-10">
        <SectionHeading
          eyebrow="Next guided step"
          title="Choose the lane you want to drive forward"
          description="The app is structured so candidates and operations teams can each start with the fastest high-value action."
        />
        <div className={`mt-6 grid gap-4 ${showOperations ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3"}`}>
          {nextStepCards.map((item) => (
            <GlassPanel key={item.title} className="p-6">
              <h3 className="text-xl font-semibold text-white">{item.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-400">{item.detail}</p>
              <Button asChild className="mt-5">
                <Link href={item.href as Route}>
                  Open module
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
            </GlassPanel>
          ))}
        </div>
      </section>
    </main>
  );
}
