/**
 * owner-operator-settlement-engine (Node.js ESM, zero dependencies)
 *
 * Weekly Owner-Operator 1099 Settlement Reconciliation & 49 CFR 376.12
 * Truth-in-Leasing Audit Engine.
 *
 * Author: Scott Elliott, Strong Tower Consulting, LLC (Forest City, Iowa)
 * Canonical Hub: https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor
 * License: MIT
 */

export const ENGINE_VERSION = "1.0.0";

export const EIA_DIESEL_BENCHMARKS_2026_11_30 = Object.freeze({
  weekEnding: "2026-11-30",
  source: "U.S. Energy Information Administration (Form EIA-888)",
  usAverage: 5.474,
  midwestPadd2: 5.388,
  gulfCoastPadd3: 5.104,
  california: 7.184
});

export const PRESETS = Object.freeze({
  otr_pct_clean: Object.freeze({
    id: "otr_pct_clean",
    label: "OTR Dry Van 80% Split",
    payModel: "percentage",
    weeklyLoads: 3,
    loadedMiles: 2180,
    emptyMiles: 240,
    grossLinehaulUsd: 6450,
    linehaulSplitPct: 80,
    loadedMileRate: 1.68,
    emptyMileRate: 1.20,
    billedFscUsd: 1240,
    fscPassThroughPct: 100,
    accessorialsUsd: 225,
    accessorialPassThroughPct: 100,
    fuelGallons: 368,
    pumpPricePerGal: 4.85,
    fuelDiscountPerGal: 0.45,
    fuelCardFeesUsd: 12,
    tractorLeaseUsd: 685,
    insuranceUsd: 265,
    eldFeeUsd: 45,
    platesIftaEscrowUsd: 140,
    maintReservePerMile: 0.12,
    cargoAdminUsd: 35
  }),
  lease_purchase_squeeze: Object.freeze({
    id: "lease_purchase_squeeze",
    label: "Lease-Purchase Squeeze (Audit Alert)",
    payModel: "percentage",
    weeklyLoads: 3,
    loadedMiles: 2050,
    emptyMiles: 410,
    grossLinehaulUsd: 5450,
    linehaulSplitPct: 75,
    loadedMileRate: 1.55,
    emptyMileRate: 0.0,
    billedFscUsd: 1120,
    fscPassThroughPct: 75,
    accessorialsUsd: 200,
    accessorialPassThroughPct: 75,
    fuelGallons: 418,
    pumpPricePerGal: 5.388,
    fuelDiscountPerGal: 0.15,
    fuelCardFeesUsd: 34,
    tractorLeaseUsd: 1095,
    insuranceUsd: 365,
    eldFeeUsd: 65,
    platesIftaEscrowUsd: 185,
    maintReservePerMile: 0.18,
    cargoAdminUsd: 145
  }),
  regional_mileage: Object.freeze({
    id: "regional_mileage",
    label: "Regional Mileage ($1.68 / $1.20)",
    payModel: "mileage",
    weeklyLoads: 5,
    loadedMiles: 1920,
    emptyMiles: 280,
    grossLinehaulUsd: 5900,
    linehaulSplitPct: 80,
    loadedMileRate: 1.68,
    emptyMileRate: 1.20,
    billedFscUsd: 1150,
    fscPassThroughPct: 100,
    accessorialsUsd: 310,
    accessorialPassThroughPct: 100,
    fuelGallons: 332,
    pumpPricePerGal: 5.104,
    fuelDiscountPerGal: 0.50,
    fuelCardFeesUsd: 8,
    tractorLeaseUsd: 0,
    insuranceUsd: 245,
    eldFeeUsd: 35,
    platesIftaEscrowUsd: 120,
    maintReservePerMile: 0.10,
    cargoAdminUsd: 25
  }),
  heavy_reefer_85: Object.freeze({
    id: "heavy_reefer_85",
    label: "Reefer O/O 85% Split",
    payModel: "percentage",
    weeklyLoads: 2,
    loadedMiles: 2420,
    emptyMiles: 190,
    grossLinehaulUsd: 7850,
    linehaulSplitPct: 85,
    loadedMileRate: 1.95,
    emptyMileRate: 1.40,
    billedFscUsd: 1620,
    fscPassThroughPct: 100,
    accessorialsUsd: 425,
    accessorialPassThroughPct: 100,
    fuelGallons: 445,
    pumpPricePerGal: 5.474,
    fuelDiscountPerGal: 0.55,
    fuelCardFeesUsd: 15,
    tractorLeaseUsd: 820,
    insuranceUsd: 315,
    eldFeeUsd: 50,
    platesIftaEscrowUsd: 160,
    maintReservePerMile: 0.15,
    cargoAdminUsd: 50
  }),
  deficit_breakdown_week: Object.freeze({
    id: "deficit_breakdown_week",
    label: "Breakdown Deficit Week (Negative Balance)",
    payModel: "percentage",
    weeklyLoads: 1,
    loadedMiles: 680,
    emptyMiles: 140,
    grossLinehaulUsd: 1850,
    linehaulSplitPct: 78,
    loadedMileRate: 1.60,
    emptyMileRate: 0.0,
    billedFscUsd: 360,
    fscPassThroughPct: 85,
    accessorialsUsd: 0,
    accessorialPassThroughPct: 100,
    fuelGallons: 138,
    pumpPricePerGal: 5.388,
    fuelDiscountPerGal: 0.20,
    fuelCardFeesUsd: 22,
    tractorLeaseUsd: 985,
    insuranceUsd: 340,
    eldFeeUsd: 60,
    platesIftaEscrowUsd: 165,
    maintReservePerMile: 0.15,
    cargoAdminUsd: 85
  })
});

