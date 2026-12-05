import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import {
  EIA_DIESEL_BENCHMARKS_2026_11_30,
  PRESETS,
  auditOwnerOperatorSettlement,
  buildAuditReport,
  buildSettlementCsv,
  solveBreakEvenTarget
} from "../src/settlement_engine.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(__dirname);
const CLI_PATH = join(ROOT, "bin", "cli.mjs");
const PY_PATH = join(ROOT, "python", "settlement_engine.py");

function runPythonCli(args) {
  return execFileSync("python", [PY_PATH, ...args], { encoding: "utf8" });
}

function runNodeCli(args) {
  return execFileSync(process.execPath, [CLI_PATH, ...args], { encoding: "utf8" });
}

test("OTR Dry Van 80% Split preset computes exact reconciliation and clean structure", () => {
  const m = auditOwnerOperatorSettlement(PRESETS.otr_pct_clean);
  assert.equal(m.inputs.payModel, "percentage");
  assert.equal(m.totalMiles, 2420);
  assert.equal(m.deadheadPct, 9.92);
  assert.equal(m.basePayCreditUsd, 5160);
  assert.equal(m.fscCreditUsd, 1240);
  assert.equal(m.fscRetainedUsd, 0);
  assert.equal(m.accessorialCreditUsd, 225);
  assert.equal(m.grossSettlementCreditUsd, 6625);
  assert.equal(m.netPricePerGal, 4.4);
  assert.equal(m.fuelRebateSavingsUsd, 165.6);
  assert.equal(m.netFuelCardUsd, 1619.2);
  assert.equal(m.totalFuelDeductionUsd, 1631.2);
  assert.equal(m.effectiveMpg, 6.58);
  assert.equal(m.maintReserveTotalUsd, 290.4);
  assert.equal(m.fixedDeductionsUsd, 1170);
  assert.equal(m.variableDeductionsUsd, 1921.6);
  assert.equal(m.totalDeductionsUsd, 3091.6);
  assert.equal(m.netSettlementPayoutUsd, 3533.4);
  assert.equal(m.annualizedNetUsd, 176670);
  assert.equal(m.estTaxSetAsideUsd, 989.35);
  assert.equal(m.estAfterTaxCashUsd, 2544.05);
  assert.equal(m.netTakeHomePerTotalMi, 1.46);
  assert.equal(m.netTakeHomePerLoadedMi, 1.62);
  assert.equal(m.deductionRatioPct, 46.67);
  assert.equal(m.fuelToGrossPct, 24.62);
  assert.equal(m.takeHomePct, 53.33);
  assert.equal(m.healthBand, "Healthy Take-Home");
  assert.equal(m.criticalFlagCount, 0);
  assert.equal(m.auditFlags[0].code, "CLEAN_STRUCTURE");
});

test("Lease-Purchase Squeeze preset triggers 49 CFR 376.12 and >65% deduction alerts", () => {
  const m = auditOwnerOperatorSettlement(PRESETS.lease_purchase_squeeze);
  assert.equal(m.basePayCreditUsd, 4087.5);
  assert.equal(m.fscCreditUsd, 840);
  assert.equal(m.fscRetainedUsd, 280);
  assert.equal(m.accessorialCreditUsd, 150);
  assert.equal(m.accessorialRetainedUsd, 50);
  assert.equal(m.grossSettlementCreditUsd, 5077.5);
  assert.equal(m.totalFuelDeductionUsd, 2223.48);
  assert.equal(m.maintReserveTotalUsd, 442.8);
  assert.equal(m.fixedDeductionsUsd, 1855);
  assert.equal(m.totalDeductionsUsd, 4521.28);
  assert.equal(m.netSettlementPayoutUsd, 556.22);
  assert.equal(m.deductionRatioPct, 89.05);
  assert.equal(m.healthBand, "Margin Squeeze / Audit Warning");
  assert.equal(m.criticalFlagCount, 2);

  const codes = new Set(m.auditFlags.map((f) => f.code));
  assert.ok(codes.has("HIGH_DEDUCTION_RATIO"));
  assert.ok(codes.has("INCOMPLETE_FSC_PASS_THROUGH"));
  assert.ok(codes.has("PARTIAL_ACCESSORIAL_PASS_THROUGH"));
  assert.ok(codes.has("FUEL_EFFICIENCY_ALERT"));
  assert.ok(codes.has("DEADHEAD_DRAG_ALERT"));
  assert.ok(codes.has("ESCROW_ACCOUNTING_REMINDER"));
  assert.ok(codes.has("RATED_FREIGHT_BILL_RIGHT"));
  assert.ok(codes.has("CHARGEBACK_INSURANCE_VERIFICATION"));
  assert.ok(!codes.has("CLEAN_STRUCTURE"));
});

