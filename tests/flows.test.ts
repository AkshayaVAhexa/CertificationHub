import test from "node:test";
import assert from "node:assert/strict";
import { buildEligibilityCriteria } from "@/lib/services/eligibility";
import { maskVoucherCode, sealVoucherCode, unsealVoucherCode } from "@/lib/services/vouchers";

test("eligibility criteria honors tenure, attempts, and approvals", () => {
  const eligible = buildEligibilityCriteria({
    tenureDays: 140,
    trainingCompleted: true,
    managerApproved: true,
    priorAttempts: 1,
    budgetApproved: true,
  });

  assert.deepEqual(eligible, {
    tenureMet: true,
    trainingCompleted: true,
    managerApproved: true,
    attemptLimitMet: true,
    budgetApproved: true,
  });

  const blocked = buildEligibilityCriteria({
    tenureDays: 35,
    trainingCompleted: false,
    managerApproved: false,
    priorAttempts: 2,
    budgetApproved: false,
  });

  assert.deepEqual(blocked, {
    tenureMet: false,
    trainingCompleted: false,
    managerApproved: false,
    attemptLimitMet: false,
    budgetApproved: false,
  });
});

test("voucher codes are masked and can be decrypted after sealing", () => {
  const code = "MAV-1-100321";
  const payload = sealVoucherCode(code);

  assert.match(maskVoucherCode(code), /XXXX-XXXX-0321$/);
  assert.equal(unsealVoucherCode(payload), code);
});
