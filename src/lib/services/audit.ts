import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { type AppRole } from "@/lib/types";
import { toPrismaRole } from "@/lib/auth";

type AuditInput = {
  entity: string;
  entityId: string;
  action: string;
  actorRole: AppRole;
  actorDisplay: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  metadata?: Prisma.InputJsonValue;
};

export async function writeAuditLog(input: AuditInput) {
  return db.auditLog.create({
    data: {
      entity: input.entity,
      entityId: input.entityId,
      action: input.action,
      actorRole: toPrismaRole(input.actorRole),
      actorDisplay: input.actorDisplay,
      before: input.before,
      after: input.after,
      metadata: input.metadata,
    },
  });
}
