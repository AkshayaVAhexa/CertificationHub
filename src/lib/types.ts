export const appRoles = ["ADMIN", "COORDINATOR", "APPROVER", "MAVERICK"] as const;

export type AppRole = (typeof appRoles)[number];

export const roleLabels: Record<AppRole, string> = {
  ADMIN: "Admin",
  COORDINATOR: "Coordinator",
  APPROVER: "Approver",
  MAVERICK: "Maverick",
};

export const roleCapabilities: Record<AppRole, string[]> = {
  ADMIN: ["manage_drives", "review_approvals", "import_results", "issue_vouchers", "view_analytics"],
  COORDINATOR: ["manage_drives", "review_approvals", "import_results", "issue_vouchers", "view_analytics"],
  APPROVER: ["review_approvals", "view_analytics"],
  MAVERICK: ["register_certifications", "track_status", "upload_certificates", "ask_candidate_copilot"],
};

export function hasRoleCapability(role: AppRole, capability: string) {
  return roleCapabilities[role].includes(capability);
}

export function isInternalRole(role: AppRole) {
  return role !== "MAVERICK";
}