// Exact decimal arithmetic using BigInt for 100% parity with Python Decimal ROUND_HALF_UP
function toDec(val) {
  let s = typeof val === "string" ? val.trim() : String(val);
  if (s === "" || s === "NaN" || s === "Infinity" || s === "-Infinity") {
    return { m: 0n, e: 0 };
  }
  let neg = false;
  if (s.startsWith("-")) {
    neg = true;
    s = s.slice(1);
  } else if (s.startsWith("+")) {
    s = s.slice(1);
  }
  let exp = 0;
  const eIdx = s.search(/[eE]/);
  if (eIdx !== -1) {
    exp = parseInt(s.slice(eIdx + 1), 10);
    s = s.slice(0, eIdx);
  }
  const dotIdx = s.indexOf(".");
  let digits = s;
  let fracLen = 0;
  if (dotIdx !== -1) {
    fracLen = s.length - dotIdx - 1;
    digits = s.slice(0, dotIdx) + s.slice(dotIdx + 1);
  }
  digits = digits.replace(/^0+/, "") || "0";
  let m = BigInt(digits);
  if (neg && m !== 0n) m = -m;
  let scale = fracLen - exp;
  if (scale < 0) {
    m *= 10n ** BigInt(-scale);
    scale = 0;
  }
  return { m, e: scale };
}

function decAdd(a, b) {
  if (a.e === b.e) return { m: a.m + b.m, e: a.e };
  if (a.e < b.e) return { m: a.m * (10n ** BigInt(b.e - a.e)) + b.m, e: b.e };
  return { m: a.m + b.m * (10n ** BigInt(a.e - b.e)), e: a.e };
}

function decSub(a, b) {
  return decAdd(a, { m: -b.m, e: b.e });
}

function decMul(a, b) {
  return { m: a.m * b.m, e: a.e + b.e };
}

function decRoundToScaled(d, dp) {
  if (d.e <= dp) {
    return d.m * (10n ** BigInt(dp - d.e));
  }
  const diff = d.e - dp;
  const scale = 10n ** BigInt(diff);
  const neg = d.m < 0n;
  const absM = neg ? -d.m : d.m;
  const rounded = (absM * 2n + scale) / (2n * scale);
  return neg ? -rounded : rounded;
}

function decDivRoundToScaled(a, b, dp) {
  if (b.m === 0n) return 0n;
  const neg = (a.m < 0n) !== (b.m < 0n);
  let num = a.m < 0n ? -a.m : a.m;
  let den = b.m < 0n ? -b.m : b.m;
  const shift = b.e + dp - a.e;
  if (shift >= 0) {
    num *= 10n ** BigInt(shift);
  } else {
    den *= 10n ** BigInt(-shift);
  }
  const rounded = (num * 2n + den) / (2n * den);
  return neg && rounded !== 0n ? -rounded : rounded;
}

function scaledToNumber(scaled, dp) {
  if (scaled === 0n) return 0;
  const neg = scaled < 0n;
  const absStr = (neg ? -scaled : scaled).toString();
  if (dp === 0) return Number((neg ? "-" : "") + absStr);
  const padded = absStr.padStart(dp + 1, "0");
  const intPart = padded.slice(0, padded.length - dp);
  const fracPart = padded.slice(padded.length - dp);
  return Number((neg ? "-" : "") + intPart + "." + fracPart);
}

function roundDec(d, dp) {
  return scaledToNumber(decRoundToScaled(d, dp), dp);
}

function divRoundDec(a, b, dp) {
  return scaledToNumber(decDivRoundToScaled(a, b, dp), dp);
}

function roundNum(n, dp) {
  return roundDec(toDec(n), dp);
}

function round2(n) {
  return roundNum(n, 2);
}

function round3(n) {
  return roundNum(n, 3);
}

function round4(n) {
  return roundNum(n, 4);
}

