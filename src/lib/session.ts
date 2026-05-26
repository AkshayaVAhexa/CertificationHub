import { appRoles, type AppRole } from "@/lib/types";

export const sessionCookieNames = {
  role: "maverick-role",
  profileName: "maverick-profile-name",
  profileEmail: "maverick-profile-email",
  profileRole: "maverick-profile-role",
} as const;

export type SessionProfile = {
  name: string;
  email: string;
  role: AppRole;
  initials: string;
  isLoggedIn: boolean;
};

export function normalizeRole(value: string | undefined): AppRole {
  if (value === "READ_ONLY") {
    return "MAVERICK";
  }
  if (value && appRoles.includes(value as AppRole)) {
    return value as AppRole;
  }
  return "MAVERICK";
}

export function getInitials(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);

  if (!parts.length) {
    return "MH";
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("");
}

export function decodeCookieValue(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function buildSessionProfile(input?: {
  name?: string;
  email?: string;
  role?: string;
}): SessionProfile {
  const name = input?.name?.trim() || "Guest user";
  const email = input?.email?.trim() || "guest@maverick.demo";
  const role = normalizeRole(input?.role);

  return {
    name,
    email,
    role,
    initials: getInitials(name),
    isLoggedIn: Boolean(input?.name?.trim() || input?.email?.trim()),
  };
}
