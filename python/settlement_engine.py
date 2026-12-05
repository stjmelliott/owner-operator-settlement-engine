#!/usr/bin/env python3
"""
owner-operator-settlement-engine (Python 3, zero dependencies)

Weekly Owner-Operator 1099 Settlement Reconciliation & 49 CFR 376.12
Truth-in-Leasing Audit Engine with exact Decimal ROUND_HALF_UP arithmetic
and 100% cross-runtime parity with the Node.js ESM engine.

Author: Scott Elliott, Strong Tower Consulting, LLC (Forest City, Iowa)
Canonical Hub: https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor
License: MIT
"""

from __future__ import annotations

import json
import math
import sys
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path
from typing import Any, Dict, List

ENGINE_VERSION = "1.0.0"

EIA_DIESEL_BENCHMARKS_2026_11_30: Dict[str, Any] = {
    "weekEnding": "2026-11-30",
    "source": "U.S. Energy Information Administration (Form EIA-888)",
    "usAverage": 5.474,
    "midwestPadd2": 5.388,
    "gulfCoastPadd3": 5.104,
    "california": 7.184,
}

PRESETS: Dict[str, Dict[str, Any]] = {
    "otr_pct_clean": {
        "id": "otr_pct_clean",
        "label": "OTR Dry Van 80% Split",
        "payModel": "percentage",
        "weeklyLoads": 3,
        "loadedMiles": 2180,
        "emptyMiles": 240,
        "grossLinehaulUsd": 6450,
        "linehaulSplitPct": 80,
        "loadedMileRate": 1.68,
        "emptyMileRate": 1.20,
        "billedFscUsd": 1240,
        "fscPassThroughPct": 100,
        "accessorialsUsd": 225,
        "accessorialPassThroughPct": 100,
        "fuelGallons": 368,
        "pumpPricePerGal": 4.85,
        "fuelDiscountPerGal": 0.45,
        "fuelCardFeesUsd": 12,
        "tractorLeaseUsd": 685,
        "insuranceUsd": 265,
        "eldFeeUsd": 45,
        "platesIftaEscrowUsd": 140,
        "maintReservePerMile": 0.12,
        "cargoAdminUsd": 35,
    },
    "lease_purchase_squeeze": {
        "id": "lease_purchase_squeeze",
        "label": "Lease-Purchase Squeeze (Audit Alert)",
        "payModel": "percentage",
        "weeklyLoads": 3,
        "loadedMiles": 2050,
        "emptyMiles": 410,
        "grossLinehaulUsd": 5450,
        "linehaulSplitPct": 75,
        "loadedMileRate": 1.55,
        "emptyMileRate": 0.0,
        "billedFscUsd": 1120,
        "fscPassThroughPct": 75,
        "accessorialsUsd": 200,
        "accessorialPassThroughPct": 75,
        "fuelGallons": 418,
        "pumpPricePerGal": 5.388,
        "fuelDiscountPerGal": 0.15,
        "fuelCardFeesUsd": 34,
        "tractorLeaseUsd": 1095,
        "insuranceUsd": 365,
        "eldFeeUsd": 65,
        "platesIftaEscrowUsd": 185,
        "maintReservePerMile": 0.18,
        "cargoAdminUsd": 145,
    },
    "regional_mileage": {
        "id": "regional_mileage",
        "label": "Regional Mileage ($1.68 / $1.20)",
        "payModel": "mileage",
        "weeklyLoads": 5,
        "loadedMiles": 1920,
        "emptyMiles": 280,
        "grossLinehaulUsd": 5900,
        "linehaulSplitPct": 80,
        "loadedMileRate": 1.68,
        "emptyMileRate": 1.20,
        "billedFscUsd": 1150,
        "fscPassThroughPct": 100,
        "accessorialsUsd": 310,
        "accessorialPassThroughPct": 100,
        "fuelGallons": 332,
        "pumpPricePerGal": 5.104,
        "fuelDiscountPerGal": 0.50,
        "fuelCardFeesUsd": 8,
        "tractorLeaseUsd": 0,
        "insuranceUsd": 245,
        "eldFeeUsd": 35,
        "platesIftaEscrowUsd": 120,
        "maintReservePerMile": 0.10,
        "cargoAdminUsd": 25,
    },
    "heavy_reefer_85": {
        "id": "heavy_reefer_85",
        "label": "Reefer O/O 85% Split",
        "payModel": "percentage",
        "weeklyLoads": 2,
        "loadedMiles": 2420,
        "emptyMiles": 190,
        "grossLinehaulUsd": 7850,
        "linehaulSplitPct": 85,
        "loadedMileRate": 1.95,
        "emptyMileRate": 1.40,
        "billedFscUsd": 1620,
        "fscPassThroughPct": 100,
        "accessorialsUsd": 425,
        "accessorialPassThroughPct": 100,
        "fuelGallons": 445,
        "pumpPricePerGal": 5.474,
        "fuelDiscountPerGal": 0.55,
        "fuelCardFeesUsd": 15,
        "tractorLeaseUsd": 820,
        "insuranceUsd": 315,
        "eldFeeUsd": 50,
        "platesIftaEscrowUsd": 160,
        "maintReservePerMile": 0.15,
        "cargoAdminUsd": 50,
    },
    "deficit_breakdown_week": {
        "id": "deficit_breakdown_week",
        "label": "Breakdown Deficit Week (Negative Balance)",
        "payModel": "percentage",
        "weeklyLoads": 1,
        "loadedMiles": 680,
        "emptyMiles": 140,
        "grossLinehaulUsd": 1850,
        "linehaulSplitPct": 78,
        "loadedMileRate": 1.60,
        "emptyMileRate": 0.0,
        "billedFscUsd": 360,
        "fscPassThroughPct": 85,
        "accessorialsUsd": 0,
        "accessorialPassThroughPct": 100,
        "fuelGallons": 138,
        "pumpPricePerGal": 5.388,
        "fuelDiscountPerGal": 0.20,
        "fuelCardFeesUsd": 22,
        "tractorLeaseUsd": 985,
        "insuranceUsd": 340,
        "eldFeeUsd": 60,
        "platesIftaEscrowUsd": 165,
        "maintReservePerMile": 0.15,
        "cargoAdminUsd": 85,
    },
}

_ZERO = Decimal("0")
_HUNDRED = Decimal("100")
_FIFTY = Decimal("50")
_TAX_RATE = Decimal("0.28")


def _to_dec(val: Any) -> Decimal:
    if isinstance(val, Decimal):
        return val
    try:
        return Decimal(str(val))
    except (InvalidOperation, ValueError):
        return _ZERO


def _quant(dp: int) -> Decimal:
    if dp <= 0:
        return Decimal("1")
    return Decimal("0." + "0" * (dp - 1) + "1")


def _round_dec(d: Decimal, dp: int) -> Decimal:
    res = d.quantize(_quant(dp), rounding=ROUND_HALF_UP)
    if res == _ZERO:
        return _ZERO
    return res


