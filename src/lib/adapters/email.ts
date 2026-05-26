import type { Prisma } from "@prisma/client";
import { NotificationChannel, NotificationStatus } from "@prisma/client";
import { db } from "@/lib/db";

type SendNotificationInput = {
  registrationId?: string;
  voucherId?: string;
  recipient: string;
  templateKey:
    | "registration_ack"
    | "eligibility_approved"
    | "eligibility_rejected"
    | "result_passed"
    | "result_failed"
    | "voucher_issued"
    | "voucher_reminder";
  subject: string;
  preview: string;
  metadata?: Prisma.InputJsonValue;
};

export async function sendNotification(input: SendNotificationInput) {
  return db.notificationLog.create({
    data: {
      registrationId: input.registrationId,
      voucherId: input.voucherId,
      recipient: input.recipient,
      templateKey: input.templateKey,
      subject: input.subject,
      preview: input.preview,
      channel: NotificationChannel.EMAIL,
      status: NotificationStatus.SENT,
      metadata: input.metadata,
    },
  });
}
