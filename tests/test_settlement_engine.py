import json
import subprocess
import unittest
from pathlib import Path

from python.settlement_engine import (
    EIA_DIESEL_BENCHMARKS_2026_11_30,
    PRESETS,
    audit_owner_operator_settlement,
    build_audit_report,
    build_settlement_csv,
    solve_break_even_target,
)

ROOT = Path(__file__).resolve().parent.parent
NODE_CLI = ROOT / "bin" / "cli.mjs"
PY_CLI = ROOT / "python" / "settlement_engine.py"


class TestOwnerOperatorSettlementEngine(unittest.TestCase):
    def test_otr_dry_van_80pct_preset(self) -> None:
        m = audit_owner_operator_settlement(PRESETS["otr_pct_clean"])
        self.assertEqual(m["inputs"]["payModel"], "percentage")
        self.assertEqual(m["totalMiles"], 2420)
        self.assertEqual(m["deadheadPct"], 9.92)
        self.assertEqual(m["basePayCreditUsd"], 5160)
        self.assertEqual(m["fscCreditUsd"], 1240)
        self.assertEqual(m["fscRetainedUsd"], 0)
        self.assertEqual(m["accessorialCreditUsd"], 225)
        self.assertEqual(m["grossSettlementCreditUsd"], 6625)
        self.assertEqual(m["netPricePerGal"], 4.4)
        self.assertEqual(m["fuelRebateSavingsUsd"], 165.6)
        self.assertEqual(m["netFuelCardUsd"], 1619.2)
        self.assertEqual(m["totalFuelDeductionUsd"], 1631.2)
        self.assertEqual(m["effectiveMpg"], 6.58)
        self.assertEqual(m["maintReserveTotalUsd"], 290.4)
        self.assertEqual(m["fixedDeductionsUsd"], 1170)
        self.assertEqual(m["variableDeductionsUsd"], 1921.6)
        self.assertEqual(m["totalDeductionsUsd"], 3091.6)
        self.assertEqual(m["netSettlementPayoutUsd"], 3533.4)
        self.assertEqual(m["annualizedNetUsd"], 176670)
        self.assertEqual(m["estTaxSetAsideUsd"], 989.35)
        self.assertEqual(m["estAfterTaxCashUsd"], 2544.05)
        self.assertEqual(m["netTakeHomePerTotalMi"], 1.46)
        self.assertEqual(m["netTakeHomePerLoadedMi"], 1.62)
        self.assertEqual(m["deductionRatioPct"], 46.67)
        self.assertEqual(m["fuelToGrossPct"], 24.62)
        self.assertEqual(m["takeHomePct"], 53.33)
        self.assertEqual(m["healthBand"], "Healthy Take-Home")
        self.assertEqual(m["criticalFlagCount"], 0)
        self.assertEqual(m["auditFlags"][0]["code"], "CLEAN_STRUCTURE")

    def test_lease_purchase_squeeze_triggers_49_cfr_376_12_flags(self) -> None:
        m = audit_owner_operator_settlement(PRESETS["lease_purchase_squeeze"])
        self.assertEqual(m["basePayCreditUsd"], 4087.5)
        self.assertEqual(m["fscCreditUsd"], 840)
        self.assertEqual(m["fscRetainedUsd"], 280)
        self.assertEqual(m["grossSettlementCreditUsd"], 5077.5)
        self.assertEqual(m["totalDeductionsUsd"], 4521.28)
        self.assertEqual(m["netSettlementPayoutUsd"], 556.22)
        self.assertEqual(m["deductionRatioPct"], 89.05)
        self.assertEqual(m["healthBand"], "Margin Squeeze / Audit Warning")
        self.assertEqual(m["criticalFlagCount"], 2)

        codes = {f["code"] for f in m["auditFlags"]}
        for expected in [
            "HIGH_DEDUCTION_RATIO",
            "INCOMPLETE_FSC_PASS_THROUGH",
            "PARTIAL_ACCESSORIAL_PASS_THROUGH",
            "FUEL_EFFICIENCY_ALERT",
            "DEADHEAD_DRAG_ALERT",
            "ESCROW_ACCOUNTING_REMINDER",
            "RATED_FREIGHT_BILL_RIGHT",
            "CHARGEBACK_INSURANCE_VERIFICATION",
        ]:
            self.assertIn(expected, codes)
        self.assertNotIn("CLEAN_STRUCTURE", codes)

    def test_regional_mileage_model(self) -> None:
        m = audit_owner_operator_settlement(PRESETS["regional_mileage"])
        self.assertEqual(m["inputs"]["payModel"], "mileage")
        self.assertEqual(m["loadedMilePayUsd"], 3225.6)
        self.assertEqual(m["emptyMilePayUsd"], 336)
        self.assertEqual(m["basePayCreditUsd"], 3561.6)
        self.assertEqual(m["grossSettlementCreditUsd"], 5021.6)
        self.assertEqual(m["netSettlementPayoutUsd"], 2840.07)
        self.assertEqual(m["criticalFlagCount"], 0)
        codes = {f["code"] for f in m["auditFlags"]}
        self.assertNotIn("RATED_FREIGHT_BILL_RIGHT", codes)
        self.assertIn("CLEAN_STRUCTURE", codes)

    def test_heavy_reefer_85_eia_benchmark(self) -> None:
        self.assertEqual(EIA_DIESEL_BENCHMARKS_2026_11_30["usAverage"], 5.474)
        m = audit_owner_operator_settlement(PRESETS["heavy_reefer_85"])
        self.assertEqual(m["grossSettlementCreditUsd"], 8717.5)
        self.assertEqual(m["fuelRebateSavingsUsd"], 244.75)
        self.assertEqual(m["netSettlementPayoutUsd"], 4724.82)

    def test_deficit_breakdown_negative_settlement(self) -> None:
        m = audit_owner_operator_settlement(PRESETS["deficit_breakdown_week"])
        self.assertLess(m["netSettlementPayoutUsd"], 0)
        self.assertEqual(m["estTaxSetAsideUsd"], 0)
        self.assertEqual(m["healthBand"], "Negative / Deficit Settlement")
        self.assertEqual(m["healthClass"], "loss")
        self.assertEqual(m["criticalFlagCount"], 3)
        codes = {f["code"] for f in m["auditFlags"]}
        self.assertIn("NEGATIVE_SETTLEMENT", codes)

    def test_half_cent_round_half_up_exactness(self) -> None:
        m = audit_owner_operator_settlement({
            "payModel": "percentage",
            "weeklyLoads": 1,
            "loadedMiles": 1000,
            "emptyMiles": 0,
            "grossLinehaulUsd": 1001,
            "linehaulSplitPct": 75.5,
            "billedFscUsd": 0,
            "fscPassThroughPct": 100,
            "accessorialsUsd": 0,
            "accessorialPassThroughPct": 100,
            "fuelGallons": 1,
            "pumpPricePerGal": 1.005,
            "fuelDiscountPerGal": 0,
            "fuelCardFeesUsd": 0,
            "tractorLeaseUsd": 0,
            "insuranceUsd": 0,
            "eldFeeUsd": 0,
            "platesIftaEscrowUsd": 0,
            "maintReservePerMile": 0,
            "cargoAdminUsd": 0,
        })
        self.assertEqual(m["basePayCreditUsd"], 755.76)
        self.assertEqual(m["netFuelCardUsd"], 1.01)

    def test_break_even_solver_both_models(self) -> None:
        pct = solve_break_even_target(PRESETS["lease_purchase_squeeze"], 2000)
        self.assertEqual(pct["payModel"], "percentage")
        self.assertEqual(pct["requiredGrossCreditUsd"], 6521.28)
        recheck = audit_owner_operator_settlement({
            **PRESETS["lease_purchase_squeeze"],
            "grossLinehaulUsd": pct["requiredGrossLinehaulUsd"],
        })
        self.assertAlmostEqual(recheck["netSettlementPayoutUsd"], 2000.0, delta=0.02)

        mil = solve_break_even_target(PRESETS["regional_mileage"], 2500)
        self.assertEqual(mil["payModel"], "mileage")
        recheck_mil = audit_owner_operator_settlement({
            **PRESETS["regional_mileage"],
            "loadedMileRate": mil["requiredLoadedMileRate"],
        })
        self.assertAlmostEqual(recheck_mil["netSettlementPayoutUsd"], 2500.0, delta=0.10)

    def test_csv_and_report_outputs(self) -> None:
        m = audit_owner_operator_settlement(PRESETS["otr_pct_clean"])
        csv_text = build_settlement_csv(m)
        self.assertIn("GROSS SETTLEMENT CREDIT,6625.00", csv_text)
        self.assertIn("NET WEEKLY SETTLEMENT PAYOUT (Pre-Tax 1099),3533.40", csv_text)
        report = build_audit_report(m)
        self.assertIn("STRONG TOWER CONSULTING, LLC - OWNER-OPERATOR SETTLEMENT AUDIT REPORT", report)
        self.assertIn("$3,533.40", report)

    def test_cross_runtime_parity_against_nodejs_cli(self) -> None:
        for preset_name in PRESETS:
            for fmt in ("json", "csv", "report"):
                node_res = subprocess.run(
                    ["node", str(NODE_CLI), "preset", preset_name, "--format", fmt],
                    capture_output=True,
                    text=True,
                    check=True,
                )
                py_res = subprocess.run(
                    ["python", str(PY_CLI), "preset", preset_name, "--format", fmt],
                    capture_output=True,
                    text=True,
                    check=True,
                )
                if fmt == "json":
                    self.assertEqual(
                        json.loads(node_res.stdout),
                        json.loads(py_res.stdout),
                        f"JSON parity mismatch for preset {preset_name}",
                    )
                else:
                    self.assertEqual(
                        node_res.stdout,
                        py_res.stdout,
                        f"{fmt.upper()} parity mismatch for preset {preset_name}",
                    )

    def test_cli_sample_files_parity(self) -> None:
        for sample in sorted((ROOT / "samples").glob("*.json")):
            node_res = subprocess.run(
                ["node", str(NODE_CLI), "audit", "--file", str(sample)],
                capture_output=True,
                text=True,
                check=True,
            )
            py_res = subprocess.run(
                ["python", str(PY_CLI), "audit", "--file", str(sample)],
                capture_output=True,
                text=True,
                check=True,
            )
            self.assertEqual(
                json.loads(node_res.stdout),
                json.loads(py_res.stdout),
                f"Sample parity mismatch for {sample.name}",
            )


if __name__ == "__main__":
    unittest.main()