def _to_json_num(d: Decimal) -> int | float:
    """Return int if whole number to match JSON serialization in Node.js, else float."""
    if d == _ZERO:
        return 0
    if d == d.to_integral_value():
        return int(d)
    return float(d)


def _num_str_js(val: int | float | Decimal) -> str:
    """Format a number identically to JavaScript's default String(n) interpolation."""
    d = _to_dec(val)
    if d == _ZERO:
        return "0"
    if d == d.to_integral_value():
        return str(int(d))
    return format(float(d), "g") if abs(float(d)) >= 1e21 else str(float(d))


def format_fixed(val: Any, dp: int = 2) -> str:
    d = _round_dec(_to_dec(val), dp)
    if dp <= 0:
        return str(int(d))
    return f"{d:.{dp}f}"


def format_money(val: Any, dp: int = 2) -> str:
    d = _round_dec(_to_dec(val), dp)
    neg = d < _ZERO
    a = -d if neg else d
    if dp <= 0:
        body = f"{int(a):,}"
    else:
        body = f"{a:,.{dp}f}"
    return f"-${body}" if neg else f"${body}"


def format_integer(val: Any) -> str:
    d = _round_dec(_to_dec(val), 0)
    return f"{int(d):,}"


def _clamp_num(val: Any, min_val: float, max_val: float, fallback: float) -> float:
    if val is None or val == "" or isinstance(val, bool):
        return fallback
    try:
        n = float(val)
    except (TypeError, ValueError):
        return fallback
    if not math.isfinite(n):
        return fallback
    if n < min_val:
        return min_val
    if n > max_val:
        return max_val
    return n


def _js_round_int(val: float) -> int:
    """Match JavaScript Math.round() (round half toward +infinity)."""
    return int(math.floor(val + 0.5))


