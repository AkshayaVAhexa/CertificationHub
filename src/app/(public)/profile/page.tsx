import Link from "next/link";
import { ArrowRight, BadgeCheck, BriefcaseBusiness, Mail, UserCircle2 } from "lucide-react";
import { LogoutButton } from "@/components/auth-widgets";
import { Badge, Button, GlassPanel, SectionHeading } from "@/components/ui";
import { getCurrentProfile } from "@/lib/auth";
import { isInternalRole, roleCapabilities, roleLabels } from "@/lib/types";

const nextStepConfig = {
  ADMIN: { href: "/dashboard", label: "Open command center", title: "Continue into the full operations journey" },
  COORDINATOR: { href: "/approvals", label: "Review approvals", title: "Continue into the coordinator workspace" },
  APPROVER: { href: "/approvals", label: "Open approval queue", title: "Continue into the approver workspace" },
  MAVERICK: { href: "/register", label: "Start certification journey", title: "Continue into the Maverick journey" },
} as const;

export default async function ProfilePage() {
  const profile = await getCurrentProfile();
  const nextStep = nextStepConfig[profile.role];
  const isInternal = isInternalRole(profile.role);

  return (
    <main className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
      <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <GlassPanel className="p-8">
          <Badge tone={profile.isLoggedIn ? "sky" : "amber"}>{profile.isLoggedIn ? "Signed in" : "Guest session"}</Badge>
          <div className="mt-6 flex items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-cyan-300 to-violet-400 text-xl font-semibold text-slate-950">
              {profile.initials}
            </div>
            <div>
              <h1 className="text-3xl font-semibold text-white">{profile.name}</h1>
              <p className="mt-2 text-sm text-slate-300">{profile.email}</p>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            <div className="rounded-3xl border border-white/10 bg-slate-950/30 p-4">
              <div className="flex items-center gap-3">
                <BriefcaseBusiness className="size-4 text-sky-300" />
                <div>
                  <p className="text-sm text-slate-400">Active role</p>
                  <p className="text-lg font-semibold text-white">{roleLabels[profile.role]}</p>
                </div>
              </div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-slate-950/30 p-4">
              <div className="flex items-center gap-3">
                <Mail className="size-4 text-violet-300" />
                <div>
                  <p className="text-sm text-slate-400">Contact email</p>
                  <p className="text-lg font-semibold text-white">{profile.email}</p>
                </div>
              </div>
            </div>
            <div className="rounded-3xl border border-white/10 bg-slate-950/30 p-4">
              <div className="flex items-center gap-3">
                <UserCircle2 className="size-4 text-emerald-300" />
                <div>
                  <p className="text-sm text-slate-400">Profile visibility</p>
                  <p className="text-lg font-semibold text-white">
                    {profile.isLoggedIn ? "Visible across the app" : "Visible as guest profile"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </GlassPanel>

        <div className="space-y-8">
          <GlassPanel className="p-8">
            <SectionHeading
              eyebrow="Access summary"
              title="What you can do in this workspace"
              description="Capabilities are derived from your current role and update immediately when the role changes."
            />
            <div className="mt-6 flex flex-wrap gap-3">
              {roleCapabilities[profile.role].map((capability) => (
                <Badge key={capability} tone="violet">
                  {capability.replaceAll("_", " ")}
                </Badge>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel className="p-8">
            <SectionHeading
              eyebrow="Next guided step"
              title={profile.isLoggedIn ? nextStep.title : "Create a personalized session"}
              description={
                profile.isLoggedIn
                  ? isInternal
                    ? "Your profile is active. Continue into the role-specific workspace, then branch into the modules you own."
                    : "Your profile is active. Continue into the certification flow, status tracker, and certificate catalog."
                  : "You can keep browsing as a guest, or log in to attach a visible identity to the experience."
              }
            />
            <div className="mt-6 flex flex-wrap gap-3">
              {profile.isLoggedIn ? (
                <>
                  <Button asChild>
                    <Link href={nextStep.href}>
                      {nextStep.label}
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/certificates">Browse certificates</Link>
                  </Button>
                  {!isInternal ? (
                    <Button asChild variant="ghost">
                      <Link href="/status">Track status</Link>
                    </Button>
                  ) : null}
                  <LogoutButton />
                </>
              ) : (
                <>
                  <Button asChild>
                    <Link href="/login">
                      Log in
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/register">Continue as guest</Link>
                  </Button>
                </>
              )}
            </div>
          </GlassPanel>

          <GlassPanel className="p-8">
            <div className="flex items-start gap-3">
              <BadgeCheck className="mt-1 size-5 text-sky-300" />
              <p className="text-sm leading-7 text-slate-300">
                This profile experience is intentionally lightweight for the hackathon build, but it gives the demo a clear
                signed-in story and a place to expand into real SSO or enterprise identity later.
              </p>
            </div>
          </GlassPanel>
        </div>
      </div>
    </main>
  );
}