test("Regional Mileage preset computes loaded/empty mileage pay accurately", () => {
  const m = auditOwnerOperatorSettlement(PRESETS.regional_mileage);
  assert.equal(m.inputs.payModel, "mileage");
  assert.equal(m.loadedMilePayUsd, 3225.6);
  assert.equal(m.emptyMilePayUsd, 336);
  assert.equal(m.basePayCreditUsd, 3561.6);
  assert.equal(m.grossSettlementCreditUsd, 5021.6);
  assert.equal(m.fixedDeductionsUsd, 425);
  assert.equal(m.netSettlementPayoutUsd, 2840.07);
  assert.equal(m.healthBand, "Healthy Take-Home");
  assert.equal(m.criticalFlagCount, 0);
  const codes = new Set(m.auditFlags.map((f) => f.code));
  assert.ok(!codes.has("RATED_FREIGHT_BILL_RIGHT"));
  assert.ok(codes.has("CLEAN_STRUCTURE"));
});

test("Heavy Reefer 85% Split uses EIA Nov 30, 2026 U.S. average diesel benchmark", () => {
  assert.equal(EIA_DIESEL_BENCHMARKS_2026_11_30.usAverage, 5.474);
  const m = auditOwnerOperatorSettlement(PRESETS.heavy_reefer_85);
  assert.equal(m.inputs.pumpPricePerGal, 5.474);
  assert.equal(m.basePayCreditUsd, 6672.5);
  assert.equal(m.grossSettlementCreditUsd, 8717.5);
  assert.equal(m.fuelRebateSavingsUsd, 244.75);
  assert.equal(m.netSettlementPayoutUsd, 4724.82);
  assert.equal(m.healthBand, "Healthy Take-Home");
});

test("Breakdown Deficit Week triggers NEGATIVE_SETTLEMENT and zero tax set-aside", () => {
  const m = auditOwnerOperatorSettlement(PRESETS.deficit_breakdown_week);
  assert.ok(m.netSettlementPayoutUsd < 0);
  assert.equal(m.estTaxSetAsideUsd, 0);
  assert.equal(m.estAfterTaxCashUsd, m.netSettlementPayoutUsd);
  assert.equal(m.healthBand, "Negative / Deficit Settlement");
  assert.equal(m.healthClass, "loss");
  assert.equal(m.criticalFlagCount, 3);
  const codes = new Set(m.auditFlags.map((f) => f.code));
  assert.ok(codes.has("NEGATIVE_SETTLEMENT"));
  assert.ok(codes.has("HIGH_DEDUCTION_RATIO"));
  assert.ok(codes.has("INCOMPLETE_FSC_PASS_THROUGH"));
});

test("Mileage mode with unpaid empty miles triggers DEADHEAD_DRAG_ALERT even below 15%", () => {
  const m = auditOwnerOperatorSettlement({
    ...PRESETS.regional_mileage,
    emptyMiles: 100,
    emptyMileRate: 0
  });
  assert.ok(m.deadheadPct < 15);
  const codes = new Set(m.auditFlags.map((f) => f.code));
  assert.ok(codes.has("DEADHEAD_DRAG_ALERT"));
});

test("Fuel discount cannot exceed retail pump price", () => {
  const m = auditOwnerOperatorSettlement({
    ...PRESETS.otr_pct_clean,
    pumpPricePerGal: 2.0,
    fuelDiscountPerGal: 2.75
  });
  assert.equal(m.inputs.fuelDiscountPerGal, 2);
  assert.equal(m.netPricePerGal, 0);
  assert.equal(m.netFuelCardUsd, 0);
});

test("Half-cent boundary rounding matches exact ROUND_HALF_UP", () => {
  const m = auditOwnerOperatorSettlement({
    payModel: "percentage",
    weeklyLoads: 1,
    loadedMiles: 1000,
    emptyMiles: 0,
    grossLinehaulUsd: 1001,
    linehaulSplitPct: 75.5,
    billedFscUsd: 0,
    fscPassThroughPct: 100,
    accessorialsUsd: 0,
    accessorialPassThroughPct: 100,
    fuelGallons: 1,
    pumpPricePerGal: 1.005,
    fuelDiscountPerGal: 0,
    fuelCardFeesUsd: 0,
    tractorLeaseUsd: 0,
    insuranceUsd: 0,
    eldFeeUsd: 0,
    platesIftaEscrowUsd: 0,
    maintReservePerMile: 0,
    cargoAdminUsd: 0
  });
  // 1001 * 75.5 / 100 = 755.755 -> 755.76
  assert.equal(m.basePayCreditUsd, 755.76);
  // 1 * 1.005 -> 1.01
  assert.equal(m.netFuelCardUsd, 1.01);
});