def audit_owner_operator_settlement(raw: Dict[str, Any] | None = None) -> Dict[str, Any]:
    """Audit a weekly owner-operator settlement and evaluate 49 CFR 376.12 flags."""
    inp = raw if isinstance(raw, dict) else {}

    pay_model = "mileage" if inp.get("payModel") == "mileage" else "percentage"
    weekly_loads = max(1, _js_round_int(_clamp_num(inp.get("weeklyLoads"), 1, 50, 3)))
    loaded_miles_d = _round_dec(_to_dec(_clamp_num(inp.get("loadedMiles"), 1, 10000, 2180)), 2)
    empty_miles_d = _round_dec(_to_dec(_clamp_num(inp.get("emptyMiles"), 0, 5000, 240)), 2)
    total_miles_d = _round_dec(loaded_miles_d + empty_miles_d, 2)
    deadhead_pct_d = (
        _round_dec((empty_miles_d * _HUNDRED) / total_miles_d, 2)
        if total_miles_d > _ZERO
        else _ZERO
    )

    gross_linehaul_d = _round_dec(_to_dec(_clamp_num(inp.get("grossLinehaulUsd"), 0, 50000, 6450)), 2)
    linehaul_split_d = _round_dec(_to_dec(_clamp_num(inp.get("linehaulSplitPct"), 10, 100, 80)), 2)
    loaded_rate_d = _round_dec(_to_dec(_clamp_num(inp.get("loadedMileRate"), 0, 10, 1.68)), 4)
    empty_rate_d = _round_dec(_to_dec(_clamp_num(inp.get("emptyMileRate"), 0, 10, 1.20)), 4)

    billed_fsc_d = _round_dec(_to_dec(_clamp_num(inp.get("billedFscUsd"), 0, 15000, 1240)), 2)
    fsc_pass_d = _round_dec(_to_dec(_clamp_num(inp.get("fscPassThroughPct"), 0, 100, 100)), 2)
    accessorials_d = _round_dec(_to_dec(_clamp_num(inp.get("accessorialsUsd"), 0, 10000, 225)), 2)
    acc_pass_d = _round_dec(_to_dec(_clamp_num(inp.get("accessorialPassThroughPct"), 0, 100, 100)), 2)

    # 1. Settlement Credits
    base_pay_d = _ZERO
    loaded_pay_d = _ZERO
    empty_pay_d = _ZERO
    if pay_model == "percentage":
        base_pay_d = _round_dec((gross_linehaul_d * linehaul_split_d) / _HUNDRED, 2)
    else:
        loaded_pay_d = _round_dec(loaded_miles_d * loaded_rate_d, 2)
        empty_pay_d = _round_dec(empty_miles_d * empty_rate_d, 2)
        base_pay_d = _round_dec(loaded_pay_d + empty_pay_d, 2)

    fsc_credit_d = _round_dec((billed_fsc_d * fsc_pass_d) / _HUNDRED, 2)
    fsc_retained_d = _round_dec(billed_fsc_d - fsc_credit_d, 2)
    acc_credit_d = _round_dec((accessorials_d * acc_pass_d) / _HUNDRED, 2)
    acc_retained_d = _round_dec(accessorials_d - acc_credit_d, 2)
    gross_credit_d = _round_dec(base_pay_d + fsc_credit_d + acc_credit_d, 2)

    # 2. Fuel Card & Network Rebates
    fuel_gal_d = _round_dec(_to_dec(_clamp_num(inp.get("fuelGallons"), 0, 2000, 368)), 2)
    pump_price_d = _round_dec(_to_dec(_clamp_num(inp.get("pumpPricePerGal"), 0, 15, 4.85)), 3)
    raw_disc = _clamp_num(inp.get("fuelDiscountPerGal"), 0, 3, 0.45)
    fuel_disc_d = _round_dec(_to_dec(min(float(pump_price_d), raw_disc)), 3)
    net_ppg_d = max(_ZERO, _round_dec(pump_price_d - fuel_disc_d, 3))

    gross_fuel_retail_d = _round_dec(fuel_gal_d * pump_price_d, 2)
    fuel_rebate_savings_d = _round_dec(fuel_gal_d * fuel_disc_d, 2)
    net_fuel_card_d = _round_dec(fuel_gal_d * net_ppg_d, 2)
    fuel_card_fees_d = _round_dec(_to_dec(_clamp_num(inp.get("fuelCardFeesUsd"), 0, 500, 12)), 2)
    total_fuel_ded_d = _round_dec(net_fuel_card_d + fuel_card_fees_d, 2)
    eff_mpg_d = _round_dec(total_miles_d / fuel_gal_d, 2) if fuel_gal_d > _ZERO else _ZERO

    # 3. Recurring Fixed & Variable Deductions
    tractor_lease_d = _round_dec(_to_dec(_clamp_num(inp.get("tractorLeaseUsd"), 0, 5000, 685)), 2)
    insurance_d = _round_dec(_to_dec(_clamp_num(inp.get("insuranceUsd"), 0, 2000, 265)), 2)
    eld_fee_d = _round_dec(_to_dec(_clamp_num(inp.get("eldFeeUsd"), 0, 500, 45)), 2)
    plates_escrow_d = _round_dec(_to_dec(_clamp_num(inp.get("platesIftaEscrowUsd"), 0, 1000, 140)), 2)
    maint_cpm_d = _round_dec(_to_dec(_clamp_num(inp.get("maintReservePerMile"), 0, 1.0, 0.12)), 4)
    maint_total_d = _round_dec(maint_cpm_d * total_miles_d, 2)
    cargo_admin_d = _round_dec(_to_dec(_clamp_num(inp.get("cargoAdminUsd"), 0, 2000, 35)), 2)

    fixed_ded_d = _round_dec(tractor_lease_d + insurance_d + eld_fee_d + plates_escrow_d + cargo_admin_d, 2)
    variable_ded_d = _round_dec(total_fuel_ded_d + maint_total_d, 2)
    total_ded_d = _round_dec(fixed_ded_d + variable_ded_d, 2)

    # 4. Net Payout, Per-Mile KPIs & Tax Memo
    net_payout_d = _round_dec(gross_credit_d - total_ded_d, 2)
    annualized_net_d = _round_dec(net_payout_d * _FIFTY, 2)
    tax_set_aside_d = _round_dec(net_payout_d * _TAX_RATE, 2) if net_payout_d > _ZERO else _ZERO
    after_tax_d = _round_dec(net_payout_d - tax_set_aside_d, 2)

    gross_per_ld_d = _round_dec(gross_credit_d / loaded_miles_d, 2) if loaded_miles_d > _ZERO else _ZERO
    gross_per_tot_d = _round_dec(gross_credit_d / total_miles_d, 2) if total_miles_d > _ZERO else _ZERO
    net_per_tot_d = _round_dec(net_payout_d / total_miles_d, 2) if total_miles_d > _ZERO else _ZERO
    net_per_ld_d = _round_dec(net_payout_d / loaded_miles_d, 2) if loaded_miles_d > _ZERO else _ZERO
    ded_per_tot_d = _round_dec(total_ded_d / total_miles_d, 2) if total_miles_d > _ZERO else _ZERO
    net_per_load_d = _round_dec(net_payout_d / Decimal(weekly_loads), 2) if weekly_loads > 0 else _ZERO

    fuel_to_gross_d = (
        _round_dec((total_fuel_ded_d * _HUNDRED) / gross_credit_d, 2)
        if gross_credit_d > _ZERO
        else _ZERO
    )
    ded_ratio_d = (
        _round_dec((total_ded_d * _HUNDRED) / gross_credit_d, 2)
        if gross_credit_d > _ZERO
        else _ZERO
    )
    take_home_pct_d = (
        _round_dec((net_payout_d * _HUNDRED) / gross_credit_d, 2)
        if gross_credit_d > _ZERO
        else _ZERO
    )

    # 5. 49 CFR 376.12 Truth-in-Leasing Audit Flags
    audit_flags: List[Dict[str, str]] = []
    critical_flag_count = 0

    if net_payout_d < _ZERO:
        critical_flag_count += 1
        audit_flags.append({
            "code": "NEGATIVE_SETTLEMENT",
            "severity": "high",
            "tag": "NEGATIVE SETTLEMENT",
            "citation": "Cash Flow Critical",
            "title": f"Deficit Settlement Balance (-${format_fixed(abs(net_payout_d), 2)})",
            "detail": f"Weekly deductions (${format_fixed(total_ded_d, 2)}) exceed gross credits (${format_fixed(gross_credit_d, 2)}), creating a negative balance carry-forward into next week.",
        })

    if ded_ratio_d > Decimal("65"):
        critical_flag_count += 1
        audit_flags.append({
            "code": "HIGH_DEDUCTION_RATIO",
            "severity": "high" if ded_ratio_d > Decimal("80") else "warn",
            "tag": "DEDUCTIONS > 65%",
            "citation": "Cash-Flow Risk",
            "title": f"High Deduction-to-Gross Ratio ({format_fixed(ded_ratio_d, 1)}% of Gross Credit)",
            "detail": f"Deductions consume {format_fixed(ded_ratio_d, 1)}% of gross settlement credits (above the 65% stability ceiling). Fixed weekly obligations of ${format_fixed(fixed_ded_d, 2)} leave minimal cushion for maintenance downtime or low-mile weeks.",
        })

    if billed_fsc_d > _ZERO and fsc_pass_d < _HUNDRED:
        critical_flag_count += 1
        annual_fsc_retained = _round_dec(fsc_retained_d * _FIFTY, 0)
        audit_flags.append({
            "code": "INCOMPLETE_FSC_PASS_THROUGH",
            "severity": "high",
            "tag": "49 CFR 376.12(d)/(g)",
            "citation": "49 CFR 376.12(d)",
            "title": f"Incomplete Fuel Surcharge Pass-Through ({format_fixed(fsc_pass_d, 0)}% Paid, ${format_fixed(fsc_retained_d, 2)} Withheld)",
            "detail": f"Carrier retained ${format_fixed(fsc_retained_d, 2)}/wk (${format_integer(annual_fsc_retained)}/yr) of billed customer FSC while the truck absorbed 100% of fuel cost. Confirm explicit written FSC lease terms under 49 CFR 376.12(d) and request rated freight bills under 376.12(g).",
        })

    if accessorials_d > _ZERO and acc_pass_d < _HUNDRED:
        audit_flags.append({
            "code": "PARTIAL_ACCESSORIAL_PASS_THROUGH",
            "severity": "warn",
            "tag": "49 CFR 376.12(d)",
            "citation": "49 CFR 376.12(d)",
            "title": f"Partial Accessorial Pass-Through (${format_fixed(acc_retained_d, 2)} Retained by Carrier)",
            "detail": f"Only {format_fixed(acc_pass_d, 0)}% of billed detention, layover, or stop-off pay (${format_fixed(acc_credit_d, 2)} of ${format_fixed(accessorials_d, 2)}) was credited on this settlement.",
        })

    if maint_total_d > _ZERO or plates_escrow_d > _ZERO:
        escrow_total = _round_dec(maint_total_d + plates_escrow_d, 2)
        audit_flags.append({
            "code": "ESCROW_ACCOUNTING_REMINDER",
            "severity": "info",
            "tag": "49 CFR 376.12(k)",
            "citation": "49 CFR 376.12(k)",
            "title": f"Escrow Accounting, Interest & 45-Day Refund Reminder (${format_fixed(escrow_total, 2)}/wk Escrowed)",
            "detail": f"Under 49 CFR 376.12(k), escrowed maintenance (${format_fixed(maint_total_d, 2)}) and plates/IFTA (${format_fixed(plates_escrow_d, 2)}) require itemized ledger statements, quarterly interest (91-day Treasury bill rate), and final balance refund within 45 days of lease termination.",
        })

    if pay_model == "percentage":
        audit_flags.append({
            "code": "RATED_FREIGHT_BILL_RIGHT",
            "severity": "info",
            "tag": "49 CFR 376.12(g)",
            "citation": "49 CFR 376.12(g)",
            "title": "Right to Inspect Rated Freight Bills on Percentage Settlements",
            "detail": f"Because pay is calculated at {format_fixed(linehaul_split_d, 1)}% of gross linehaul (${format_fixed(gross_linehaul_d, 2)}), 49 CFR 376.12(g) entitles the contractor to copies of rated freight bills or shipper rate confirmations to verify gross revenue before settlement.",
        })

    if fixed_ded_d > _ZERO:
        audit_flags.append({
            "code": "CHARGEBACK_INSURANCE_VERIFICATION",
            "severity": "info",
            "tag": "49 CFR 376.12(h)/(j)",
            "citation": "49 CFR 376.12(h)",
            "title": f"Chargeback & Third-Party Insurance Invoice Verification (${format_fixed(fixed_ded_d, 2)}/wk)",
            "detail": "Under 49 CFR 376.12(h) and (j), all recurring deductions (lease, insurance, ELD, cargo/admin) must be listed in the written lease, with copies of insurance policies and vendor invoices supplied upon contractor request.",
        })

    if fuel_to_gross_d > Decimal("35") or (fuel_gal_d > _ZERO and fuel_disc_d < Decimal("0.25")):
        audit_flags.append({
            "code": "FUEL_EFFICIENCY_ALERT",
            "severity": "warn",
            "tag": "FUEL EFFICIENCY",
            "citation": "Fuel Audit",
            "title": f"Elevated Fuel-to-Gross Ratio ({format_fixed(fuel_to_gross_d, 1)}%) or Low Network Rebate (${format_fixed(fuel_disc_d, 2)}/gal)",
            "detail": f"Net fuel card charges (${format_fixed(total_fuel_ded_d, 2)}) equal {format_fixed(fuel_to_gross_d, 1)}% of gross credit at {format_fixed(eff_mpg_d, 2)} MPG. Verify cost-plus fuel card discounts (strong fleet networks typically return $0.35 to $0.65/gal off retail pump).",
        })

    if deadhead_pct_d > Decimal("15") or (pay_model == "mileage" and empty_miles_d > _ZERO and empty_rate_d == _ZERO):
        empty_maint = _round_dec(empty_miles_d * maint_cpm_d, 2)
        audit_flags.append({
            "code": "DEADHEAD_DRAG_ALERT",
            "severity": "warn",
            "tag": "DEADHEAD DRAG",
            "citation": "Empty Miles",
            "title": f"High Deadhead Percentage ({format_fixed(deadhead_pct_d, 1)}%, {format_integer(empty_miles_d)} Empty Miles)",
            "detail": f"{format_integer(empty_miles_d)} empty reposition miles dilute gross credit from ${format_fixed(gross_per_ld_d, 2)}/loaded mi down to ${format_fixed(gross_per_tot_d, 2)}/total mi while still accruing fuel burn and ${format_fixed(empty_maint, 2)} in maintenance reserve.",
        })

    if critical_flag_count == 0 and ded_ratio_d <= Decimal("65") and fsc_pass_d == _HUNDRED:
        audit_flags.insert(0, {
            "code": "CLEAN_STRUCTURE",
            "severity": "good",
            "tag": "CLEAN STRUCTURE",
            "citation": "Audit Pass",
            "title": "Balanced Settlement Structure & 100% FSC Pass-Through",
            "detail": f"Deductions ({format_fixed(ded_ratio_d, 1)}% of gross) stay well below the 65% squeeze line, 100% of billed FSC passes through, and pre-tax take-home reaches ${format_fixed(net_per_tot_d, 2)}/total mile (reserve ~28% or ${format_fixed(tax_set_aside_d, 2)}/wk for 1099-NEC quarterly taxes).",
        })

    # 6. Waterfall Steps
    waterfall_steps: List[Dict[str, Any]] = []
    run = _ZERO

    base_note = (
        f"{_num_str_js(linehaul_split_d)}% of ${format_fixed(gross_linehaul_d, 2)} gross linehaul."
        if pay_model == "percentage"
        else f"${format_fixed(loaded_rate_d, 2)} x {_num_str_js(loaded_miles_d)} ld mi + ${format_fixed(empty_rate_d, 2)} x {_num_str_js(empty_miles_d)} empty mi."
    )
    waterfall_steps.append({
        "id": "base",
        "label": "Linehaul %" if pay_model == "percentage" else "Mileage Pay",
        "kind": "credit",
        "delta": _to_json_num(base_pay_d),
        "start": 0,
        "end": _to_json_num(base_pay_d),
        "note": base_note,
    })
    run = base_pay_d

    after_fsc = _round_dec(run + fsc_credit_d, 2)
    waterfall_steps.append({
        "id": "fsc",
        "label": "FSC Credit",
        "kind": "credit",
        "delta": _to_json_num(fsc_credit_d),
        "start": _to_json_num(run),
        "end": _to_json_num(after_fsc),
        "note": f"{_num_str_js(fsc_pass_d)}% of ${format_fixed(billed_fsc_d, 2)} billed fuel surcharge.",
    })
    run = after_fsc

    after_acc = _round_dec(run + acc_credit_d, 2)
    waterfall_steps.append({
        "id": "acc",
        "label": "Accessorials",
        "kind": "credit",
        "delta": _to_json_num(acc_credit_d),
        "start": _to_json_num(run),
        "end": _to_json_num(after_acc),
        "note": f"{_num_str_js(acc_pass_d)}% of ${format_fixed(accessorials_d, 2)} detention, layover, and stop pay.",
    })
    run = after_acc

    waterfall_steps.append({
        "id": "gross",
        "label": "Gross Credit",
        "kind": "subtotal",
        "delta": _to_json_num(gross_credit_d),
        "start": 0,
        "end": _to_json_num(gross_credit_d),
        "note": "Total weekly settlement credits before fuel and recurring deductions.",
    })

    after_fuel = _round_dec(run - total_fuel_ded_d, 2)
    waterfall_steps.append({
        "id": "fuel",
        "label": "Net Fuel",
        "kind": "fuel",
        "delta": _to_json_num(_round_dec(-total_fuel_ded_d, 2)),
        "start": _to_json_num(run),
        "end": _to_json_num(after_fuel),
        "note": f"{_num_str_js(fuel_gal_d)} gal @ ${format_fixed(net_ppg_d, 3)}/gal net (after ${format_fixed(fuel_disc_d, 2)}/gal rebate) + ${format_fixed(fuel_card_fees_d, 2)} card fees.",
    })
    run = after_fuel

    equip_ins = _round_dec(tractor_lease_d + insurance_d, 2)
    after_equip = _round_dec(run - equip_ins, 2)
    waterfall_steps.append({
        "id": "equip",
        "label": "Lease & Ins",
        "kind": "ded",
        "delta": _to_json_num(_round_dec(-equip_ins, 2)),
        "start": _to_json_num(run),
        "end": _to_json_num(after_equip),
        "note": f"Tractor lease/payment (${format_fixed(tractor_lease_d, 2)}) + Phys Damage/Bobtail/Occ-Acc insurance (${format_fixed(insurance_d, 2)}).",
    })
    run = after_equip

    escrow_adm = _round_dec(maint_total_d + plates_escrow_d + eld_fee_d + cargo_admin_d, 2)
    after_escrow = _round_dec(run - escrow_adm, 2)
    waterfall_steps.append({
        "id": "escrow",
        "label": "Escrow & Fees",
        "kind": "ded",
        "delta": _to_json_num(_round_dec(-escrow_adm, 2)),
        "start": _to_json_num(run),
        "end": _to_json_num(after_escrow),
        "note": f"Maint reserve (${format_fixed(maint_total_d, 2)}) + Plates/IFTA (${format_fixed(plates_escrow_d, 2)}) + ELD (${format_fixed(eld_fee_d, 2)}) + Cargo/Admin (${format_fixed(cargo_admin_d, 2)}).",
    })

    waterfall_steps.append({
        "id": "net",
        "label": "Net Payout",
        "kind": "net_pos" if net_payout_d >= _ZERO else "net_neg",
        "delta": _to_json_num(net_payout_d),
        "start": 0,
        "end": _to_json_num(net_payout_d),
        "note": f"Pre-tax 1099 net weekly settlement (${format_fixed(net_per_tot_d, 2)}/total mile; est. 28% tax reserve: ${format_fixed(tax_set_aside_d, 2)}).",
    })

    # 7. Health Classification
    health_band = "Healthy Take-Home"
    health_class = "good"
    if net_payout_d < _ZERO:
        health_band = "Negative / Deficit Settlement"
        health_class = "loss"
    elif ded_ratio_d > Decimal("65") or net_per_tot_d < Decimal("0.85"):
        health_band = "Margin Squeeze / Audit Warning"
        health_class = "warn"

    normalized_inputs: Dict[str, Any] = {
        "payModel": pay_model,
        "weeklyLoads": weekly_loads,
        "loadedMiles": _to_json_num(loaded_miles_d),
        "emptyMiles": _to_json_num(empty_miles_d),
        "grossLinehaulUsd": _to_json_num(gross_linehaul_d),
        "linehaulSplitPct": _to_json_num(linehaul_split_d),
        "loadedMileRate": _to_json_num(loaded_rate_d),
        "emptyMileRate": _to_json_num(empty_rate_d),
        "billedFscUsd": _to_json_num(billed_fsc_d),
        "fscPassThroughPct": _to_json_num(fsc_pass_d),
        "accessorialsUsd": _to_json_num(accessorials_d),
        "accessorialPassThroughPct": _to_json_num(acc_pass_d),
        "fuelGallons": _to_json_num(fuel_gal_d),
        "pumpPricePerGal": _to_json_num(pump_price_d),
        "fuelDiscountPerGal": _to_json_num(fuel_disc_d),
        "fuelCardFeesUsd": _to_json_num(fuel_card_fees_d),
        "tractorLeaseUsd": _to_json_num(tractor_lease_d),
        "insuranceUsd": _to_json_num(insurance_d),
        "eldFeeUsd": _to_json_num(eld_fee_d),
        "platesIftaEscrowUsd": _to_json_num(plates_escrow_d),
        "maintReservePerMile": _to_json_num(maint_cpm_d),
        "cargoAdminUsd": _to_json_num(cargo_admin_d),
    }

    result: Dict[str, Any] = {
        "engineVersion": ENGINE_VERSION,
        "inputs": normalized_inputs,
        "totalMiles": _to_json_num(total_miles_d),
        "deadheadPct": _to_json_num(deadhead_pct_d),
        "basePayCreditUsd": _to_json_num(base_pay_d),
        "loadedMilePayUsd": _to_json_num(loaded_pay_d),
        "emptyMilePayUsd": _to_json_num(empty_pay_d),
        "fscCreditUsd": _to_json_num(fsc_credit_d),
        "fscRetainedUsd": _to_json_num(fsc_retained_d),
        "accessorialCreditUsd": _to_json_num(acc_credit_d),
        "accessorialRetainedUsd": _to_json_num(acc_retained_d),
        "grossSettlementCreditUsd": _to_json_num(gross_credit_d),
        "netPricePerGal": _to_json_num(net_ppg_d),
        "grossFuelRetailUsd": _to_json_num(gross_fuel_retail_d),
        "fuelRebateSavingsUsd": _to_json_num(fuel_rebate_savings_d),
        "netFuelCardUsd": _to_json_num(net_fuel_card_d),
        "totalFuelDeductionUsd": _to_json_num(total_fuel_ded_d),
        "effectiveMpg": _to_json_num(eff_mpg_d),
        "maintReserveTotalUsd": _to_json_num(maint_total_d),
        "fixedDeductionsUsd": _to_json_num(fixed_ded_d),
        "variableDeductionsUsd": _to_json_num(variable_ded_d),
        "totalDeductionsUsd": _to_json_num(total_ded_d),
        "netSettlementPayoutUsd": _to_json_num(net_payout_d),
        "annualizedNetUsd": _to_json_num(annualized_net_d),
        "estTaxSetAsideUsd": _to_json_num(tax_set_aside_d),
        "estAfterTaxCashUsd": _to_json_num(after_tax_d),
        "grossPerLoadedMi": _to_json_num(gross_per_ld_d),
        "grossPerTotalMi": _to_json_num(gross_per_tot_d),
        "netTakeHomePerTotalMi": _to_json_num(net_per_tot_d),
        "netTakeHomePerLoadedMi": _to_json_num(net_per_ld_d),
        "dedPerTotalMi": _to_json_num(ded_per_tot_d),
        "netPerLoadUsd": _to_json_num(net_per_load_d),
        "fuelToGrossPct": _to_json_num(fuel_to_gross_d),
        "deductionRatioPct": _to_json_num(ded_ratio_d),
        "takeHomePct": _to_json_num(take_home_pct_d),
        "healthBand": health_band,
        "healthClass": health_class,
        "criticalFlagCount": critical_flag_count,
        "auditFlags": audit_flags,
        "waterfallSteps": waterfall_steps,
    }
    result["ledgerItems"] = build_ledger_items(result)
    return result


