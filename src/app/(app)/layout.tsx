import type { Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, CheckSquare, ClipboardList, LayoutDashboard, Shield, Ticket } from "lucide-react";
import { LogoutButton, ProfilePill } from "@/components/auth-widgets";
import { RoleSwitcher } from "@/components/role-switcher";
import { Badge, GlassPanel } from "@/components/ui";
import { getCurrentProfile, getCurrentRole } from "@/lib/auth";
import { hasRoleCapability, isInternalRole, roleCapabilities, roleLabels } from "@/lib/types";

const navItems: Array<{ href: Route; label: string; icon: typeof LayoutDashboard; capability?: string }> = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/drives", label: "Drives", icon: ClipboardList, capability: "manage_drives" },
  { href: "/approvals", label: "Approvals", icon: CheckSquare, capability: "review_approvals" },
  { href: "/results", label: "Results", icon: Shield, capability: "import_results" },
  { href: "/vouchers", label: "Vouchers", icon: Ticket, capability: "issue_vouchers" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, capability: "view_analytics" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [role, profile] = await Promise.all([getCurrentRole(), getCurrentProfile()]);
  if (!isInternalRole(role)) {
    redirect(profile.isLoggedIn ? "/action" : "/login?returnTo=/dashboard");
  }
  const visibleNavItems = navItems.filter((item) => !item.capability || hasRoleCapability(role, item.capability));

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl gap-6 px-6 py-6 lg:px-10">
      <aside className="hidden w-80 shrink-0 lg:block">
        <GlassPanel className="sticky top-6 p-6">
          <Link href="/" className="inline-flex">
            <Badge tone="sky">Operations console</Badge>
          </Link>
          <h1 className="mt-5 text-2xl font-semibold text-white">Maverick command center</h1>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            Guided orchestration across drive setup, approvals, result capture, secure voucher issuance,
            and leadership reporting.
          </p>

          <nav className="mt-8 space-y-2">
            {visibleNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-2xl border border-white/8 bg-slate-950/30 px-4 py-3 text-sm text-slate-200 transition hover:border-sky-400/30 hover:bg-sky-400/8"
              >
                <item.icon className="size-4 text-sky-300" />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-8 rounded-3xl border border-white/10 bg-slate-950/35 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">Active role</p>
            <p className="mt-2 text-xl font-semibold text-white">{roleLabels[role]}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {roleCapabilities[role].map((capability) => (
                <Badge key={capability} tone="violet">
                  {capability.replaceAll("_", " ")}
                </Badge>
              ))}
            </div>
          </div>
        </GlassPanel>
      </aside>

      <div className="flex-1">
        <GlassPanel className="mb-6 flex flex-col gap-4 p-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm text-slate-400">Guided next step</p>
            <p className="text-lg font-semibold text-white">
              Work left to right: approvals, then results, then vouchers, then analytics.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ProfilePill profile={profile} />
            {profile.isLoggedIn ? <LogoutButton /> : null}
            <RoleSwitcher role={role} returnTo="/dashboard" />
          </div>
        </GlassPanel>

        {children}
      </div>
    </div>
  );
}
