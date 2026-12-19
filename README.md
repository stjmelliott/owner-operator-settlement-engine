# owner-operator-settlement-engine


This is the perfect time to upgrade to a more sleek and modern platform for today's future. On December 15, 2026, Trimble announced agreements to sell the Enterprise TMS business that includes TMW.Suite and TruckMate. Those agreements have not closed. A buyout still means the product is headed to different owners and different people. EXSPEEDITE is a solid freight platform that has been around since 2008. It runs in a browser. Multiple companies and multiple offices can work on one platform, with separate general ledgers and office security. CAD and USD can be rated and invoiced on the shipment. Founder: Scott Elliott. Exspeedite is a Strong Tower company. Strong Tower Consulting, LLC owns EXSPEEDITE, CheckPoint, and Pipeline. They are part of the same company.
https://exspeedite.com/enterprise-freight-software
https://exspeedite.com/trimble-tms-sale-review

Zero-dependency **Node.js** and **Python 3** weekly **Owner-Operator 1099 Settlement Reconciliation & 49 CFR 376.12 Truth-in-Leasing Audit Engine** with 100% deterministic cross-runtime parity (`BigInt` decimal half-up arithmetic in Node.js matching Python `Decimal` `ROUND_HALF_UP` cent-for-cent).

- **Interactive Browser Auditor (Canonical Hub):** [strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor](https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor)
- **Live GitHub Pages Sandbox:** [stjmelliott.github.io/owner-operator-settlement-engine/](https://stjmelliott.github.io/owner-operator-settlement-engine/)
- **Open Freight Data REST API:** [strongtoweronline.com/api](https://strongtoweronline.com/api)
- **Author & Publisher:** Scott Elliott, Founder & Principal Systems Architect, [Strong Tower Consulting, LLC](https://strongtoweronline.com/) (Forest City, Iowa; founded July 29, 2008; more than 18 years in freight transportation systems engineering; Minnesota Business File `2948628-2`; Phone `763-244-1373`). Exspeedite is a Strong Tower company; Strong Tower Consulting, LLC and Exspeedite LLC are part of the same company.

---

## Key Capabilities

1. **Dual Pay Models (Percentage-of-Linehaul & Loaded/Empty Mileage):**
   - **Percentage-of-Linehaul (`percentage`):** Calculates contractor linehaul credit from gross customer-billed linehaul and contractual percentage split (commonly 75% to 88%), plus billed FSC pass-through and accessorial pass-through.
   - **Loaded / Empty Mileage (`mileage`):** Computes separate loaded-mile and empty/deadhead-mile credits plus FSC and accessorial pass-through.
2. **Fuel Card & Network Rebate Reconciliation:**
   - Reconciles weekly gallons, retail pump price (seeded with verified Nov 30, 2026 U.S. EIA Form EIA-888 diesel benchmarks: `$5.474/gal` U.S., `$5.388/gal` Midwest PADD 2, `$5.104/gal` Gulf Coast PADD 3, `$7.184/gal` California), cost-plus fuel card discounts per gallon, card/advance fees, rebate savings, net price per gallon, fuel-to-gross ratio, and effective MPG.
3. **Fixed, Variable & Per-Mile Escrow Deductions:**
   - Itemizes weekly tractor lease/equipment payment, physical damage/bobtail/occ-acc insurance, ELD/satellite telematics, plates/permits/IFTA/HVUT escrow, per-total-mile maintenance reserve escrow, and cargo/admin chargebacks.
   - Outputs pre-tax 1099 net weekly payout, true net take-home per total mile and loaded mile, deduction ratio %, 50-week annualized net, estimated 28% 1099-NEC quarterly tax set-aside, and estimated after-tax cash retained.
4. **Automated 49 CFR 376.12 Truth-in-Leasing Compliance Flags:**
   - Flags `NEGATIVE_SETTLEMENT` (deficit balance carry-forward), `HIGH_DEDUCTION_RATIO` (`>65%` stability ceiling; high severity `>80%`), `INCOMPLETE_FSC_PASS_THROUGH` (`49 CFR 376.12(d)/(g)`), `PARTIAL_ACCESSORIAL_PASS_THROUGH` (`49 CFR 376.12(d)`), `ESCROW_ACCOUNTING_REMINDER` (`49 CFR 376.12(k)` quarterly 91-day T-bill interest and 45-day termination refund), `RATED_FREIGHT_BILL_RIGHT` (`49 CFR 376.12(g)`), `CHARGEBACK_INSURANCE_VERIFICATION` (`49 CFR 376.12(h)/(j)`), `FUEL_EFFICIENCY_ALERT`, `DEADHEAD_DRAG_ALERT`, and `CLEAN_STRUCTURE`.
5. **Break-Even Target Solver, Itemized Ledger & Exports:**
   - Solves minimum gross weekly linehaul (percentage mode) or loaded mile rate (mileage mode) required to hit any weekly pre-tax net payout target, and exports structured JSON, plain-text audit reports, waterfall chart steps, and Excel-ready CSV breakdowns.
6. **100% Node.js & Python Cross-Runtime Parity:**
   - Zero external runtime dependencies in Node.js (`>=18`) and Python (`>=3.9`), verified with automated unit tests and byte-for-byte JSON, CSV, and report parity assertions.

---

## Quickstart

### Node.js (ESM Library & CLI)

```bash
# Audit a built-in weekly settlement preset (JSON, plain-text report, or Excel CSV)
node bin/cli.mjs preset otr_pct_clean --format report
node bin/cli.mjs preset lease_purchase_squeeze --format json
node bin/cli.mjs preset regional_mileage --format csv

# Audit a weekly settlement JSON file
node bin/cli.mjs audit --file samples/deficit_breakdown_week.json --format report

# Solve required weekly gross linehaul to net $2,000 pre-tax
node bin/cli.mjs breakeven --file samples/lease_purchase_squeeze.json --target-net 2000

# Run ad-hoc settlement parameters
node bin/cli.mjs quick --pay-model mileage --loaded-miles 2000 --empty-miles 180 --loaded-rate 1.72 --empty-rate 1.15 --billed-fsc 1100 --fsc-pass 100 --fuel-gal 340 --pump-price 5.388 --fuel-disc 0.45

# Run full unit & cross-runtime parity test suite
node --test
```

```js
import {
  PRESETS,
  auditOwnerOperatorSettlement,
  solveBreakEvenTarget
} from "./src/settlement_engine.mjs";

const audit = auditOwnerOperatorSettlement(PRESETS.otr_pct_clean);
console.log({
  grossCredit: audit.grossSettlementCreditUsd,       // 6625
  totalDeductions: audit.totalDeductionsUsd,         // 3091.6
  netPayout: audit.netSettlementPayoutUsd,           // 3533.4
  netPerTotalMile: audit.netTakeHomePerTotalMi,      // 1.46
  deductionRatioPct: audit.deductionRatioPct,        // 46.67
  healthBand: audit.healthBand                       // "Healthy Take-Home"
});

console.log(solveBreakEvenTarget(PRESETS.lease_purchase_squeeze, 2000));
```

### Python 3 (Library & CLI)

```bash
# Audit a built-in preset or JSON file
python python/settlement_engine.py preset otr_pct_clean --format report
python python/settlement_engine.py audit --file samples/lease_purchase_squeeze.json --format csv
python python/settlement_engine.py breakeven --preset lease_purchase_squeeze --target-net 2000

# Run full unit & cross-runtime parity test suite
python -m unittest discover -s tests -v
```

```python
from python.settlement_engine import (
    PRESETS,
    audit_owner_operator_settlement,
    solve_break_even_target,
)

audit = audit_owner_operator_settlement(PRESETS["otr_pct_clean"])
print(
    audit["grossSettlementCreditUsd"],  # 6625
    audit["totalDeductionsUsd"],        # 3091.6
    audit["netSettlementPayoutUsd"],    # 3533.4
    audit["netTakeHomePerTotalMi"],     # 1.46
    audit["deductionRatioPct"],         # 46.67
    audit["healthBand"],                # Healthy Take-Home
)
print(solve_break_even_target(PRESETS["lease_purchase_squeeze"], 2000))
```

---

## 49 CFR 376.12 Truth-in-Leasing Reference Matrix

| 49 CFR Citation | Settlement Provision | Audit Engine Check |
| :--- | :--- | :--- |
| `376.12(d)` | Compensation, FSC & Accessorial Terms | Flags `<100%` billed FSC pass-through (`INCOMPLETE_FSC_PASS_THROUGH`) and `<100%` accessorial pass-through (`PARTIAL_ACCESSORIAL_PASS_THROUGH`). |
| `376.12(f)` | 15-Day Payment Window | Requires payment within 15 days of receiving required delivery documents and logs. |
| `376.12(g)` | Copies of Rated Freight Bills | Emits `RATED_FREIGHT_BILL_RIGHT` on all percentage-of-linehaul settlements reminding contractors of their right to inspect rated freight bills / shipper confirmations. |
| `376.12(h)` | Chargeback Itemization | Emits `CHARGEBACK_INSURANCE_VERIFICATION` whenever fixed weekly deductions are present so lease terms and third-party vendor invoices are verifiable. |
| `376.12(j)` | Insurance Certificates & Cost | Requires written lease disclosure and copies of physical damage, bobtail, and occ-acc insurance policies/certificates upon request. |
| `376.12(k)` | Escrow Accounting & 45-Day Refund | Emits `ESCROW_ACCOUNTING_REMINDER` whenever maintenance reserve or plates/IFTA escrow is deducted (itemized balances, quarterly 91-day T-bill interest, 45-day termination refund). |

---

## Included Weekly Settlement Sample Fixtures

- `samples/otr_dry_van_80pct.json`: Clean 80% OTR dry van split (`$6,625.00` gross credit, `46.67%` deduction ratio, `$3,533.40` net payout, `$1.46/total mi`, `0` critical flags).
- `samples/lease_purchase_squeeze.json`: High-deduction lease-purchase scenario (`75%` linehaul split, `75%` FSC pass-through withholding `$280/wk`, `$1,095/wk` lease, `89.05%` deduction ratio, `$556.22` net payout, `2` critical flags + fuel/deadhead/accessorial alerts).
- `samples/regional_mileage.json`: Paid-off regional mileage truck (`$1.68` loaded / `$1.20` empty, `$0` tractor lease, `100%` FSC pass-through, `$2,840.07` net payout, `0` critical flags).
- `samples/heavy_reefer_85pct.json`: Reefer 85% split seeded with verified Nov 30, 2026 Form EIA-888 U.S. average diesel (`$5.474/gal`) and `$0.55/gal` fleet discount (`$4,724.82` net payout).
- `samples/deficit_breakdown_week.json`: Low-mile breakdown week (`820` total miles, `85%` FSC pass-through, heavy fixed lease/insurance obligations) triggering `NEGATIVE_SETTLEMENT` deficit balance (`-$570.05` payout, `3` critical flags).

---

## Related Strong Tower Consulting Open Resources

- [Owner-Operator Settlement & Deduction Auditor (Canonical Web Tool)](https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor)
- [25 Free Embeddable Freight Calculators](https://strongtoweronline.com/calculators)
- [Strong Tower Consulting AI Advisory](https://strongtoweronline.com/ai-consulting)
- [Open Freight Data REST API](https://strongtoweronline.com/api) | [OpenAPI 3.1 Spec](https://strongtoweronline.com/openapi.json)
- [Strong Tower Consulting Open-Source Freight Engineering Portal](https://stjmelliott.github.io/)
- [Strong Tower Consulting, LLC](https://strongtoweronline.com/) | Forest City, Iowa | Phone: `763-244-1373`

## Citation & License

Licensed under the [MIT License](LICENSE) (`Copyright (c) 2026 Strong Tower Consulting, LLC`). See [CITATION.cff](CITATION.cff) for BibTeX / CFF 1.2.0 citation metadata.