test("Break-even solver works for both percentage and mileage models", () => {
  const pctSolved = solveBreakEvenTarget(PRESETS.lease_purchase_squeeze, 2000);
  assert.equal(pctSolved.payModel, "percentage");
  assert.equal(pctSolved.requiredGrossCreditUsd, 6521.28);
  const verifiedPct = auditOwnerOperatorSettlement({
    ...PRESETS.lease_purchase_squeeze,
    grossLinehaulUsd: pctSolved.requiredGrossLinehaulUsd
  });
  assert.ok(Math.abs(verifiedPct.netSettlementPayoutUsd - 2000) <= 0.02);

  const milSolved = solveBreakEvenTarget(PRESETS.regional_mileage, 2500);
  assert.equal(milSolved.payModel, "mileage");
  const verifiedMil = auditOwnerOperatorSettlement({
    ...PRESETS.regional_mileage,
    loadedMileRate: milSolved.requiredLoadedMileRate
  });
  assert.ok(Math.abs(verifiedMil.netSettlementPayoutUsd - 2500) <= 0.1);
});

test("Waterfall, CSV breakdown, and audit report contain expected reconciliation rows", () => {
  const m = auditOwnerOperatorSettlement(PRESETS.otr_pct_clean);
  assert.equal(m.waterfallSteps.length, 8);
  assert.equal(m.waterfallSteps[3].id, "gross");
  assert.equal(m.waterfallSteps[3].end, m.grossSettlementCreditUsd);
  assert.equal(m.waterfallSteps[7].id, "net");
  assert.equal(m.waterfallSteps[7].end, m.netSettlementPayoutUsd);

  const csv = buildSettlementCsv(m);
  assert.ok(csv.includes("GROSS SETTLEMENT CREDIT,6625.00"));
  assert.ok(csv.includes("NET WEEKLY SETTLEMENT PAYOUT (Pre-Tax 1099),3533.40"));
  assert.ok(csv.includes("Strong Tower Consulting, LLC"));

  const report = buildAuditReport(m);
  assert.ok(report.includes("STRONG TOWER CONSULTING, LLC - OWNER-OPERATOR SETTLEMENT AUDIT REPORT"));
  assert.ok(report.includes("$3,533.40"));
  assert.ok(report.includes("49 CFR 376.12 TRUTH-IN-LEASING AUDIT FLAGS"));
});

test("100% Node.js vs Python cross-runtime parity across all 5 presets (JSON, CSV, Report)", () => {
  for (const presetName of Object.keys(PRESETS)) {
    for (const fmt of ["json", "csv", "report"]) {
      const nodeOut = runNodeCli(["preset", presetName, "--format", fmt]);
      const pyOut = runPythonCli(["preset", presetName, "--format", fmt]);
      if (fmt === "json") {
        assert.deepEqual(JSON.parse(nodeOut), JSON.parse(pyOut), `JSON mismatch on ${presetName}`);
      } else {
        assert.equal(nodeOut, pyOut, `${fmt.toUpperCase()} mismatch on ${presetName}`);
      }
    }
  }
});

test("100% Node.js vs Python cross-runtime parity on sample files and breakeven CLI", () => {
  const sampleFiles = [
    "samples/otr_dry_van_80pct.json",
    "samples/lease_purchase_squeeze.json",
    "samples/regional_mileage.json",
    "samples/heavy_reefer_85pct.json",
    "samples/deficit_breakdown_week.json"
  ];
  for (const rel of sampleFiles) {
    const full = join(ROOT, rel);
    const nodeOut = JSON.parse(runNodeCli(["audit", "--file", full]));
    const pyOut = JSON.parse(runPythonCli(["audit", "--file", full]));
    assert.deepEqual(nodeOut, pyOut, `Sample JSON mismatch on ${rel}`);
  }

  const nodeBe = JSON.parse(runNodeCli(["breakeven", "--preset", "lease_purchase_squeeze", "--target-net", "2000"]));
  const pyBe = JSON.parse(runPythonCli(["breakeven", "--preset", "lease_purchase_squeeze", "--target-net", "2000"]));
  assert.deepEqual(nodeBe, pyBe);

  const nodeQuick = JSON.parse(
    runNodeCli([
      "quick",
      "--pay-model", "mileage",
      "--loaded-miles", "1850",
      "--empty-miles", "150",
      "--loaded-rate", "1.75",
      "--empty-rate", "1.10",
      "--billed-fsc", "980",
      "--fsc-pass", "90",
      "--fuel-gal", "310",
      "--pump-price", "5.388",
      "--fuel-disc", "0.40"
    ])
  );
  const pyQuick = JSON.parse(
    runPythonCli([
      "quick",
      "--pay-model", "mileage",
      "--loaded-miles", "1850",
      "--empty-miles", "150",
      "--loaded-rate", "1.75",
      "--empty-rate", "1.10",
      "--billed-fsc", "980",
      "--fsc-pass", "90",
      "--fuel-gal", "310",
      "--pump-price", "5.388",
      "--fuel-disc", "0.40"
    ])
  );
  assert.deepEqual(nodeQuick, pyQuick);
});
