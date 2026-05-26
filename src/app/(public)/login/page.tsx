import type { Route } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck, UserCircle2 } from "lucide-react";
import { LoginForm } from "@/components/auth-widgets";
import { Badge, Button, GlassPanel, SectionHeading } from "@/components/ui";
import { getCurrentProfile } from "@/lib/auth";
import { roleLabels } from "@/lib/types";

type LoginPageProps = {
  searchParams: Promise<{
    returnTo?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const profile = await getCurrentProfile();
  const returnTo = params.returnTo?.startsWith("/") ? params.returnTo : "/profile";

  return (
    <main className="mx-auto max-w-7xl px-6 py-10 lg:px-10">
      <div className="grid gap-8 lg:grid-cols-[0.92fr_1.08fr]">
        <GlassPanel className="p-8">
          <Badge tone="sky">Workspace access</Badge>
          <SectionHeading
            title="Log in to personalize your Maverick workspace"
            description="Create a lightweight demo session so the app can show your profile, selected role, and a more realistic hackathon experience."
          />
          <div className="mt-8 space-y-4 text-sm leading-7 text-slate-300">
            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-slate-950/30 p-4">
              <UserCircle2 className="mt-1 size-4 text-sky-300" />
              <p>Your profile becomes visible across the landing page, operations console, and profile screen.</p>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-slate-950/30 p-4">
              <ShieldCheck className="mt-1 size-4 text-violet-300" />
              <p>This is a demo login for the hackathon build, not a production identity provider integration.</p>
            </div>
          </div>

          {profile.isLoggedIn ? (
            <div className="mt-8 rounded-3xl border border-emerald-400/20 bg-emerald-400/10 p-5">
              <p className="text-sm font-medium text-emerald-200">Current session detected</p>
              <p className="mt-2 text-xl font-semibold text-white">{profile.name}</p>
              <p className="mt-1 text-sm text-slate-300">
                {profile.email} · {roleLabels[profile.role]}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/profile">
                    Open profile
                    <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link href={returnTo as Route}>Continue to requested page</Link>
                </Button>
              </div>
            </div>
          ) : null}
        </GlassPanel>

        <GlassPanel className="p-8">
          <SectionHeading
            eyebrow="Demo login"
            title="Set your name, email, and role"
            description="Your role still controls the guided operations experience, while your profile gives the UI a visible signed-in identity."
          />
          <div className="mt-6">
            <LoginForm returnTo={returnTo} />
          </div>
        </GlassPanel>
      </div>
    </main>
  );
}
