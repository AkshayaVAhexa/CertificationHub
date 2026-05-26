"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Select } from "@/components/ui";
import { sessionCookieNames } from "@/lib/session";
import type { AppRole } from "@/lib/types";

export function RoleSwitcher({ role, returnTo }: { role: AppRole; returnTo: Route }) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<AppRole>(role);

  function handleSwitch() {
    document.cookie = `${sessionCookieNames.role}=${selectedRole}; path=/; SameSite=Lax`;
    document.cookie = `${sessionCookieNames.profileRole}=${selectedRole}; path=/; SameSite=Lax`;
    router.push(returnTo);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select
        name="role"
        value={selectedRole}
        onChange={(event) => setSelectedRole(event.target.value as AppRole)}
        className="min-w-48"
      >
        <option value="ADMIN">Admin</option>
        <option value="COORDINATOR">Coordinator</option>
        <option value="APPROVER">Approver</option>
        <option value="MAVERICK">Maverick</option>
      </Select>
      <Button type="button" variant="secondary" onClick={handleSwitch}>
        Switch role
      </Button>
    </div>
  );
}
