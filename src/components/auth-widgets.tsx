"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, LogIn, LogOut, UserCircle2 } from "lucide-react";
import { Button, Field, Input, Select } from "@/components/ui";
import { sessionCookieNames, type SessionProfile } from "@/lib/session";
import { roleLabels, type AppRole } from "@/lib/types";

function writeCookie(name: string, value: string, maxAgeSeconds = 60 * 60 * 24 * 14) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
}

function clearCookie(name: string) {
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

export function LoginForm({
  defaultRole = "MAVERICK",
  returnTo = "/profile",
}: {
  defaultRole?: AppRole;
  returnTo?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  function safeReturnTo(path: string): Route {
    return (path.startsWith("/") ? path : "/profile") as Route;
  }

  async function handleSubmit(formData: FormData) {
    setPending(true);
    setMessage("");
    setError(false);

    try {
      const name = String(formData.get("name") || "").trim();
      const email = String(formData.get("email") || "").trim();
      const role = String(formData.get("role") || defaultRole) as AppRole;

      if (!name || !email) {
        throw new Error("Name and email are required to create your session.");
      }

      writeCookie(sessionCookieNames.profileName, name);
      writeCookie(sessionCookieNames.profileEmail, email);
      writeCookie(sessionCookieNames.profileRole, role);
      writeCookie(sessionCookieNames.role, role);

      setMessage("Session created. Redirecting to your profile...");
      router.push(safeReturnTo(returnTo));
      router.refresh();
    } catch (submissionError) {
      setError(true);
      setMessage(submissionError instanceof Error ? submissionError.message : "Login failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit(new FormData(event.currentTarget));
      }}
      className="grid gap-4"
    >
      <Field label="Full name">
        <Input name="name" placeholder="Avery Johnson" required />
      </Field>
      <Field label="Email">
        <Input name="email" type="email" placeholder="avery.johnson@hexaware.com" required />
      </Field>
      <Field label="Role">
        <Select name="role" defaultValue={defaultRole}>
          <option value="ADMIN">Admin</option>
          <option value="COORDINATOR">Coordinator</option>
          <option value="APPROVER">Approver</option>
          <option value="MAVERICK">Maverick</option>
        </Select>
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/10 bg-slate-950/30 px-5 py-4">
        <div>
          <p className="max-w-lg text-sm text-slate-400">
            This is a demo login for the hackathon build. It personalizes the workspace, profile, and role-aware actions.
          </p>
          {message ? <p className={`mt-2 text-sm ${error ? "text-rose-300" : "text-emerald-300"}`}>{message}</p> : null}
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <LogIn className="mr-2 size-4" />}
          Log in
        </Button>
      </div>
    </form>
  );
}

export function LogoutButton({ redirectTo = "/" }: { redirectTo?: Route | string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  function handleLogout() {
    setPending(true);
    clearCookie(sessionCookieNames.profileName);
    clearCookie(sessionCookieNames.profileEmail);
    clearCookie(sessionCookieNames.profileRole);
    clearCookie(sessionCookieNames.role);
    router.push(redirectTo as Route);
    router.refresh();
  }

  return (
    <Button type="button" variant="ghost" disabled={pending} onClick={handleLogout}>
      {pending ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <LogOut className="mr-2 size-4" />}
      Sign out
    </Button>
  );
}

export function ProfilePill({ profile }: { profile: SessionProfile }) {
  const pathname = usePathname();
  const returnTo = pathname && pathname !== "/profile" ? `?returnTo=${encodeURIComponent(pathname)}` : "";

  if (!profile.isLoggedIn) {
    return (
      <Button asChild variant="secondary">
        <Link href={`/login${returnTo}` as Route}>
          <LogIn className="mr-2 size-4" />
          Log in
        </Link>
      </Button>
    );
  }

  return (
    <Link
      href="/profile"
      className="flex min-w-0 items-center gap-3 rounded-full border border-white/10 bg-slate-950/35 px-3 py-2 transition hover:border-sky-400/30 hover:bg-slate-950/50"
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 via-cyan-300 to-violet-400 text-sm font-semibold text-slate-950">
        {profile.initials}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">{profile.name}</p>
        <p className="truncate text-xs text-slate-400">
          {profile.email} · {roleLabels[profile.role]}
        </p>
      </div>
      <UserCircle2 className="size-4 shrink-0 text-sky-300" />
    </Link>
  );
}