def build_ledger_items(m: Dict[str, Any]) -> List[Dict[str, Any]]:
    """Build itemized settlement reconciliation ledger rows."""
    inp = m["inputs"]
    raw_items: List[Dict[str, Any]] = []

    if inp["payModel"] == "percentage":
        raw_items.append({
            "category": "Credit",
            "lineItem": f"Linehaul Credit ({_num_str_js(inp['linehaulSplitPct'])}% of {format_money(inp['grossLinehaulUsd'])})",
            "weeklyUsd": m["basePayCreditUsd"],
        })
    else:
        raw_items.append({
            "category": "Credit",
            "lineItem": f"Loaded Mileage Pay ({format_integer(inp['loadedMiles'])} mi @ ${format_fixed(inp['loadedMileRate'], 2)}/mi)",
            "weeklyUsd": m["loadedMilePayUsd"],
        })
        raw_items.append({
            "category": "Credit",
            "lineItem": f"Empty / Deadhead Pay ({format_integer(inp['emptyMiles'])} mi @ ${format_fixed(inp['emptyMileRate'], 2)}/mi)",
            "weeklyUsd": m["emptyMilePayUsd"],
        })

    raw_items.append({
        "category": "Credit",
        "lineItem": f"Fuel Surcharge Pass-Through ({_num_str_js(inp['fscPassThroughPct'])}% of {format_money(inp['billedFscUsd'])})",
        "weeklyUsd": m["fscCreditUsd"],
    })
    raw_items.append({
        "category": "Credit",
        "lineItem": f"Accessorials: Detention / Layover / Stop ({_num_str_js(inp['accessorialPassThroughPct'])}%)",
        "weeklyUsd": m["accessorialCreditUsd"],
    })
    raw_items.append({
        "category": "Subtotal",
        "lineItem": "GROSS SETTLEMENT CREDIT",
        "weeklyUsd": m["grossSettlementCreditUsd"],
    })

    raw_items.append({
        "category": "Variable Deduction",
        "lineItem": f"Net Fuel Card ({_num_str_js(inp['fuelGallons'])} gal @ ${format_fixed(m['netPricePerGal'], 3)}/gal net)",
        "weeklyUsd": _to_json_num(_round_dec(-_to_dec(m["netFuelCardUsd"]), 2)),
    })
    if _to_dec(inp["fuelCardFeesUsd"]) > _ZERO:
        raw_items.append({
            "category": "Variable Deduction",
            "lineItem": "Fuel Card / Cash Advance Fees",
            "weeklyUsd": _to_json_num(_round_dec(-_to_dec(inp["fuelCardFeesUsd"]), 2)),
        })
    raw_items.append({
        "category": "Variable Deduction",
        "lineItem": f"Maintenance Reserve Escrow (${format_fixed(inp['maintReservePerMile'], 2)}/mi x {format_integer(m['totalMiles'])} mi)",
        "weeklyUsd": _to_json_num(_round_dec(-_to_dec(m["maintReserveTotalUsd"]), 2)),
    })

    raw_items.append({
        "category": "Fixed Deduction",
        "lineItem": "Tractor Lease / Equipment Payment",
        "weeklyUsd": _to_json_num(_round_dec(-_to_dec(inp["tractorLeaseUsd"]), 2)),
    })
    raw_items.append({
        "category": "Fixed Deduction",
        "lineItem": "Insurance (Phys Damage / Bobtail / Occ-Acc)",
        "weeklyUsd": _to_json_num(_round_dec(-_to_dec(inp["insuranceUsd"]), 2)),
    })
    raw_items.append({
        "category": "Fixed Deduction",
        "lineItem": "ELD / Satellite / Telematics Fee",
        "weeklyUsd": _to_json_num(_round_dec(-_to_dec(inp["eldFeeUsd"]), 2)),
    })
    raw_items.append({
        "category": "Fixed Deduction",
        "lineItem": "Plates / Permits / IFTA / HVUT Escrow",
        "weeklyUsd": _to_json_num(_round_dec(-_to_dec(inp["platesIftaEscrowUsd"]), 2)),
    })
    raw_items.append({
        "category": "Fixed Deduction",
        "lineItem": "Cargo Insurance / Admin / Misc Chargebacks",
        "weeklyUsd": _to_json_num(_round_dec(-_to_dec(inp["cargoAdminUsd"]), 2)),
    })
    raw_items.append({
        "category": "Subtotal",
        "lineItem": f"TOTAL DEDUCTIONS ({format_fixed(m['deductionRatioPct'], 1)}% of Gross)",
        "weeklyUsd": _to_json_num(_round_dec(-_to_dec(m["totalDeductionsUsd"]), 2)),
    })

    raw_items.append({
        "category": "Net Payout",
        "lineItem": "NET WEEKLY SETTLEMENT PAYOUT (Pre-Tax 1099)",
        "weeklyUsd": m["netSettlementPayoutUsd"],
    })
    raw_items.append({
        "category": "Tax Memo",
        "lineItem": "Memo: Estimated 28% 1099-NEC Tax Set-Aside",
        "weeklyUsd": _to_json_num(_round_dec(-_to_dec(m["estTaxSetAsideUsd"]), 2)),
    })
    raw_items.append({
        "category": "Tax Memo",
        "lineItem": "Memo: Estimated After-Tax Cash Retained",
        "weeklyUsd": m["estAfterTaxCashUsd"],
    })

    gr = _to_dec(m["grossSettlementCreditUsd"])
    lm = _to_dec(inp["loadedMiles"])
    tm = _to_dec(m["totalMiles"])

    enriched: List[Dict[str, Any]] = []
    for it in raw_items:
        amt = _to_dec(it["weeklyUsd"])
        enriched.append({
            "category": it["category"],
            "lineItem": it["lineItem"],
            "weeklyUsd": it["weeklyUsd"],
            "pctOfGross": _to_json_num(_round_dec((amt * _HUNDRED) / gr, 2)) if gr > _ZERO else 0,
            "usdPerLoadedMile": _to_json_num(_round_dec(amt / lm, 4)) if lm > _ZERO else 0,
            "usdPerTotalMile": _to_json_num(_round_dec(amt / tm, 4)) if tm > _ZERO else 0,
            "annualized50WkUsd": _to_json_num(_round_dec(amt * _FIFTY, 2)),
        })
    return enriched


