import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { RegistrationStatus, VoucherStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { sendNotification } from "@/lib/adapters/email";
import { writeAuditLog } from "@/lib/services/audit";
import { type AppRole } from "@/lib/types";

const secret = process.env.VOUCHER_SECRET ?? "maverick-demo-secret";
const key = createHash("sha256").update(secret).digest();

export function maskVoucherCode(code: string) {
  return `MAV-XXXX-XXXX-${code.slice(-4)}`;
}

export function sealVoucherCode(code: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(code, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString("hex")}.${tag.toString("hex")}.${encrypted.toString("hex")}`;
}

export function unsealVoucherCode(payload: string) {
  const [ivHex, tagHex, encryptedHex] = payload.split(".");

  if (!ivHex || !tagHex || !encryptedHex) {
    throw new Error("Voucher payload is invalid.");
  }

  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedHex, "hex")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

export async function issueVoucherForRegistration(input: {
  registrationId: string;
  actorRole: AppRole;
  actorDisplay: string;
}) {
  const registration = await db.registration.findUnique({
    where: { id: input.registrationId },
    include: {
      drive: true,
      voucher: true,
      assessmentResult: true,
      eligibility: true,
    },
  });

  if (!registration) {
    throw new Error("Registration not found.");
  }

  if (registration.voucher) {
    throw new Error("A voucher has already been issued for this candidate.");
  }

  if (registration.eligibility?.decision !== "APPROVED" || registration.assessmentResult?.outcome !== "PASSED") {
    throw new Error("Only approved candidates with passing results can receive vouchers.");
  }

  const availableVoucher = await db.voucher.findFirst({
    where: {
      driveId: registration.driveId,
      status: VoucherStatus.AVAILABLE,
      assignedRegistrationId: null,
    },
    orderBy: {
      expiryDate: "asc",
    },
  });

  if (!availableVoucher) {
    throw new Error("Voucher pool is empty for this drive.");
  }

  const voucher = await db.voucher.update({
    where: { id: availableVoucher.id },
    data: {
      assignedRegistrationId: registration.id,
      assignedToEmail: registration.email,
      deliveryToken: randomUUID(),
      status: VoucherStatus.ISSUED,
      deliveredAt: new Date(),
    },
  });

  await db.registration.update({
    where: { id: registration.id },
    data: {
      status: RegistrationStatus.VOUCHER_ISSUED,
    },
  });

  await sendNotification({
    registrationId: registration.id,
    voucherId: voucher.id,
    recipient: registration.email,
    templateKey: "voucher_issued",
    subject: `${registration.drive.name}: secure voucher issued`,
    preview: `Use your tokenized link to securely access voucher ${voucher.maskedCode}.`,
    metadata: { maskedCode: voucher.maskedCode, token: voucher.deliveryToken },
  });

  await writeAuditLog({
    entity: "Voucher",
    entityId: voucher.id,
    action: "VOUCHER_ISSUED",
    actorRole: input.actorRole,
    actorDisplay: input.actorDisplay,
    after: {
      assignedRegistrationId: registration.id,
      assignedToEmail: registration.email,
      maskedCode: voucher.maskedCode,
    },
  });

  return voucher;
}

export async function sendVoucherReminder(voucherId: string, actorRole: AppRole) {
  const voucher = await db.voucher.findUnique({
    where: { id: voucherId },
    include: { drive: true, assignedRegistration: true },
  });

  if (!voucher || !voucher.assignedRegistration || !voucher.assignedToEmail) {
    throw new Error("Voucher or recipient information not found.");
  }

  const updatedVoucher = await db.voucher.update({
    where: { id: voucherId },
    data: {
      remindedAt: new Date(),
    },
  });

  await sendNotification({
    registrationId: voucher.assignedRegistration.id,
    voucherId,
    recipient: voucher.assignedToEmail,
    templateKey: "voucher_reminder",
    subject: `${voucher.drive.name}: voucher reminder`,
    preview: `Reminder for voucher ${voucher.maskedCode}. Complete redemption before ${voucher.expiryDate.toDateString()}.`,
  });

  await writeAuditLog({
    entity: "Voucher",
    entityId: voucherId,
    action: "VOUCHER_REMINDER_SENT",
    actorRole,
    actorDisplay: "Reminder Automation",
    after: { remindedAt: updatedVoucher.remindedAt?.toISOString() },
  });

  return updatedVoucher;
}

export async function redeemVoucherByToken(token: string) {
  const voucher = await db.voucher.findUnique({
    where: { deliveryToken: token },
    include: { assignedRegistration: true },
  });

  if (!voucher) {
    throw new Error("Voucher not found.");
  }

  const updated = await db.voucher.update({
    where: { id: voucher.id },
    data: {
      status: VoucherStatus.REDEEMED,
      redeemedAt: voucher.redeemedAt ?? new Date(),
    },
  });

  if (voucher.assignedRegistrationId) {
    await db.registration.update({
      where: { id: voucher.assignedRegistrationId },
      data: { status: RegistrationStatus.VOUCHER_REDEEMED },
    });
  }

  await writeAuditLog({
    entity: "Voucher",
    entityId: voucher.id,
    action: "VOUCHER_REDEEMED",
    actorRole: "COORDINATOR",
    actorDisplay: voucher.assignedRegistration?.name ?? "Candidate",
    after: { redeemedAt: updated.redeemedAt?.toISOString() },
  });

  return updated;
}

export async function openVoucherByToken(token: string) {
  const voucher = await db.voucher.findUnique({
    where: { deliveryToken: token },
    include: {
      drive: true,
      assignedRegistration: true,
    },
  });

  if (!voucher) {
    return null;
  }

  if (!voucher.deliveredAt) {
    await db.voucher.update({
      where: { id: voucher.id },
      data: {
        status: voucher.status === VoucherStatus.ISSUED ? VoucherStatus.DELIVERED : voucher.status,
        deliveredAt: new Date(),
      },
    });
  }

  return {
    ...voucher,
    clearCode: unsealVoucherCode(voucher.codeCiphertext),
  };
}
