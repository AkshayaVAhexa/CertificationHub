import { EligibilityDecision, RegistrationStatus, VoucherStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { formatCurrency } from "@/lib/utils";

export async function getHomeData() {
  const [driveCount, registrations, issuedVouchers, approvalQueue] = await Promise.all([
    db.drive.count(),
    db.registration.count(),
    db.voucher.count({
      where: {
        status: {
          in: [VoucherStatus.ISSUED, VoucherStatus.DELIVERED, VoucherStatus.REDEEMED],
        },
      },
    }),
    db.eligibility.count({
      where: { decision: EligibilityDecision.PENDING },
    }),
  ]);

  return {
    driveCount,
    registrations,
    issuedVouchers,
    approvalQueue,
  };
}

export async function getDriveOptions() {
  return db.drive.findMany({
    where: {
      status: {
        in: ["OPEN", "DRAFT"],
      },
    },
    orderBy: {
      startDate: "asc",
    },
    select: {
      id: true,
      name: true,
      status: true,
      targetCount: true,
      passThreshold: true,
    },
  });
}

export async function getStatusLookupResults(query: string) {
  if (!query) {
    return [];
  }

  return db.registration.findMany({
    where: {
      OR: [{ email: { contains: query } }, { empId: { contains: query } }],
    },
    include: {
      drive: true,
      eligibility: true,
      assessmentResult: true,
      voucher: true,
    },
    orderBy: {
      submittedAt: "desc",
    },
    take: 10,
  });
}

export async function getDashboardData() {
  const [drives, registrations, approvalQueue, passCount, issuedCount, redeemCount, auditEvents] =
    await Promise.all([
      db.drive.findMany({
        orderBy: { startDate: "asc" },
        include: {
          _count: {
            select: {
              registrations: true,
              vouchers: true,
            },
          },
        },
      }),
      db.registration.count(),
      db.eligibility.count({ where: { decision: EligibilityDecision.PENDING } }),
      db.assessmentResult.count({ where: { outcome: "PASSED" } }),
      db.voucher.count({ where: { status: { in: [VoucherStatus.ISSUED, VoucherStatus.DELIVERED] } } }),
      db.voucher.count({ where: { status: VoucherStatus.REDEEMED } }),
      db.auditLog.findMany({
        orderBy: { timestamp: "desc" },
        take: 8,
      }),
    ]);

  const activeDrives = drives.filter((drive) => drive.status === "OPEN").length;
  const eligibleCount = await db.registration.count({ where: { status: RegistrationStatus.ELIGIBLE } });
  const recentFailures = await db.notificationLog.count({
    where: {
      status: "FAILED",
    },
  });

  const guidedSteps = [
    {
      title: "Review pending approvals",
      description: `${approvalQueue} registrations are waiting for a decision.`,
      href: "/approvals",
      cta: approvalQueue > 0 ? "Resolve queue" : "Queue healthy",
      tone: approvalQueue > 0 ? "amber" : "emerald",
    },
    {
      title: "Import assessment results",
      description: `${eligibleCount} approved candidates are ready for score capture.`,
      href: "/results",
      cta: "Capture outcomes",
      tone: "sky",
    },
    {
      title: "Issue vouchers securely",
      description: `${issuedCount + redeemCount} vouchers have been processed across active drives.`,
      href: "/vouchers",
      cta: "Manage vouchers",
      tone: "violet",
    },
  ];

  return {
    stats: {
      activeDrives,
      registrations,
      passRate: registrations === 0 ? 0 : Math.round((passCount / registrations) * 100),
      issuedCount,
      redeemCount,
      recentFailures,
    },
    drives,
    auditEvents,
    guidedSteps,
  };
}

export async function getDrivesData() {
  const [drives, registrationCount, budgetTotal] = await Promise.all([
    db.drive.findMany({
      include: {
        _count: {
          select: {
            registrations: true,
            vouchers: true,
          },
        },
      },
      orderBy: {
        startDate: "asc",
      },
    }),
    db.registration.count(),
    db.drive.aggregate({
      _sum: {
        budget: true,
      },
    }),
  ]);

  return {
    drives,
    stats: {
      driveCount: drives.length,
      registrationCount,
      budgetTotal: formatCurrency(budgetTotal._sum.budget ?? 0),
    },
  };
}

export async function getApprovalsData() {
  const [pending, recentDecisions] = await Promise.all([
    db.registration.findMany({
      where: {
        eligibility: {
          decision: EligibilityDecision.PENDING,
        },
      },
      include: {
        drive: true,
        eligibility: true,
      },
      orderBy: {
        submittedAt: "asc",
      },
    }),
    db.eligibility.findMany({
      where: {
        decision: {
          in: [EligibilityDecision.APPROVED, EligibilityDecision.REJECTED],
        },
      },
      include: {
        registration: {
          include: { drive: true },
        },
      },
      orderBy: {
        decidedAt: "desc",
      },
      take: 6,
    }),
  ]);

  return { pending, recentDecisions };
}

export async function getResultsData() {
  const [readyCandidates, recentResults] = await Promise.all([
    db.registration.findMany({
      where: {
        status: RegistrationStatus.ELIGIBLE,
      },
      include: {
        drive: true,
      },
      orderBy: {
        submittedAt: "asc",
      },
    }),
    db.assessmentResult.findMany({
      include: {
        registration: {
          include: {
            drive: true,
          },
        },
      },
      orderBy: {
        assessmentDate: "desc",
      },
      take: 10,
    }),
  ]);

  return { readyCandidates, recentResults };
}

export async function getVouchersData() {
  const [eligiblePasses, vouchers, counts] = await Promise.all([
    db.registration.findMany({
      where: {
        eligibility: { decision: EligibilityDecision.APPROVED },
        assessmentResult: { outcome: "PASSED" },
        voucher: null,
      },
      include: {
        drive: true,
        assessmentResult: true,
      },
      orderBy: {
        submittedAt: "asc",
      },
    }),
    db.voucher.findMany({
      include: {
        drive: true,
        assignedRegistration: true,
      },
      orderBy: [{ status: "asc" }, { expiryDate: "asc" }],
      take: 24,
    }),
    db.voucher.groupBy({
      by: ["status"],
      _count: true,
    }),
  ]);

  return {
    eligiblePasses,
    vouchers,
    counts,
  };
}

export async function getAnalyticsData() {
  const drives = await db.drive.findMany({
    include: {
      registrations: {
        include: {
          assessmentResult: true,
          voucher: true,
        },
      },
    },
    orderBy: {
      startDate: "asc",
    },
  });

  const funnel = drives.map((drive) => {
    const registrations = drive.registrations.length;
    const passed = drive.registrations.filter(
      (item) => item.assessmentResult?.outcome === "PASSED",
    ).length;
    const voucherIssued = drive.registrations.filter((item) => Boolean(item.voucher)).length;

    return {
      name: drive.name,
      registrations,
      passed,
      vouchers: voucherIssued,
      budget: drive.budget,
    };
  });

  const trackTotals = await db.registration.groupBy({
    by: ["examTrack"],
    _count: true,
  });

  const roi = funnel.map((item) => ({
    name: item.name,
    roi: item.budget === 0 ? 0 : Math.round((item.passed * 100000) / item.budget),
    utilization: item.registrations === 0 ? 0 : Math.round((item.vouchers / item.registrations) * 100),
  }));

  return {
    funnel,
    trackTotals: trackTotals.map((item) => ({ name: item.examTrack, total: item._count })),
    roi,
  };
}
