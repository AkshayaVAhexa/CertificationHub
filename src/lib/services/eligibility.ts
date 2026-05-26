import { EligibilityDecision, RegistrationStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { sendNotification } from "@/lib/adapters/email";
import { writeAuditLog } from "@/lib/services/audit";
import { type AppRole } from "@/lib/types";

export function buildEligibilityCriteria(input: {
  tenureDays: number;
  trainingCompleted: boolean;
  managerApproved: boolean;
  priorAttempts: number;
  budgetApproved: boolean;
}) {
  return {
    tenureMet: input.tenureDays >= 90,
    trainingCompleted: input.trainingCompleted,
    managerApproved: input.managerApproved,
    attemptLimitMet: input.priorAttempts < 2,
    budgetApproved: input.budgetApproved,
  };
}

export async function evaluateRegistrationEligibility(registrationId: string, actorRole: AppRole) {
  const registration = await db.registration.findUnique({
    where: { id: registrationId },
    include: { drive: true, eligibility: true },
  });

  if (!registration) {
    throw new Error("Registration not found.");
  }

  const criteria = buildEligibilityCriteria(registration);
  const blockedReasons = Object.entries(criteria)
    .filter(([, value]) => value === false)
    .map(([key]) => key);

  const decision =
    blockedReasons.length > 0
      ? EligibilityDecision.REJECTED
      : registration.drive.approvalLevels > 0
        ? EligibilityDecision.PENDING
        : EligibilityDecision.APPROVED;

  const status =
    decision === EligibilityDecision.REJECTED
      ? RegistrationStatus.REJECTED
      : decision === EligibilityDecision.PENDING
        ? RegistrationStatus.PENDING_APPROVAL
        : RegistrationStatus.ELIGIBLE;

  const eligibility = registration.eligibility
    ? await db.eligibility.update({
        where: { registrationId },
        data: {
          criteria,
          decision,
          reason:
            blockedReasons.length > 0
              ? `Blocked by rules: ${blockedReasons.join(", ")}`
              : registration.drive.approvalLevels > 0
                ? "Pending manual approval."
                : "Auto-approved.",
          approver: blockedReasons.length > 0 ? "Rules Engine" : null,
          decidedAt: blockedReasons.length > 0 || decision === EligibilityDecision.APPROVED ? new Date() : null,
        },
      })
    : await db.eligibility.create({
        data: {
          registrationId,
          criteria,
          decision,
          reason:
            blockedReasons.length > 0
              ? `Blocked by rules: ${blockedReasons.join(", ")}`
              : registration.drive.approvalLevels > 0
                ? "Pending manual approval."
                : "Auto-approved.",
          approver: blockedReasons.length > 0 ? "Rules Engine" : null,
          decidedAt: blockedReasons.length > 0 || decision === EligibilityDecision.APPROVED ? new Date() : null,
        },
      });

  await db.registration.update({
    where: { id: registrationId },
    data: { status },
  });

  await writeAuditLog({
    entity: "Eligibility",
    entityId: eligibility.id,
    action: "ELIGIBILITY_EVALUATED",
    actorRole,
    actorDisplay: "Rules Engine",
    after: {
      decision,
      status,
      criteria,
    },
  });

  if (decision === EligibilityDecision.REJECTED) {
    await sendNotification({
      registrationId,
      recipient: registration.email,
      templateKey: "eligibility_rejected",
      subject: `${registration.drive.name}: eligibility update`,
      preview: "Your registration is currently not eligible. Review the rule details in the portal.",
      metadata: { blockedReasons },
    });
  }

  return eligibility;
}

export async function resolveEligibilityDecision(input: {
  registrationId: string;
  decision: "APPROVED" | "REJECTED";
  approverName: string;
  actorRole: AppRole;
}) {
  const registration = await db.registration.findUnique({
    where: { id: input.registrationId },
    include: { drive: true, eligibility: true },
  });

  if (!registration || !registration.eligibility) {
    throw new Error("Eligibility record not found.");
  }

  const eligibility = await db.eligibility.update({
    where: { registrationId: input.registrationId },
    data: {
      decision: input.decision,
      approver: input.approverName,
      decidedAt: new Date(),
      reason: input.decision === EligibilityDecision.APPROVED ? "Approved by reviewer." : "Rejected by reviewer.",
    },
  });

  const status =
    input.decision === EligibilityDecision.APPROVED
      ? RegistrationStatus.ELIGIBLE
      : RegistrationStatus.REJECTED;

  await db.registration.update({
    where: { id: input.registrationId },
    data: { status },
  });

  await writeAuditLog({
    entity: "Eligibility",
    entityId: eligibility.id,
    action: input.decision === EligibilityDecision.APPROVED ? "ELIGIBILITY_APPROVED" : "ELIGIBILITY_REJECTED",
    actorRole: input.actorRole,
    actorDisplay: input.approverName,
    before: { priorDecision: registration.eligibility.decision },
    after: { nextDecision: input.decision, status },
  });

  await sendNotification({
    registrationId: input.registrationId,
    recipient: registration.email,
    templateKey: input.decision === EligibilityDecision.APPROVED ? "eligibility_approved" : "eligibility_rejected",
    subject: `${registration.drive.name}: approval decision`,
    preview:
      input.decision === EligibilityDecision.APPROVED
        ? "You are cleared for scheduling and assessment."
        : "Your registration was not approved for this drive.",
  });

  return eligibility;
}
