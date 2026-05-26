import { randomBytes, randomUUID, createCipheriv, createHash } from "node:crypto";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import {
  AssessmentOutcome,
  DriveStatus,
  EligibilityDecision,
  NotificationChannel,
  NotificationStatus,
  PrismaClient,
  RegistrationStatus,
  Role,
  VoucherStatus,
} from "@prisma/client";

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
});

const prisma = new PrismaClient({ adapter });

const businessUnits = ["Cloud", "Data", "Engineering", "Security", "Consulting"];
const locations = ["Chennai", "Bengaluru", "Pune", "Hyderabad", "Remote"];
const tracks = ["Azure Administrator", "AWS Solutions Architect", "Snowflake Core", "Power BI Analyst"];

const secret = process.env.VOUCHER_SECRET ?? "maverick-demo-secret";
const key = createHash("sha256").update(secret).digest();

function sealVoucherCode(code: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(code, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString("hex")}.${tag.toString("hex")}.${encrypted.toString("hex")}`;
}

function maskVoucherCode(code: string) {
  const lastFour = code.slice(-4);
  return `MAV-XXXX-XXXX-${lastFour}`;
}

function startOfDayPlus(days: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
}

async function main() {
  await prisma.notificationLog.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.assessmentResult.deleteMany();
  await prisma.eligibility.deleteMany();
  await prisma.voucher.deleteMany();
  await prisma.registration.deleteMany();
  await prisma.drive.deleteMany();

  const driveConfigs = [
    {
      name: "MAP FY26 Cloud Certifications",
      sponsor: "L&D Mavericks",
      owner: "Shyamala",
      budget: 120000,
      targetCount: 30,
      passThreshold: 72,
      approvalLevels: 1,
      status: DriveStatus.OPEN,
      description: "Flagship cloud certification program focused on architects and administrators.",
    },
    {
      name: "MAP FY26 Data Accelerator",
      sponsor: "Data Excellence COE",
      owner: "Vignesh",
      budget: 95000,
      targetCount: 24,
      passThreshold: 75,
      approvalLevels: 2,
      status: DriveStatus.OPEN,
      description: "Data and analytics certification drive aligned to Snowflake and Power BI tracks.",
    },
    {
      name: "MAP FY26 Security Readiness",
      sponsor: "Cyber Security Office",
      owner: "Anitha",
      budget: 70000,
      targetCount: 18,
      passThreshold: 78,
      approvalLevels: 1,
      status: DriveStatus.DRAFT,
      description: "Pipeline program for security-oriented certifications with stricter eligibility review.",
    },
  ];

  for (const [driveIndex, config] of driveConfigs.entries()) {
    const drive = await prisma.drive.create({
      data: {
        ...config,
        startDate: startOfDayPlus(driveIndex * 10),
        endDate: startOfDayPlus(driveIndex * 10 + 45),
        policyUrl: "https://example.com/policies/maverick-drive",
        repositoryPath: `storage/drives/${config.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      },
    });

    await prisma.auditLog.create({
      data: {
        entity: "Drive",
        entityId: drive.id,
        action: "DRIVE_CREATED",
        actorRole: Role.ADMIN,
        actorDisplay: "Seed System",
        after: drive,
      },
    });

    const registrations = [];

    for (let i = 0; i < 24; i += 1) {
      const empId = `HX${driveIndex + 1}${String(1000 + i)}`;
      const examTrack = tracks[(i + driveIndex) % tracks.length];
      const name = `Candidate ${driveIndex + 1}-${i + 1}`;
      const email = `candidate${driveIndex + 1}${i + 1}@hexaware.example`;
      const tenureDays = 45 + ((i * 17) % 220);
      const trainingCompleted = i % 7 !== 0;
      const managerApproved = i % 6 !== 0;
      const budgetApproved = i % 10 !== 0;
      const priorAttempts = i % 11 === 0 ? 2 : i % 4 === 0 ? 1 : 0;

      const criteria = {
        tenureMet: tenureDays >= 90,
        trainingCompleted,
        managerApproved,
        attemptLimitMet: priorAttempts < 2,
        budgetApproved,
      };

      const rejected = Object.values(criteria).some((value) => value === false);
      const pendingApproval = !rejected && i % 5 === 0;

      const registration = await prisma.registration.create({
        data: {
          driveId: drive.id,
          empId,
          name,
          email,
          bu: businessUnits[(i + driveIndex) % businessUnits.length],
          location: locations[(i + driveIndex) % locations.length],
          managerEmail: `manager${(i % 8) + 1}@hexaware.example`,
          examTrack,
          preferredSlot: `Slot ${((i % 3) + 1).toString()}`,
          priorAttempts,
          tenureDays,
          trainingCompleted,
          managerApproved,
          budgetApproved,
          status: rejected
            ? RegistrationStatus.REJECTED
            : pendingApproval
              ? RegistrationStatus.PENDING_APPROVAL
              : RegistrationStatus.ELIGIBLE,
          submittedAt: startOfDayPlus(-(driveIndex * 2 + i)),
        },
      });

      const eligibility = await prisma.eligibility.create({
        data: {
          registrationId: registration.id,
          criteria,
          decision: rejected
            ? EligibilityDecision.REJECTED
            : pendingApproval
              ? EligibilityDecision.PENDING
              : EligibilityDecision.APPROVED,
          reason: rejected ? "Candidate did not satisfy one or more eligibility rules." : null,
          approver: rejected ? "Rules Engine" : pendingApproval ? null : "Auto-Approval Engine",
          decidedAt: rejected || !pendingApproval ? startOfDayPlus(-(driveIndex + i)) : null,
        },
      });

      await prisma.notificationLog.create({
        data: {
          registrationId: registration.id,
          channel: NotificationChannel.EMAIL,
          templateKey: "registration_ack",
          recipient: registration.email,
          status: NotificationStatus.SENT,
          subject: `Registration received for ${drive.name}`,
          preview: `${registration.name}, your registration has been recorded and is under evaluation.`,
          sentAt: registration.submittedAt,
        },
      });

      await prisma.auditLog.create({
        data: {
          entity: "Registration",
          entityId: registration.id,
          action: "REGISTRATION_CREATED",
          actorRole: Role.COORDINATOR,
          actorDisplay: "Seed System",
          after: {
            registrationId: registration.id,
            driveId: drive.id,
            status: registration.status,
          },
          metadata: {
            eligibilityId: eligibility.id,
          },
        },
      });

      registrations.push({ registration, eligibility });
    }

    const approvedRegistrations = registrations.filter(
      (item) => item.eligibility.decision === EligibilityDecision.APPROVED,
    );

    for (const [index, item] of approvedRegistrations.entries()) {
      if (index % 4 === 0) {
        continue;
      }

      const passed = index % 3 !== 0;
      const score = passed ? config.passThreshold + 5 + (index % 12) : config.passThreshold - 8;

      const result = await prisma.assessmentResult.create({
        data: {
          registrationId: item.registration.id,
          score,
          assessmentDate: startOfDayPlus(-(index % 7)),
          outcome: passed ? AssessmentOutcome.PASSED : AssessmentOutcome.FAILED,
          evidenceUrl: `https://example.com/evidence/${item.registration.id}.pdf`,
          importedBy: "Seed Import Bot",
        },
      });

      await prisma.registration.update({
        where: { id: item.registration.id },
        data: {
          status: passed ? RegistrationStatus.PASSED : RegistrationStatus.FAILED,
        },
      });

      await prisma.auditLog.create({
        data: {
          entity: "AssessmentResult",
          entityId: result.id,
          action: "RESULT_IMPORTED",
          actorRole: Role.COORDINATOR,
          actorDisplay: "Seed Import Bot",
          after: {
            score,
            outcome: result.outcome,
            registrationId: item.registration.id,
          },
        },
      });
    }

    const voucherPool = [];

    for (let index = 0; index < 18; index += 1) {
      const rawCode = `MAV-${driveIndex + 1}-${100000 + index}`;
      const voucher = await prisma.voucher.create({
        data: {
          driveId: drive.id,
          vendor: driveIndex === 1 ? "Pearson VUE" : "Microsoft Learn",
          faceValue: driveIndex === 2 ? 220 : 180,
          codeCiphertext: sealVoucherCode(rawCode),
          maskedCode: maskVoucherCode(rawCode),
          expiryDate: startOfDayPlus(90 + index),
          status: VoucherStatus.AVAILABLE,
        },
      });

      voucherPool.push(voucher);
    }

    const passedRegistrations = await prisma.registration.findMany({
      where: {
        driveId: drive.id,
        status: RegistrationStatus.PASSED,
      },
      orderBy: {
        submittedAt: "asc",
      },
    });

    for (const [index, registration] of passedRegistrations.entries()) {
      const voucher = voucherPool[index];

      if (!voucher) {
        break;
      }

      const issuedVoucher = await prisma.voucher.update({
        where: { id: voucher.id },
        data: {
          assignedRegistrationId: registration.id,
          assignedToEmail: registration.email,
          deliveryToken: randomUUID(),
          status: index % 4 === 0 ? VoucherStatus.REDEEMED : VoucherStatus.ISSUED,
          deliveredAt: startOfDayPlus(-(index % 5)),
          redeemedAt: index % 4 === 0 ? startOfDayPlus(-(index % 3)) : null,
          remindedAt: index % 4 !== 0 ? startOfDayPlus(15 - index) : null,
        },
      });

      await prisma.registration.update({
        where: { id: registration.id },
        data: {
          status:
            issuedVoucher.status === VoucherStatus.REDEEMED
              ? RegistrationStatus.VOUCHER_REDEEMED
              : RegistrationStatus.VOUCHER_ISSUED,
        },
      });

      await prisma.notificationLog.create({
        data: {
          registrationId: registration.id,
          voucherId: issuedVoucher.id,
          channel: NotificationChannel.EMAIL,
          templateKey: "voucher_issued",
          recipient: registration.email,
          status: NotificationStatus.SENT,
          subject: `Secure voucher ready for ${drive.name}`,
          preview: `Your voucher has been issued. Access it via the secure tokenized link.`,
        },
      });

      if (index % 3 === 0) {
        await prisma.notificationLog.create({
          data: {
            registrationId: registration.id,
            voucherId: issuedVoucher.id,
            channel: NotificationChannel.EMAIL,
            templateKey: "voucher_reminder",
            recipient: registration.email,
            status: NotificationStatus.SENT,
            subject: `Reminder: your ${drive.name} voucher expires soon`,
            preview: `Use your voucher before expiry to avoid re-issuance delays.`,
          },
        });
      }

      await prisma.auditLog.create({
        data: {
          entity: "Voucher",
          entityId: issuedVoucher.id,
          action: "VOUCHER_ISSUED",
          actorRole: Role.APPROVER,
          actorDisplay: "Seed Issuance Bot",
          after: {
            registrationId: registration.id,
            status: issuedVoucher.status,
            assignedToEmail: registration.email,
          },
        },
      });
    }
  }

  console.log("Seeded Maverick Certification Hub demo data.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
