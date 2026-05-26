import { Role } from "@prisma/client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { buildSessionProfile, decodeCookieValue, normalizeRole, sessionCookieNames } from "@/lib/session";
import { roleCapabilities, type AppRole } from "@/lib/types";

export async function getCurrentRole(): Promise<AppRole> {
  const store = await cookies();
  const cookieValue = store.get(sessionCookieNames.role)?.value ?? store.get(sessionCookieNames.profileRole)?.value;
  return normalizeRole(cookieValue);
}

export async function setCurrentRole(role: AppRole) {
  const store = await cookies();
  store.set(sessionCookieNames.role, role, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
}

export async function getCurrentProfile() {
  const store = await cookies();
  const role = await getCurrentRole();

  return buildSessionProfile({
    name: decodeCookieValue(store.get(sessionCookieNames.profileName)?.value),
    email: decodeCookieValue(store.get(sessionCookieNames.profileEmail)?.value),
    role,
  });
}

export async function hasCapability(capability: string) {
  const role = await getCurrentRole();
  return roleCapabilities[role].includes(capability);
}

export async function ensureCapability(capability: string) {
  const allowed = await hasCapability(capability);

  if (!allowed) {
    redirect("/dashboard?denied=1");
  }
}

export function toPrismaRole(role: AppRole): Role {
  return role === "MAVERICK" ? Role.READ_ONLY : Role[role];
}