def solve_break_even_target(raw: Dict[str, Any] | None = None, target_net_usd: float = 0.0) -> Dict[str, Any]:
    """Solve required weekly gross linehaul or loaded mile rate for a target net 1099 payout."""
    baseline = audit_owner_operator_settlement(raw)
    target_d = _round_dec(_to_dec(_clamp_num(target_net_usd, 0, 50000, 0)), 2)
    req_gross_credit_d = _round_dec(_to_dec(baseline["totalDeductionsUsd"]) + target_d, 2)
    req_base_credit_d = max(
        _ZERO,
        _round_dec(req_gross_credit_d - _to_dec(baseline["fscCreditUsd"]) - _to_dec(baseline["accessorialCreditUsd"]), 2),
    )

    inp = baseline["inputs"]
    if inp["payModel"] == "percentage":
        split_d = _to_dec(inp["linehaulSplitPct"])
        lm_d = _to_dec(inp["loadedMiles"])
        req_gross_lh_d = _round_dec((req_base_credit_d * _HUNDRED) / split_d, 2) if split_d > _ZERO else _ZERO
        req_lh_per_ld_d = _round_dec(req_gross_lh_d / lm_d, 2) if lm_d > _ZERO else _ZERO
        return {
            "payModel": "percentage",
            "targetNetUsd": _to_json_num(target_d),
            "requiredGrossCreditUsd": _to_json_num(req_gross_credit_d),
            "requiredBaseCreditUsd": _to_json_num(req_base_credit_d),
            "requiredGrossLinehaulUsd": _to_json_num(req_gross_lh_d),
            "requiredLinehaulPerLoadedMi": _to_json_num(req_lh_per_ld_d),
        }

    remaining_loaded_d = max(_ZERO, _round_dec(req_base_credit_d - _to_dec(baseline["emptyMilePayUsd"]), 2))
    lm_d = _to_dec(inp["loadedMiles"])
    req_loaded_rate_d = _round_dec(remaining_loaded_d / lm_d, 4) if lm_d > _ZERO else _ZERO
    return {
        "payModel": "mileage",
        "targetNetUsd": _to_json_num(target_d),
        "requiredGrossCreditUsd": _to_json_num(req_gross_credit_d),
        "requiredBaseCreditUsd": _to_json_num(req_base_credit_d),
        "requiredLoadedMileRate": _to_json_num(req_loaded_rate_d),
    }