function addCommas(intStr) {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatFixed(n, dp = 2) {
  const scaled = decRoundToScaled(toDec(n), dp);
  const neg = scaled < 0n;
  const absStr = (neg ? -scaled : scaled).toString();
  if (dp === 0) return (neg ? "-" : "") + absStr;
  const padded = absStr.padStart(dp + 1, "0");
  return (neg ? "-" : "") + padded.slice(0, padded.length - dp) + "." + padded.slice(padded.length - dp);
}

export function formatMoney(n, dp = 2) {
  const scaled = decRoundToScaled(toDec(n), dp);
  const neg = scaled < 0n;
  const absStr = (neg ? -scaled : scaled).toString();
  if (dp === 0) {
    return (neg ? "-$" : "$") + addCommas(absStr);
  }
  const padded = absStr.padStart(dp + 1, "0");
  const intPart = addCommas(padded.slice(0, padded.length - dp));
  const fracPart = padded.slice(padded.length - dp);
  return (neg ? "-$" : "$") + intPart + "." + fracPart;
}

export function formatInteger(n) {
  const scaled = decRoundToScaled(toDec(n), 0);
  const neg = scaled < 0n;
  const absStr = (neg ? -scaled : scaled).toString();
  return (neg ? "-" : "") + addCommas(absStr);
}

function clampNum(v, min, max, fallback) {
  if (v === undefined || v === null || v === "") return fallback;
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  if (n < min) return min;
  if (n > max) return max;
  return n;
}

/**
 * Audit a weekly owner-operator settlement statement under Percentage-of-Linehaul
 * or Loaded/Empty Mileage pay models and evaluate 49 CFR 376.12 Truth-in-Leasing flags.
 *
 * @param {object} raw
 * @returns {object}
 */
export function auditOwnerOperatorSettlement(raw = {}) {
  const inp = raw && typeof raw === "object" ? raw : {};

  const payModel = inp.payModel === "mileage" ? "mileage" : "percentage";
  const weeklyLoads = Math.max(1, Math.round(clampNum(inp.weeklyLoads, 1, 50, 3)));
  const loadedMiles = roundNum(clampNum(inp.loadedMiles, 1, 10000, 2180), 2);
  const emptyMiles = roundNum(clampNum(inp.emptyMiles, 0, 5000, 240), 2);
  const totalMiles = roundNum(decAdd(toDec(loadedMiles), toDec(emptyMiles)).m === 0n ? 0 : roundDec(decAdd(toDec(loadedMiles), toDec(emptyMiles)), 2), 2);
  const deadheadPct = totalMiles > 0 ? divRoundDec(decMul(toDec(emptyMiles), toDec(100)), toDec(totalMiles), 2) : 0;

  const grossLinehaulUsd = round2(clampNum(inp.grossLinehaulUsd, 0, 50000, 6450));
  const linehaulSplitPct = round2(clampNum(inp.linehaulSplitPct, 10, 100, 80));
  const loadedMileRate = round4(clampNum(inp.loadedMileRate, 0, 10, 1.68));
  const emptyMileRate = round4(clampNum(inp.emptyMileRate, 0, 10, 1.20));

  const billedFscUsd = round2(clampNum(inp.billedFscUsd, 0, 15000, 1240));
  const fscPassThroughPct = round2(clampNum(inp.fscPassThroughPct, 0, 100, 100));
  const accessorialsUsd = round2(clampNum(inp.accessorialsUsd, 0, 10000, 225));
  const accessorialPassThroughPct = round2(clampNum(inp.accessorialPassThroughPct, 0, 100, 100));

  // 1. Settlement Credits
  let basePayCreditUsd = 0;
  let loadedMilePayUsd = 0;
  let emptyMilePayUsd = 0;
  if (payModel === "percentage") {
    basePayCreditUsd = divRoundDec(decMul(toDec(grossLinehaulUsd), toDec(linehaulSplitPct)), toDec(100), 2);
  } else {
    loadedMilePayUsd = roundDec(decMul(toDec(loadedMiles), toDec(loadedMileRate)), 2);
    emptyMilePayUsd = roundDec(decMul(toDec(emptyMiles), toDec(emptyMileRate)), 2);
    basePayCreditUsd = roundDec(decAdd(toDec(loadedMilePayUsd), toDec(emptyMilePayUsd)), 2);
  }

  const fscCreditUsd = divRoundDec(decMul(toDec(billedFscUsd), toDec(fscPassThroughPct)), toDec(100), 2);
  const fscRetainedUsd = roundDec(decSub(toDec(billedFscUsd), toDec(fscCreditUsd)), 2);
  const accessorialCreditUsd = divRoundDec(decMul(toDec(accessorialsUsd), toDec(accessorialPassThroughPct)), toDec(100), 2);
  const accessorialRetainedUsd = roundDec(decSub(toDec(accessorialsUsd), toDec(accessorialCreditUsd)), 2);
  const grossSettlementCreditUsd = roundDec(
    decAdd(decAdd(toDec(basePayCreditUsd), toDec(fscCreditUsd)), toDec(accessorialCreditUsd)),
    2
  );

  // 2. Fuel Card & Network Rebates
  const fuelGallons = round2(clampNum(inp.fuelGallons, 0, 2000, 368));
  const pumpPricePerGal = round3(clampNum(inp.pumpPricePerGal, 0, 15, 4.85));
  const clampedDisc = clampNum(inp.fuelDiscountPerGal, 0, 3, 0.45);
  const fuelDiscountPerGal = round3(Math.min(pumpPricePerGal, clampedDisc));
  const netPricePerGal = Math.max(0, roundDec(decSub(toDec(pumpPricePerGal), toDec(fuelDiscountPerGal)), 3));

  const grossFuelRetailUsd = roundDec(decMul(toDec(fuelGallons), toDec(pumpPricePerGal)), 2);
  const fuelRebateSavingsUsd = roundDec(decMul(toDec(fuelGallons), toDec(fuelDiscountPerGal)), 2);
  const netFuelCardUsd = roundDec(decMul(toDec(fuelGallons), toDec(netPricePerGal)), 2);
  const fuelCardFeesUsd = round2(clampNum(inp.fuelCardFeesUsd, 0, 500, 12));
  const totalFuelDeductionUsd = roundDec(decAdd(toDec(netFuelCardUsd), toDec(fuelCardFeesUsd)), 2);
  const effectiveMpg = fuelGallons > 0 ? divRoundDec(toDec(totalMiles), toDec(fuelGallons), 2) : 0;

  // 3. Recurring Fixed & Variable Deductions
  const tractorLeaseUsd = round2(clampNum(inp.tractorLeaseUsd, 0, 5000, 685));
  const insuranceUsd = round2(clampNum(inp.insuranceUsd, 0, 2000, 265));
  const eldFeeUsd = round2(clampNum(inp.eldFeeUsd, 0, 500, 45));
  const platesIftaEscrowUsd = round2(clampNum(inp.platesIftaEscrowUsd, 0, 1000, 140));
  const maintReservePerMile = round4(clampNum(inp.maintReservePerMile, 0, 1.0, 0.12));
  const maintReserveTotalUsd = roundDec(decMul(toDec(maintReservePerMile), toDec(totalMiles)), 2);
  const cargoAdminUsd = round2(clampNum(inp.cargoAdminUsd, 0, 2000, 35));

  const fixedDeductionsUsd = roundDec(
    decAdd(
      decAdd(decAdd(decAdd(toDec(tractorLeaseUsd), toDec(insuranceUsd)), toDec(eldFeeUsd)), toDec(platesIftaEscrowUsd)),
      toDec(cargoAdminUsd)
    ),
    2
  );
  const variableDeductionsUsd = roundDec(decAdd(toDec(totalFuelDeductionUsd), toDec(maintReserveTotalUsd)), 2);
  const totalDeductionsUsd = roundDec(decAdd(toDec(fixedDeductionsUsd), toDec(variableDeductionsUsd)), 2);

  // 4. Net Payout, Per-Mile KPIs & Tax Memo
  const netSettlementPayoutUsd = roundDec(decSub(toDec(grossSettlementCreditUsd), toDec(totalDeductionsUsd)), 2);
  const annualizedNetUsd = roundDec(decMul(toDec(netSettlementPayoutUsd), toDec(50)), 2);
  const estTaxSetAsideUsd = netSettlementPayoutUsd > 0 ? roundDec(decMul(toDec(netSettlementPayoutUsd), toDec("0.28")), 2) : 0;
  const estAfterTaxCashUsd = roundDec(decSub(toDec(netSettlementPayoutUsd), toDec(estTaxSetAsideUsd)), 2);

  const grossPerLoadedMi = loadedMiles > 0 ? divRoundDec(toDec(grossSettlementCreditUsd), toDec(loadedMiles), 2) : 0;
  const grossPerTotalMi = totalMiles > 0 ? divRoundDec(toDec(grossSettlementCreditUsd), toDec(totalMiles), 2) : 0;
  const netTakeHomePerTotalMi = totalMiles > 0 ? divRoundDec(toDec(netSettlementPayoutUsd), toDec(totalMiles), 2) : 0;
  const netTakeHomePerLoadedMi = loadedMiles > 0 ? divRoundDec(toDec(netSettlementPayoutUsd), toDec(loadedMiles), 2) : 0;
  const dedPerTotalMi = totalMiles > 0 ? divRoundDec(toDec(totalDeductionsUsd), toDec(totalMiles), 2) : 0;
  const netPerLoadUsd = weeklyLoads > 0 ? divRoundDec(toDec(netSettlementPayoutUsd), toDec(weeklyLoads), 2) : 0;

  const fuelToGrossPct = grossSettlementCreditUsd > 0
    ? divRoundDec(decMul(toDec(totalFuelDeductionUsd), toDec(100)), toDec(grossSettlementCreditUsd), 2)
    : 0;
  const deductionRatioPct = grossSettlementCreditUsd > 0
    ? divRoundDec(decMul(toDec(totalDeductionsUsd), toDec(100)), toDec(grossSettlementCreditUsd), 2)
    : 0;
  const takeHomePct = grossSettlementCreditUsd > 0
    ? divRoundDec(decMul(toDec(netSettlementPayoutUsd), toDec(100)), toDec(grossSettlementCreditUsd), 2)
    : 0;

  // 5. 49 CFR 376.12 Truth-in-Leasing & Settlement Audit Flags
  const auditFlags = [];
  let criticalFlagCount = 0;

  if (netSettlementPayoutUsd < 0) {
    criticalFlagCount += 1;
    auditFlags.push({
      code: "NEGATIVE_SETTLEMENT",
      severity: "high",
      tag: "NEGATIVE SETTLEMENT",
      citation: "Cash Flow Critical",
      title: `Deficit Settlement Balance (-$${formatFixed(Math.abs(netSettlementPayoutUsd), 2)})`,
      detail: `Weekly deductions ($${formatFixed(totalDeductionsUsd, 2)}) exceed gross credits ($${formatFixed(grossSettlementCreditUsd, 2)}), creating a negative balance carry-forward into next week.`
    });
  }

  if (deductionRatioPct > 65) {
    criticalFlagCount += 1;
    auditFlags.push({
      code: "HIGH_DEDUCTION_RATIO",
      severity: deductionRatioPct > 80 ? "high" : "warn",
      tag: "DEDUCTIONS > 65%",
      citation: "Cash-Flow Risk",
      title: `High Deduction-to-Gross Ratio (${formatFixed(deductionRatioPct, 1)}% of Gross Credit)`,
      detail: `Deductions consume ${formatFixed(deductionRatioPct, 1)}% of gross settlement credits (above the 65% stability ceiling). Fixed weekly obligations of $${formatFixed(fixedDeductionsUsd, 2)} leave minimal cushion for maintenance downtime or low-mile weeks.`
    });
  }

  if (billedFscUsd > 0 && fscPassThroughPct < 100) {
    criticalFlagCount += 1;
    const annualFscRetained = roundDec(decMul(toDec(fscRetainedUsd), toDec(50)), 0);
    auditFlags.push({
      code: "INCOMPLETE_FSC_PASS_THROUGH",
      severity: "high",
      tag: "49 CFR 376.12(d)/(g)",
      citation: "49 CFR 376.12(d)",
      title: `Incomplete Fuel Surcharge Pass-Through (${formatFixed(fscPassThroughPct, 0)}% Paid, $${formatFixed(fscRetainedUsd, 2)} Withheld)`,
      detail: `Carrier retained $${formatFixed(fscRetainedUsd, 2)}/wk ($${formatInteger(annualFscRetained)}/yr) of billed customer FSC while the truck absorbed 100% of fuel cost. Confirm explicit written FSC lease terms under 49 CFR 376.12(d) and request rated freight bills under 376.12(g).`
    });
  }

  if (accessorialsUsd > 0 && accessorialPassThroughPct < 100) {
    auditFlags.push({
      code: "PARTIAL_ACCESSORIAL_PASS_THROUGH",
      severity: "warn",
      tag: "49 CFR 376.12(d)",
      citation: "49 CFR 376.12(d)",
      title: `Partial Accessorial Pass-Through ($${formatFixed(accessorialRetainedUsd, 2)} Retained by Carrier)`,
      detail: `Only ${formatFixed(accessorialPassThroughPct, 0)}% of billed detention, layover, or stop-off pay ($${formatFixed(accessorialCreditUsd, 2)} of $${formatFixed(accessorialsUsd, 2)}) was credited on this settlement.`
    });
  }

  if (maintReserveTotalUsd > 0 || platesIftaEscrowUsd > 0) {
    const escrowTotal = roundDec(decAdd(toDec(maintReserveTotalUsd), toDec(platesIftaEscrowUsd)), 2);
    auditFlags.push({
      code: "ESCROW_ACCOUNTING_REMINDER",
      severity: "info",
      tag: "49 CFR 376.12(k)",
      citation: "49 CFR 376.12(k)",
      title: `Escrow Accounting, Interest & 45-Day Refund Reminder ($${formatFixed(escrowTotal, 2)}/wk Escrowed)`,
      detail: `Under 49 CFR 376.12(k), escrowed maintenance ($${formatFixed(maintReserveTotalUsd, 2)}) and plates/IFTA ($${formatFixed(platesIftaEscrowUsd, 2)}) require itemized ledger statements, quarterly interest (91-day Treasury bill rate), and final balance refund within 45 days of lease termination.`
    });
  }

  if (payModel === "percentage") {
    auditFlags.push({
      code: "RATED_FREIGHT_BILL_RIGHT",
      severity: "info",
      tag: "49 CFR 376.12(g)",
      citation: "49 CFR 376.12(g)",
      title: "Right to Inspect Rated Freight Bills on Percentage Settlements",
      detail: `Because pay is calculated at ${formatFixed(linehaulSplitPct, 1)}% of gross linehaul ($${formatFixed(grossLinehaulUsd, 2)}), 49 CFR 376.12(g) entitles the contractor to copies of rated freight bills or shipper rate confirmations to verify gross revenue before settlement.`
    });
  }

  if (fixedDeductionsUsd > 0) {
    auditFlags.push({
      code: "CHARGEBACK_INSURANCE_VERIFICATION",
      severity: "info",
      tag: "49 CFR 376.12(h)/(j)",
      citation: "49 CFR 376.12(h)",
      title: `Chargeback & Third-Party Insurance Invoice Verification ($${formatFixed(fixedDeductionsUsd, 2)}/wk)`,
      detail: "Under 49 CFR 376.12(h) and (j), all recurring deductions (lease, insurance, ELD, cargo/admin) must be listed in the written lease, with copies of insurance policies and vendor invoices supplied upon contractor request."
    });
  }

  if (fuelToGrossPct > 35 || (fuelGallons > 0 && fuelDiscountPerGal < 0.25)) {
    auditFlags.push({
      code: "FUEL_EFFICIENCY_ALERT",
      severity: "warn",
      tag: "FUEL EFFICIENCY",
      citation: "Fuel Audit",
      title: `Elevated Fuel-to-Gross Ratio (${formatFixed(fuelToGrossPct, 1)}%) or Low Network Rebate ($${formatFixed(fuelDiscountPerGal, 2)}/gal)`,
      detail: `Net fuel card charges ($${formatFixed(totalFuelDeductionUsd, 2)}) equal ${formatFixed(fuelToGrossPct, 1)}% of gross credit at ${formatFixed(effectiveMpg, 2)} MPG. Verify cost-plus fuel card discounts (strong fleet networks typically return $0.35 to $0.65/gal off retail pump).`
    });
  }

  if (deadheadPct > 15 || (payModel === "mileage" && emptyMiles > 0 && emptyMileRate === 0)) {
    const emptyMaintUsd = roundDec(decMul(toDec(emptyMiles), toDec(maintReservePerMile)), 2);
    auditFlags.push({
      code: "DEADHEAD_DRAG_ALERT",
      severity: "warn",
      tag: "DEADHEAD DRAG",
      citation: "Empty Miles",
      title: `High Deadhead Percentage (${formatFixed(deadheadPct, 1)}%, ${formatInteger(emptyMiles)} Empty Miles)`,
      detail: `${formatInteger(emptyMiles)} empty reposition miles dilute gross credit from $${formatFixed(grossPerLoadedMi, 2)}/loaded mi down to $${formatFixed(grossPerTotalMi, 2)}/total mi while still accruing fuel burn and $${formatFixed(emptyMaintUsd, 2)} in maintenance reserve.`
    });
  }

  if (criticalFlagCount === 0 && deductionRatioPct <= 65 && fscPassThroughPct === 100) {
    auditFlags.unshift({
      code: "CLEAN_STRUCTURE",
      severity: "good",
      tag: "CLEAN STRUCTURE",
      citation: "Audit Pass",
      title: "Balanced Settlement Structure & 100% FSC Pass-Through",
      detail: `Deductions (${formatFixed(deductionRatioPct, 1)}% of gross) stay well below the 65% squeeze line, 100% of billed FSC passes through, and pre-tax take-home reaches $${formatFixed(netTakeHomePerTotalMi, 2)}/total mile (reserve ~28% or $${formatFixed(estTaxSetAsideUsd, 2)}/wk for 1099-NEC quarterly taxes).`
    });
  }

  // 6. Waterfall Steps
  const waterfallSteps = [];
  let run = toDec(0);

  waterfallSteps.push({
    id: "base",
    label: payModel === "percentage" ? "Linehaul %" : "Mileage Pay",
    kind: "credit",
    delta: basePayCreditUsd,
    start: 0,
    end: basePayCreditUsd,
    note: payModel === "percentage"
      ? `${linehaulSplitPct}% of $${formatFixed(grossLinehaulUsd, 2)} gross linehaul.`
      : `$${formatFixed(loadedMileRate, 2)} x ${loadedMiles} ld mi + $${formatFixed(emptyMileRate, 2)} x ${emptyMiles} empty mi.`
  });
  run = toDec(basePayCreditUsd);

  const afterFsc = roundDec(decAdd(run, toDec(fscCreditUsd)), 2);
  waterfallSteps.push({
    id: "fsc",
    label: "FSC Credit",
    kind: "credit",
    delta: fscCreditUsd,
    start: roundDec(run, 2),
    end: afterFsc,
    note: `${fscPassThroughPct}% of $${formatFixed(billedFscUsd, 2)} billed fuel surcharge.`
  });
  run = toDec(afterFsc);

  const afterAcc = roundDec(decAdd(run, toDec(accessorialCreditUsd)), 2);
  waterfallSteps.push({
    id: "acc",
    label: "Accessorials",
    kind: "credit",
    delta: accessorialCreditUsd,
    start: roundDec(run, 2),
    end: afterAcc,
    note: `${accessorialPassThroughPct}% of $${formatFixed(accessorialsUsd, 2)} detention, layover, and stop pay.`
  });
  run = toDec(afterAcc);

  waterfallSteps.push({
    id: "gross",
    label: "Gross Credit",
    kind: "subtotal",
    delta: grossSettlementCreditUsd,
    start: 0,
    end: grossSettlementCreditUsd,
    note: "Total weekly settlement credits before fuel and recurring deductions."
  });

  const afterFuel = roundDec(decSub(run, toDec(totalFuelDeductionUsd)), 2);
  waterfallSteps.push({
    id: "fuel",
    label: "Net Fuel",
    kind: "fuel",
    delta: roundDec(decSub(toDec(0), toDec(totalFuelDeductionUsd)), 2),
    start: roundDec(run, 2),
    end: afterFuel,
    note: `${fuelGallons} gal @ $${formatFixed(netPricePerGal, 3)}/gal net (after $${formatFixed(fuelDiscountPerGal, 2)}/gal rebate) + $${formatFixed(fuelCardFeesUsd, 2)} card fees.`
  });
  run = toDec(afterFuel);

  const equipIns = roundDec(decAdd(toDec(tractorLeaseUsd), toDec(insuranceUsd)), 2);
  const afterEquip = roundDec(decSub(run, toDec(equipIns)), 2);
  waterfallSteps.push({
    id: "equip",
    label: "Lease & Ins",
    kind: "ded",
    delta: roundDec(decSub(toDec(0), toDec(equipIns)), 2),
    start: roundDec(run, 2),
    end: afterEquip,
    note: `Tractor lease/payment ($${formatFixed(tractorLeaseUsd, 2)}) + Phys Damage/Bobtail/Occ-Acc insurance ($${formatFixed(insuranceUsd, 2)}).`
  });
  run = toDec(afterEquip);

  const escrowAdm = roundDec(
    decAdd(decAdd(decAdd(toDec(maintReserveTotalUsd), toDec(platesIftaEscrowUsd)), toDec(eldFeeUsd)), toDec(cargoAdminUsd)),
    2
  );
  const afterEscrow = roundDec(decSub(run, toDec(escrowAdm)), 2);
  waterfallSteps.push({
    id: "escrow",
    label: "Escrow & Fees",
    kind: "ded",
    delta: roundDec(decSub(toDec(0), toDec(escrowAdm)), 2),
    start: roundDec(run, 2),
    end: afterEscrow,
    note: `Maint reserve ($${formatFixed(maintReserveTotalUsd, 2)}) + Plates/IFTA ($${formatFixed(platesIftaEscrowUsd, 2)}) + ELD ($${formatFixed(eldFeeUsd, 2)}) + Cargo/Admin ($${formatFixed(cargoAdminUsd, 2)}).`
  });

  waterfallSteps.push({
    id: "net",
    label: "Net Payout",
    kind: netSettlementPayoutUsd >= 0 ? "net_pos" : "net_neg",
    delta: netSettlementPayoutUsd,
    start: 0,
    end: netSettlementPayoutUsd,
    note: `Pre-tax 1099 net weekly settlement ($${formatFixed(netTakeHomePerTotalMi, 2)}/total mile; est. 28% tax reserve: $${formatFixed(estTaxSetAsideUsd, 2)}).`
  });

  // 7. Health Classification
  let healthBand = "Healthy Take-Home";
  let healthClass = "good";
  if (netSettlementPayoutUsd < 0) {
    healthBand = "Negative / Deficit Settlement";
    healthClass = "loss";
  } else if (deductionRatioPct > 65 || netTakeHomePerTotalMi < 0.85) {
    healthBand = "Margin Squeeze / Audit Warning";
    healthClass = "warn";
  }

  const normalizedInputs = {
    payModel,
    weeklyLoads,
    loadedMiles,
    emptyMiles,
    grossLinehaulUsd,
    linehaulSplitPct,
    loadedMileRate,
    emptyMileRate,
    billedFscUsd,
    fscPassThroughPct,
    accessorialsUsd,
    accessorialPassThroughPct,
    fuelGallons,
    pumpPricePerGal,
    fuelDiscountPerGal,
    fuelCardFeesUsd,
    tractorLeaseUsd,
    insuranceUsd,
    eldFeeUsd,
    platesIftaEscrowUsd,
    maintReservePerMile,
    cargoAdminUsd
  };

  const result = {
    engineVersion: ENGINE_VERSION,
    inputs: normalizedInputs,
    totalMiles,
    deadheadPct,
    basePayCreditUsd,
    loadedMilePayUsd,
    emptyMilePayUsd,
    fscCreditUsd,
    fscRetainedUsd,
    accessorialCreditUsd,
    accessorialRetainedUsd,
    grossSettlementCreditUsd,
    netPricePerGal,
    grossFuelRetailUsd,
    fuelRebateSavingsUsd,
    netFuelCardUsd,
    totalFuelDeductionUsd,
    effectiveMpg,
    maintReserveTotalUsd,
    fixedDeductionsUsd,
    variableDeductionsUsd,
    totalDeductionsUsd,
    netSettlementPayoutUsd,
    annualizedNetUsd,
    estTaxSetAsideUsd,
    estAfterTaxCashUsd,
    grossPerLoadedMi,
    grossPerTotalMi,
    netTakeHomePerTotalMi,
    netTakeHomePerLoadedMi,
    dedPerTotalMi,
    netPerLoadUsd,
    fuelToGrossPct,
    deductionRatioPct,
    takeHomePct,
    healthBand,
    healthClass,
    criticalFlagCount,
    auditFlags,
    waterfallSteps
  };

  result.ledgerItems = buildLedgerItems(result);
  return result;
}

/**
 * Build itemized settlement reconciliation ledger rows.
 *
 * @param {object} m
 * @returns {Array<object>}
 */
export function buildLedgerItems(m) {
  const items = [];
  const inp = m.inputs;

  if (inp.payModel === "percentage") {
    items.push({
      category: "Credit",
      lineItem: `Linehaul Credit (${inp.linehaulSplitPct}% of ${formatMoney(inp.grossLinehaulUsd)})`,
      weeklyUsd: m.basePayCreditUsd
    });
  } else {
    items.push({
      category: "Credit",
      lineItem: `Loaded Mileage Pay (${formatInteger(inp.loadedMiles)} mi @ $${formatFixed(inp.loadedMileRate, 2)}/mi)`,
      weeklyUsd: m.loadedMilePayUsd
    });
    items.push({
      category: "Credit",
      lineItem: `Empty / Deadhead Pay (${formatInteger(inp.emptyMiles)} mi @ $${formatFixed(inp.emptyMileRate, 2)}/mi)`,
      weeklyUsd: m.emptyMilePayUsd
    });
  }

  items.push({
    category: "Credit",
    lineItem: `Fuel Surcharge Pass-Through (${inp.fscPassThroughPct}% of ${formatMoney(inp.billedFscUsd)})`,
    weeklyUsd: m.fscCreditUsd
  });
  items.push({
    category: "Credit",
    lineItem: `Accessorials: Detention / Layover / Stop (${inp.accessorialPassThroughPct}%)`,
    weeklyUsd: m.accessorialCreditUsd
  });
  items.push({
    category: "Subtotal",
    lineItem: "GROSS SETTLEMENT CREDIT",
    weeklyUsd: m.grossSettlementCreditUsd
  });

  items.push({
    category: "Variable Deduction",
    lineItem: `Net Fuel Card (${inp.fuelGallons} gal @ $${formatFixed(m.netPricePerGal, 3)}/gal net)`,
    weeklyUsd: roundDec(decSub(toDec(0), toDec(m.netFuelCardUsd)), 2)
  });
  if (inp.fuelCardFeesUsd > 0) {
    items.push({
      category: "Variable Deduction",
      lineItem: "Fuel Card / Cash Advance Fees",
      weeklyUsd: roundDec(decSub(toDec(0), toDec(inp.fuelCardFeesUsd)), 2)
    });
  }
  items.push({
    category: "Variable Deduction",
    lineItem: `Maintenance Reserve Escrow ($${formatFixed(inp.maintReservePerMile, 2)}/mi x ${formatInteger(m.totalMiles)} mi)`,
    weeklyUsd: roundDec(decSub(toDec(0), toDec(m.maintReserveTotalUsd)), 2)
  });

  items.push({
    category: "Fixed Deduction",
    lineItem: "Tractor Lease / Equipment Payment",
    weeklyUsd: roundDec(decSub(toDec(0), toDec(inp.tractorLeaseUsd)), 2)
  });
  items.push({
    category: "Fixed Deduction",
    lineItem: "Insurance (Phys Damage / Bobtail / Occ-Acc)",
    weeklyUsd: roundDec(decSub(toDec(0), toDec(inp.insuranceUsd)), 2)
  });
  items.push({
    category: "Fixed Deduction",
    lineItem: "ELD / Satellite / Telematics Fee",
    weeklyUsd: roundDec(decSub(toDec(0), toDec(inp.eldFeeUsd)), 2)
  });
  items.push({
    category: "Fixed Deduction",
    lineItem: "Plates / Permits / IFTA / HVUT Escrow",
    weeklyUsd: roundDec(decSub(toDec(0), toDec(inp.platesIftaEscrowUsd)), 2)
  });
  items.push({
    category: "Fixed Deduction",
    lineItem: "Cargo Insurance / Admin / Misc Chargebacks",
    weeklyUsd: roundDec(decSub(toDec(0), toDec(inp.cargoAdminUsd)), 2)
  });
  items.push({
    category: "Subtotal",
    lineItem: `TOTAL DEDUCTIONS (${formatFixed(m.deductionRatioPct, 1)}% of Gross)`,
    weeklyUsd: roundDec(decSub(toDec(0), toDec(m.totalDeductionsUsd)), 2)
  });

  items.push({
    category: "Net Payout",
    lineItem: "NET WEEKLY SETTLEMENT PAYOUT (Pre-Tax 1099)",
    weeklyUsd: m.netSettlementPayoutUsd
  });
  items.push({
    category: "Tax Memo",
    lineItem: "Memo: Estimated 28% 1099-NEC Tax Set-Aside",
    weeklyUsd: roundDec(decSub(toDec(0), toDec(m.estTaxSetAsideUsd)), 2)
  });
  items.push({
    category: "Tax Memo",
    lineItem: "Memo: Estimated After-Tax Cash Retained",
    weeklyUsd: m.estAfterTaxCashUsd
  });

  const gr = toDec(m.grossSettlementCreditUsd);
  const lm = toDec(inp.loadedMiles);
  const tm = toDec(m.totalMiles);

  return items.map((it) => {
    const amt = toDec(it.weeklyUsd);
    return {
      category: it.category,
      lineItem: it.lineItem,
      weeklyUsd: it.weeklyUsd,
      pctOfGross: m.grossSettlementCreditUsd > 0 ? divRoundDec(decMul(amt, toDec(100)), gr, 2) : 0,
      usdPerLoadedMile: inp.loadedMiles > 0 ? divRoundDec(amt, lm, 4) : 0,
      usdPerTotalMile: m.totalMiles > 0 ? divRoundDec(amt, tm, 4) : 0,
      annualized50WkUsd: roundDec(decMul(amt, toDec(50)), 2)
    };
  });
}

/**
 * Solve the minimum gross weekly linehaul (percentage mode) or loaded mile rate
 * (mileage mode) required to achieve a target weekly net 1099 payout.
 *
 * @param {object} raw
 * @param {number} targetNetUsd
 * @returns {object}
 */
export function solveBreakEvenTarget(raw = {}, targetNetUsd = 0) {
  const baseline = auditOwnerOperatorSettlement(raw);
  const target = round2(clampNum(targetNetUsd, 0, 50000, 0));
  const requiredGrossCredit = roundDec(decAdd(toDec(baseline.totalDeductionsUsd), toDec(target)), 2);
  const requiredBaseCredit = Math.max(
    0,
    roundDec(decSub(decSub(toDec(requiredGrossCredit), toDec(baseline.fscCreditUsd)), toDec(baseline.accessorialCreditUsd)), 2)
  );

  if (baseline.inputs.payModel === "percentage") {
    const requiredGrossLinehaulUsd = baseline.inputs.linehaulSplitPct > 0
      ? divRoundDec(decMul(toDec(requiredBaseCredit), toDec(100)), toDec(baseline.inputs.linehaulSplitPct), 2)
      : 0;
    const requiredLinehaulPerLoadedMi = baseline.inputs.loadedMiles > 0
      ? divRoundDec(toDec(requiredGrossLinehaulUsd), toDec(baseline.inputs.loadedMiles), 2)
      : 0;
    return {
      payModel: "percentage",
      targetNetUsd: target,
      requiredGrossCreditUsd: requiredGrossCredit,
      requiredBaseCreditUsd: requiredBaseCredit,
      requiredGrossLinehaulUsd,
      requiredLinehaulPerLoadedMi
    };
  }

  const remainingForLoaded = Math.max(0, roundDec(decSub(toDec(requiredBaseCredit), toDec(baseline.emptyMilePayUsd)), 2));
  const requiredLoadedMileRate = baseline.inputs.loadedMiles > 0
    ? divRoundDec(toDec(remainingForLoaded), toDec(baseline.inputs.loadedMiles), 4)
    : 0;
  return {
    payModel: "mileage",
    targetNetUsd: target,
    requiredGrossCreditUsd: requiredGrossCredit,
    requiredBaseCreditUsd: requiredBaseCredit,
    requiredLoadedMileRate
  };
}

function csvCell(v) {
  const s = String(v === undefined || v === null ? "" : v);
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Format an Excel-ready CSV settlement reconciliation breakdown.
 *
 * @param {object} m
 * @returns {string}
 */
export function buildSettlementCsv(m) {
  const lines = [];
  lines.push([
    "Category",
    "Line Item",
    "Weekly USD",
    "% of Gross Credit",
    "USD per Loaded Mile",
    "USD per Total Mile",
    "Annualized (50 Wks) USD"
  ].map(csvCell).join(","));

  for (const it of m.ledgerItems) {
    lines.push([
      it.category,
      it.lineItem,
      formatFixed(it.weeklyUsd, 2),
      `${formatFixed(it.pctOfGross, 2)}%`,
      formatFixed(it.usdPerLoadedMile, 4),
      formatFixed(it.usdPerTotalMile, 4),
      formatFixed(it.annualized50WkUsd, 2)
    ].map(csvCell).join(","));
  }

  lines.push("");
  lines.push(["Audit Summary Metric", "Value"].map(csvCell).join(","));
  lines.push(["Pay Model", m.inputs.payModel === "percentage" ? "Percentage of Linehaul" : "Loaded / Empty Mileage"].map(csvCell).join(","));
  lines.push(["Weekly Loads", m.inputs.weeklyLoads].map(csvCell).join(","));
  lines.push(["Loaded Miles", m.inputs.loadedMiles].map(csvCell).join(","));
  lines.push(["Empty Miles", m.inputs.emptyMiles].map(csvCell).join(","));
  lines.push(["Total Miles", m.totalMiles].map(csvCell).join(","));
  lines.push(["Deadhead %", `${formatFixed(m.deadheadPct, 2)}%`].map(csvCell).join(","));
  lines.push(["Effective MPG", formatFixed(m.effectiveMpg, 2)].map(csvCell).join(","));
  lines.push(["Fuel Rebate Savings USD", formatFixed(m.fuelRebateSavingsUsd, 2)].map(csvCell).join(","));
  lines.push(["Fuel-to-Gross %", `${formatFixed(m.fuelToGrossPct, 2)}%`].map(csvCell).join(","));
  lines.push(["Deduction Ratio %", `${formatFixed(m.deductionRatioPct, 2)}%`].map(csvCell).join(","));
  lines.push(["True Net Take-Home per Total Mile USD", formatFixed(m.netTakeHomePerTotalMi, 2)].map(csvCell).join(","));
  lines.push(["Health Band", m.healthBand].map(csvCell).join(","));

  lines.push("");
  lines.push(["49 CFR 376.12 Audit Flag", "Severity", "Finding", "Detail"].map(csvCell).join(","));
  for (const f of m.auditFlags) {
    lines.push([f.tag, f.severity.toUpperCase(), f.title, f.detail].map(csvCell).join(","));
  }

  lines.push("");
  lines.push([
    "Source",
    "Strong Tower Consulting, LLC | https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor | 763-244-1373"
  ].map(csvCell).join(","));

  return lines.join("\n") + "\n";
}

/**
 * Format a plain-text weekly settlement audit report.
 *
 * @param {object} m
 * @returns {string}
 */
export function buildAuditReport(m) {
  const inp = m.inputs;
  const payDesc = inp.payModel === "percentage"
    ? `Percentage (${inp.linehaulSplitPct}% of ${formatMoney(inp.grossLinehaulUsd)})`
    : `Mileage ($${formatFixed(inp.loadedMileRate, 2)} ld / $${formatFixed(inp.emptyMileRate, 2)} empty)`;

  const lines = [
    "STRONG TOWER CONSULTING, LLC - OWNER-OPERATOR SETTLEMENT AUDIT REPORT",
    "======================================================================",
    `Pay Structure:          ${payDesc}`,
    `Weekly Volume:          ${inp.weeklyLoads} loads | ${formatInteger(inp.loadedMiles)} loaded mi + ${formatInteger(inp.emptyMiles)} empty mi = ${formatInteger(m.totalMiles)} total mi (${formatFixed(m.deadheadPct, 1)}% DH)`,
    "",
    "SETTLEMENT RECONCILIATION",
    `  Base Pay Credit:      ${formatMoney(m.basePayCreditUsd)}`,
    `  FSC Pass-Through:     ${formatMoney(m.fscCreditUsd)} (${inp.fscPassThroughPct}% of ${formatMoney(inp.billedFscUsd)}; retained: ${formatMoney(m.fscRetainedUsd)})`,
    `  Accessorial Credit:   ${formatMoney(m.accessorialCreditUsd)} (${inp.accessorialPassThroughPct}% of ${formatMoney(inp.accessorialsUsd)})`,
    `  GROSS CREDIT:         ${formatMoney(m.grossSettlementCreditUsd)} (${formatMoney(m.grossPerTotalMi)}/total mi)`,
    "",
    `  Net Fuel Card:       -${formatMoney(m.totalFuelDeductionUsd)} (${inp.fuelGallons} gal @ $${formatFixed(m.netPricePerGal, 3)}/gal net; saved ${formatMoney(m.fuelRebateSavingsUsd)}; ${formatFixed(m.effectiveMpg, 2)} MPG)`,
    `  Maint Reserve Escrow:-${formatMoney(m.maintReserveTotalUsd)} ($${formatFixed(inp.maintReservePerMile, 2)}/mi)`,
    `  Fixed Weekly Ded:    -${formatMoney(m.fixedDeductionsUsd)} (Lease ${formatMoney(inp.tractorLeaseUsd)}, Ins ${formatMoney(inp.insuranceUsd)}, ELD ${formatMoney(inp.eldFeeUsd)}, Plates/IFTA ${formatMoney(inp.platesIftaEscrowUsd)}, Admin ${formatMoney(inp.cargoAdminUsd)})`,
    `  TOTAL DEDUCTIONS:    -${formatMoney(m.totalDeductionsUsd)} (${formatFixed(m.deductionRatioPct, 1)}% of gross credit)`,
    "",
    `  NET 1099 PAYOUT:      ${formatMoney(m.netSettlementPayoutUsd)} (${formatFixed(m.takeHomePct, 1)}% of gross) [${m.healthBand}]`,
    `  True Net / Total Mi:  ${formatMoney(m.netTakeHomePerTotalMi)}/mi (${formatMoney(m.netTakeHomePerLoadedMi)}/loaded mi)`,
    `  Fuel-to-Gross Ratio:  ${formatFixed(m.fuelToGrossPct, 1)}% | Est. 50-Wk Annual Net: ${formatMoney(m.annualizedNetUsd, 0)}`,
    `  Est. 28% Tax Reserve: ${formatMoney(m.estTaxSetAsideUsd)}/wk (Est. After-Tax Cash: ${formatMoney(m.estAfterTaxCashUsd)}/wk)`,
    "",
    "49 CFR 376.12 TRUTH-IN-LEASING AUDIT FLAGS"
  ];

  for (const f of m.auditFlags) {
    lines.push(`  [${f.tag}] ${f.title}: ${f.detail}`);
  }

  lines.push("");
  lines.push("Generated locally via https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor");
  lines.push("Strong Tower Consulting, LLC | Forest City, IA | 763-244-1373");
  return lines.join("\n") + "\n";
}
