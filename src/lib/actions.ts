"use server";

import type { Route } from "next";
import { EligibilityDecision, RegistrationStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { setCurrentRole, ensureCapability, getCurrentRole } from "@/lib/auth";
import { sendNotification } from "@/lib/adapters/email";
import { provisionDriveRepository } from "@/lib/adapters/storage";
import { db } from "@/lib/db";
import { evaluateRegistrationEligibility, resolveEligibilityDecision } from "@/lib/services/eligibility";
import { writeAuditLog } from "@/lib/services/audit";
import { issueVoucherForRegistration, redeemVoucherByToken, sendVoucherReminder } from "@/lib/services/vouchers";
import { type AppRole, appRoles } from "@/lib/types";
import { toFloat, toInt } from "@/lib/utils";

const driveSchema = z.object({
  name: z.string().min(3),
  sponsor: z.string().min(2),
  owner: z.string().min(2),
  budget: z.number().positive(),
  targetCount: z.number().int().positive(),
  passThreshold: z.number().int().min(40).max(100),
  approvalLevels: z.number().int().min(0).max(2),
  description: z.string().min(10),
  policyUrl: z.string().url().optional().or(z.literal("")),
});

const registrationSchema = z.object({
  driveId: z.string().min(1),
  empId: z.string().min(3),
  name: z.string().min(3),
  email: z.string().email(),
  bu: z.string().min(2),
  location: z.string().min(2),
  managerEmail: z.string().email(),
  examTrack: z.string().min(3),
  preferredSlot: z.string().optional(),
  examWindowStart: z.string().min(10),
  examWindowEnd: z.string().min(10),
  priorAttempts: z.number().int().min(0).max(5),
  tenureDays: z.number().int().min(0).max(3650),
  trainingCompleted: z.boolean(),
  managerApproved: z.boolean(),
  budgetApproved: z.boolean(),
});

function revalidateAppShell() {
  revalidatePath("/");
  revalidatePath("/register");
  revalidatePath("/status");
  revalidatePath("/dashboard");
  revalidatePath("/drives");
  revalidatePath("/approvals");
  revalidatePath("/results");
  revalidatePath("/vouchers");
  revalidatePath("/analytics");
}

const allowedRedirects = new Set<Route>([
  "/dashboard",
  "/drives",
  "/approvals",
  "/results",
  "/vouchers",
  "/analytics",
]);

export async function switchRoleAction(formData: FormData) {
  const role = formData.get("role");
  const returnTo = formData.get("returnTo");

  if (typeof role === "string" && appRoles.includes(role as AppRole)) {
    await setCurrentRole(role as AppRole);
  }

  const safeReturnTo =
    typeof returnTo === "string" && allowedRedirects.has(returnTo as Route)
      ? (returnTo as Route)
      : "/dashboard";

  redirect(safeReturnTo);
}

export async function createDriveAction(formData: FormData) {
  await ensureCapability("manage_drives");

  const role = await getCurrentRole();
  const parsed = driveSchema.parse({
    name: formData.get("name"),
    sponsor: formData.get("sponsor"),
    owner: formData.get("owner"),
    budget: toFloat(formData.get("budget")),
    targetCount: toInt(formData.get("targetCount")),
    passThreshold: toInt(formData.get("passThreshold"), 70),
    approvalLevels: toInt(formData.get("approvalLevels"), 1),
    description: formData.get("description"),
    policyUrl: formData.get("policyUrl"),
  });

  const repository = await provisionDriveRepository(parsed.name);

  const drive = await db.drive.create({
    data: {
      ...parsed,
      status: "OPEN",
      startDate: new Date(),
      endDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      policyUrl: parsed.policyUrl || undefined,
      repositoryPath: repository.basePath,
    },
  });

  await writeAuditLog({
    entity: "Drive",
    entityId: drive.id,
    action: "DRIVE_CREATED",
    actorRole: role,
    actorDisplay: "Operations Console",
    after: {
      driveId: drive.id,
      repositoryPath: repository.basePath,
      subfolders: repository.folders,
    },
  });

  revalidateAppShell();
  redirect("/drives?created=1" as Route);
}

export async function createRegistrationAction(formData: FormData) {
  const parsed = registrationSchema.parse({
    driveId: formData.get("driveId"),
    empId: formData.get("empId"),
    name: formData.get("name"),
    email: formData.get("email"),
    bu: formData.get("bu"),
    location: formData.get("location"),
    managerEmail: formData.get("managerEmail"),
    examTrack: formData.get("examTrack"),
    preferredSlot: formData.get("preferredSlot"),
    examWindowStart: formData.get("examWindowStart"),
    examWindowEnd: formData.get("examWindowEnd"),
    priorAttempts: toInt(formData.get("priorAttempts")),
    tenureDays: toInt(formData.get("tenureDays")),
    trainingCompleted: formData.get("trainingCompleted") === "on",
    managerApproved: formData.get("managerApproved") === "on",
    budgetApproved: formData.get("budgetApproved") === "on",
  });

  const preferredSlot = `${parsed.examWindowStart} to ${parsed.examWindowEnd}`;

  const registration = await db.registration.create({
    data: {
      driveId: parsed.driveId,
      empId: parsed.empId,
      name: parsed.name,
      email: parsed.email,
      bu: parsed.bu,
      location: parsed.location,
      managerEmail: parsed.managerEmail,
      examTrack: parsed.examTrack,
      preferredSlot,
      priorAttempts: parsed.priorAttempts,
      tenureDays: parsed.tenureDays,
      trainingCompleted: parsed.trainingCompleted,
      managerApproved: parsed.managerApproved,
      budgetApproved: parsed.budgetApproved,
    },
  });

  const drive = await db.drive.findUniqueOrThrow({
    where: { id: parsed.driveId },
  });

  await sendNotification({
    registrationId: registration.id,
    recipient: parsed.email,
    templateKey: "registration_ack",
    subject: `Registration received for ${drive.name}`,
    preview: "We have recorded your registration and started the eligibility evaluation.",
  });

  await writeAuditLog({
    entity: "Registration",
    entityId: registration.id,
    action: "REGISTRATION_CREATED",
    actorRole: "COORDINATOR",
    actorDisplay: parsed.name,
    after: {
      driveId: parsed.driveId,
      email: parsed.email,
      examTrack: parsed.examTrack,
    },
  });

  await evaluateRegistrationEligibility(registration.id, "COORDINATOR");

  revalidateAppShell();
  redirect(`/register?created=${registration.id}` as Route);
}

export async function approveEligibilityAction(formData: FormData) {
  await ensureCapability("review_approvals");
  const role = await getCurrentRole();
  const registrationId = formData.get("registrationId");

  if (typeof registrationId !== "string") {
    throw new Error("Registration is required.");
  }

  await resolveEligibilityDecision({
    registrationId,
    decision: EligibilityDecision.APPROVED,
    approverName: "Maverick Approver",
    actorRole: role,
  });

  revalidateAppShell();
  redirect("/approvals?updated=1" as Route);
}

export async function rejectEligibilityAction(formData: FormData) {
  await ensureCapability("review_approvals");
  const role = await getCurrentRole();
  const registrationId = formData.get("registrationId");

  if (typeof registrationId !== "string") {
    throw new Error("Registration is required.");
  }

  await resolveEligibilityDecision({
    registrationId,
    decision: EligibilityDecision.REJECTED,
    approverName: "Maverick Approver",
    actorRole: role,
  });

  revalidateAppShell();
  redirect("/approvals?updated=1" as Route);
}

export async function importResultAction(formData: FormData) {
  await ensureCapability("import_results");
  const role = await getCurrentRole();
  const registrationId = formData.get("registrationId");
  const score = toInt(formData.get("score"));
  const evidenceUrl = formData.get("evidenceUrl");

  if (typeof registrationId !== "string") {
    throw new Error("Registration is required.");
  }

  const registration = await db.registration.findUnique({
    where: { id: registrationId },
    include: { drive: true },
  });

  if (!registration) {
    throw new Error("Registration not found.");
  }

  const passed = score >= registration.drive.passThreshold;
  const result = await db.assessmentResult.upsert({
    where: { registrationId },
    update: {
      score,
      assessmentDate: new Date(),
      outcome: passed ? "PASSED" : "FAILED",
      evidenceUrl: typeof evidenceUrl === "string" && evidenceUrl ? evidenceUrl : undefined,
      importedBy: "Operations Console",
    },
    create: {
      registrationId,
      score,
      assessmentDate: new Date(),
      outcome: passed ? "PASSED" : "FAILED",
      evidenceUrl: typeof evidenceUrl === "string" && evidenceUrl ? evidenceUrl : undefined,
      importedBy: "Operations Console",
    },
  });

  await db.registration.update({
    where: { id: registrationId },
    data: {
      status: passed ? RegistrationStatus.PASSED : RegistrationStatus.FAILED,
    },
  });

  await writeAuditLog({
    entity: "AssessmentResult",
    entityId: result.id,
    action: "RESULT_CAPTURED",
    actorRole: role,
    actorDisplay: "Operations Console",
    after: {
      score,
      outcome: result.outcome,
      registrationId,
    },
  });

  await sendNotification({
    registrationId,
    recipient: registration.email,
    templateKey: passed ? "result_passed" : "result_failed",
    subject: `${registration.drive.name}: assessment result available`,
    preview: passed
      ? "Congratulations, you passed. Your voucher can now be allocated."
      : "The result has been captured. Please check retake guidance in the portal.",
  });

  revalidateAppShell();
  redirect("/results?captured=1" as Route);
}

export async function issueVoucherAction(formData: FormData) {
  await ensureCapability("issue_vouchers");
  const role = await getCurrentRole();
  const registrationId = formData.get("registrationId");

  if (typeof registrationId !== "string") {
    throw new Error("Registration is required.");
  }

  await issueVoucherForRegistration({
    registrationId,
    actorRole: role,
    actorDisplay: "Voucher Operations",
  });

  revalidateAppShell();
  redirect("/vouchers?issued=1" as Route);
}

export async function sendVoucherReminderAction(formData: FormData) {
  await ensureCapability("issue_vouchers");
  const role = await getCurrentRole();
  const voucherId = formData.get("voucherId");

  if (typeof voucherId !== "string") {
    throw new Error("Voucher is required.");
  }

  await sendVoucherReminder(voucherId, role);
  revalidateAppShell();
  redirect("/vouchers?reminder=1" as Route);
}

export async function redeemVoucherAction(formData: FormData) {
  const token = formData.get("token");

  if (typeof token !== "string") {
    throw new Error("Token is required.");
  }

  await redeemVoucherByToken(token);
  revalidateAppShell();
  redirect(`/voucher/${token}?redeemed=1` as Route);
}