def _csv_cell(v: Any) -> str:
    s = "" if v is None else str(v)
    if "," in s or '"' in s or "\n" in s or "\r" in s:
        return '"' + s.replace('"', '""') + '"'
    return s


def build_settlement_csv(m: Dict[str, Any]) -> str:
    """Format an Excel-ready CSV settlement reconciliation breakdown."""
    lines: List[str] = []
    lines.append(",".join(_csv_cell(x) for x in [
        "Category",
        "Line Item",
        "Weekly USD",
        "% of Gross Credit",
        "USD per Loaded Mile",
        "USD per Total Mile",
        "Annualized (50 Wks) USD",
    ]))

    for it in m["ledgerItems"]:
        lines.append(",".join(_csv_cell(x) for x in [
            it["category"],
            it["lineItem"],
            format_fixed(it["weeklyUsd"], 2),
            f"{format_fixed(it['pctOfGross'], 2)}%",
            format_fixed(it["usdPerLoadedMile"], 4),
            format_fixed(it["usdPerTotalMile"], 4),
            format_fixed(it["annualized50WkUsd"], 2),
        ]))

    inp = m["inputs"]
    lines.append("")
    lines.append(",".join(_csv_cell(x) for x in ["Audit Summary Metric", "Value"]))
    lines.append(",".join(_csv_cell(x) for x in [
        "Pay Model",
        "Percentage of Linehaul" if inp["payModel"] == "percentage" else "Loaded / Empty Mileage",
    ]))
    lines.append(",".join(_csv_cell(x) for x in ["Weekly Loads", _num_str_js(inp["weeklyLoads"])]))
    lines.append(",".join(_csv_cell(x) for x in ["Loaded Miles", _num_str_js(inp["loadedMiles"])]))
    lines.append(",".join(_csv_cell(x) for x in ["Empty Miles", _num_str_js(inp["emptyMiles"])]))
    lines.append(",".join(_csv_cell(x) for x in ["Total Miles", _num_str_js(m["totalMiles"])]))
    lines.append(",".join(_csv_cell(x) for x in ["Deadhead %", f"{format_fixed(m['deadheadPct'], 2)}%"]))
    lines.append(",".join(_csv_cell(x) for x in ["Effective MPG", format_fixed(m["effectiveMpg"], 2)]))
    lines.append(",".join(_csv_cell(x) for x in ["Fuel Rebate Savings USD", format_fixed(m["fuelRebateSavingsUsd"], 2)]))
    lines.append(",".join(_csv_cell(x) for x in ["Fuel-to-Gross %", f"{format_fixed(m['fuelToGrossPct'], 2)}%"]))
    lines.append(",".join(_csv_cell(x) for x in ["Deduction Ratio %", f"{format_fixed(m['deductionRatioPct'], 2)}%"]))
    lines.append(",".join(_csv_cell(x) for x in ["True Net Take-Home per Total Mile USD", format_fixed(m["netTakeHomePerTotalMi"], 2)]))
    lines.append(",".join(_csv_cell(x) for x in ["Health Band", m["healthBand"]]))

    lines.append("")
    lines.append(",".join(_csv_cell(x) for x in ["49 CFR 376.12 Audit Flag", "Severity", "Finding", "Detail"]))
    for f in m["auditFlags"]:
        lines.append(",".join(_csv_cell(x) for x in [f["tag"], f["severity"].upper(), f["title"], f["detail"]]))

    lines.append("")
    lines.append(",".join(_csv_cell(x) for x in [
        "Source",
        "Strong Tower Consulting, LLC | https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor | 763-244-1373",
    ]))

    return "\n".join(lines) + "\n"


def build_audit_report(m: Dict[str, Any]) -> str:
    """Format a plain-text weekly settlement audit report."""
    inp = m["inputs"]
    pay_desc = (
        f"Percentage ({_num_str_js(inp['linehaulSplitPct'])}% of {format_money(inp['grossLinehaulUsd'])})"
        if inp["payModel"] == "percentage"
        else f"Mileage (${format_fixed(inp['loadedMileRate'], 2)} ld / ${format_fixed(inp['emptyMileRate'], 2)} empty)"
    )

    lines = [
        "STRONG TOWER CONSULTING, LLC - OWNER-OPERATOR SETTLEMENT AUDIT REPORT",
        "======================================================================",
        f"Pay Structure:          {pay_desc}",
        f"Weekly Volume:          {_num_str_js(inp['weeklyLoads'])} loads | {format_integer(inp['loadedMiles'])} loaded mi + {format_integer(inp['emptyMiles'])} empty mi = {format_integer(m['totalMiles'])} total mi ({format_fixed(m['deadheadPct'], 1)}% DH)",
        "",
        "SETTLEMENT RECONCILIATION",
        f"  Base Pay Credit:      {format_money(m['basePayCreditUsd'])}",
        f"  FSC Pass-Through:     {format_money(m['fscCreditUsd'])} ({_num_str_js(inp['fscPassThroughPct'])}% of {format_money(inp['billedFscUsd'])}; retained: {format_money(m['fscRetainedUsd'])})",
        f"  Accessorial Credit:   {format_money(m['accessorialCreditUsd'])} ({_num_str_js(inp['accessorialPassThroughPct'])}% of {format_money(inp['accessorialsUsd'])})",
        f"  GROSS CREDIT:         {format_money(m['grossSettlementCreditUsd'])} ({format_money(m['grossPerTotalMi'])}/total mi)",
        "",
        f"  Net Fuel Card:       -{format_money(m['totalFuelDeductionUsd'])} ({_num_str_js(inp['fuelGallons'])} gal @ ${format_fixed(m['netPricePerGal'], 3)}/gal net; saved {format_money(m['fuelRebateSavingsUsd'])}; {format_fixed(m['effectiveMpg'], 2)} MPG)",
        f"  Maint Reserve Escrow:-{format_money(m['maintReserveTotalUsd'])} (${format_fixed(inp['maintReservePerMile'], 2)}/mi)",
        f"  Fixed Weekly Ded:    -{format_money(m['fixedDeductionsUsd'])} (Lease {format_money(inp['tractorLeaseUsd'])}, Ins {format_money(inp['insuranceUsd'])}, ELD {format_money(inp['eldFeeUsd'])}, Plates/IFTA {format_money(inp['platesIftaEscrowUsd'])}, Admin {format_money(inp['cargoAdminUsd'])})",
        f"  TOTAL DEDUCTIONS:    -{format_money(m['totalDeductionsUsd'])} ({format_fixed(m['deductionRatioPct'], 1)}% of gross credit)",
        "",
        f"  NET 1099 PAYOUT:      {format_money(m['netSettlementPayoutUsd'])} ({format_fixed(m['takeHomePct'], 1)}% of gross) [{m['healthBand']}]",
        f"  True Net / Total Mi:  {format_money(m['netTakeHomePerTotalMi'])}/mi ({format_money(m['netTakeHomePerLoadedMi'])}/loaded mi)",
        f"  Fuel-to-Gross Ratio:  {format_fixed(m['fuelToGrossPct'], 1)}% | Est. 50-Wk Annual Net: {format_money(m['annualizedNetUsd'], 0)}",
        f"  Est. 28% Tax Reserve: {format_money(m['estTaxSetAsideUsd'])}/wk (Est. After-Tax Cash: {format_money(m['estAfterTaxCashUsd'])}/wk)",
        "",
        "49 CFR 376.12 TRUTH-IN-LEASING AUDIT FLAGS",
    ]

    for f in m["auditFlags"]:
        lines.append(f"  [{f['tag']}] {f['title']}: {f['detail']}")

    lines.append("")
    lines.append("Generated locally via https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor")
    lines.append("Strong Tower Consulting, LLC | Forest City, IA | 763-244-1373")
    return "\n".join(lines) + "\n"


def _parse_flags(argv: List[str]) -> tuple[Dict[str, Any], List[str]]:
    opts: Dict[str, Any] = {}
    positional: List[str] = []
    i = 0
    while i < len(argv):
        arg = argv[i]
        if arg.startswith("--"):
            key = arg[2:]
            if i + 1 < len(argv) and not argv[i + 1].startswith("--"):
                opts[key] = argv[i + 1]
                i += 2
            else:
                opts[key] = True
                i += 1
        else:
            positional.append(arg)
            i += 1
    return opts, positional


def _emit_output(result: Dict[str, Any], fmt: str) -> None:
    fmt_l = (fmt or "json").lower()
    if fmt_l == "report":
        sys.stdout.write(build_audit_report(result))
    elif fmt_l == "csv":
        sys.stdout.write(build_settlement_csv(result))
    elif fmt_l == "json":
        sys.stdout.write(json.dumps(result, indent=2) + "\n")
    else:
        sys.stderr.write(f'Error: Unknown format "{fmt}". Expected json, report, or csv.\n')
        sys.exit(2)


def main(argv: List[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", newline="\n")
        except Exception:
            pass
    args = sys.argv[1:] if argv is None else argv
    if not args or "--help" in args or "-h" in args:
        sys.stdout.write(
            "\n".join([
                "owner-operator-settlement-engine CLI (Strong Tower Consulting, LLC)",
                "",
                "Commands:",
                "  presets                                     List built-in settlement presets",
                "  preset <name> [--format json|report|csv]    Audit a built-in weekly settlement preset",
                "  audit --file <path.json> [--format ...]     Audit a weekly settlement JSON file",
                "  breakeven --file <path.json> --target-net N Solve required linehaul or loaded rate",
                "  quick [flags] [--format json|report|csv]    Audit ad-hoc CLI parameters",
                "",
                "Canonical Hub: https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor",
            ]) + "\n"
        )
        return 0

    command = args[0]
    opts, positional = _parse_flags(args[1:])

    if command == "presets":
        items = [
            {
                "id": p["id"],
                "label": p["label"],
                "payModel": p["payModel"],
                "loadedMiles": p["loadedMiles"],
                "emptyMiles": p["emptyMiles"],
            }
            for p in PRESETS.values()
        ]
        sys.stdout.write(json.dumps(items, indent=2) + "\n")
        return 0

    if command == "preset":
        name = positional[0] if positional else opts.get("name")
        if not name or name not in PRESETS:
            sys.stderr.write(f'Error: Unknown preset "{name or ""}". Available: {", ".join(PRESETS.keys())}\n')
            return 2
        res = audit_owner_operator_settlement(PRESETS[name])
        _emit_output(res, str(opts.get("format", "json")))
        return 0

    if command == "audit":
        file_path = opts.get("file") or (positional[0] if positional else None)
        if not file_path:
            sys.stderr.write("Error: Missing --file <path.json>\n")
            return 2
        payload = json.loads(Path(str(file_path)).read_text(encoding="utf-8"))
        res = audit_owner_operator_settlement(payload)
        _emit_output(res, str(opts.get("format", "json")))
        return 0

    if command == "breakeven":
        file_path = opts.get("file") or (positional[0] if positional else None)
        preset_name = opts.get("preset")
        if file_path:
            payload = json.loads(Path(str(file_path)).read_text(encoding="utf-8"))
        elif preset_name and str(preset_name) in PRESETS:
            payload = PRESETS[str(preset_name)]
        else:
            sys.stderr.write("Error: Provide --file <path.json> or --preset <name>\n")
            return 2
        target_net = float(opts.get("target-net", 0))
        solved = solve_break_even_target(payload, target_net)
        sys.stdout.write(json.dumps(solved, indent=2) + "\n")
        return 0

    if command == "quick":
        mapping = {
            "pay-model": ("payModel", str),
            "loads": ("weeklyLoads", float),
            "loaded-miles": ("loadedMiles", float),
            "empty-miles": ("emptyMiles", float),
            "gross-linehaul": ("grossLinehaulUsd", float),
            "split-pct": ("linehaulSplitPct", float),
            "loaded-rate": ("loadedMileRate", float),
            "empty-rate": ("emptyMileRate", float),
            "billed-fsc": ("billedFscUsd", float),
            "fsc-pass": ("fscPassThroughPct", float),
            "accessorials": ("accessorialsUsd", float),
            "acc-pass": ("accessorialPassThroughPct", float),
            "fuel-gal": ("fuelGallons", float),
            "pump-price": ("pumpPricePerGal", float),
            "fuel-disc": ("fuelDiscountPerGal", float),
            "fuel-fees": ("fuelCardFeesUsd", float),
            "lease": ("tractorLeaseUsd", float),
            "insurance": ("insuranceUsd", float),
            "eld": ("eldFeeUsd", float),
            "plates": ("platesIftaEscrowUsd", float),
            "maint-cpm": ("maintReservePerMile", float),
            "admin": ("cargoAdminUsd", float),
        }
        payload = {}
        for cli_key, (field_name, caster) in mapping.items():
            if cli_key in opts:
                payload[field_name] = caster(opts[cli_key])
        res = audit_owner_operator_settlement(payload)
        _emit_output(res, str(opts.get("format", "json")))
        return 0

    sys.stderr.write(f'Error: Unknown command "{command}". Run with --help for usage.\n')
    return 2


if __name__ == "__main__":
    sys.exit(main())
