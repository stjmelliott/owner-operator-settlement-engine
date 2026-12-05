#!/usr/bin/env node
/**
 * Zero-dependency CLI for owner-operator-settlement-engine.
 *
 * Usage:
 *   node bin/cli.mjs preset otr_pct_clean [--format json|report|csv]
 *   node bin/cli.mjs audit --file samples/lease_purchase_squeeze.json [--format json|report|csv]
 *   node bin/cli.mjs breakeven --file samples/lease_purchase_squeeze.json --target-net 2000
 *   node bin/cli.mjs quick --pay-model mileage --loaded-miles 2000 --empty-miles 200 ...
 *   node bin/cli.mjs presets
 */

import { readFileSync } from "node:fs";
import {
  PRESETS,
  auditOwnerOperatorSettlement,
  buildAuditReport,
  buildSettlementCsv,
  solveBreakEvenTarget
} from "../src/settlement_engine.mjs";

function printHelp() {
  process.stdout.write(
    [
      "owner-operator-settlement-engine CLI (Strong Tower Consulting, LLC)",
      "",
      "Commands:",
      "  presets                                     List built-in settlement presets",
      "  preset <name> [--format json|report|csv]    Audit a built-in weekly settlement preset",
      "  audit --file <path.json> [--format ...]     Audit a weekly settlement JSON file",
      "  breakeven --file <path.json> --target-net N Solve required linehaul or loaded rate",
      "  quick [flags] [--format json|report|csv]    Audit ad-hoc CLI parameters",
      "",
      "Quick Flags:",
      "  --pay-model percentage|mileage  --loads N  --loaded-miles N  --empty-miles N",
      "  --gross-linehaul N  --split-pct N  --loaded-rate N  --empty-rate N",
      "  --billed-fsc N  --fsc-pass N  --accessorials N  --acc-pass N",
      "  --fuel-gal N  --pump-price N  --fuel-disc N  --fuel-fees N",
      "  --lease N  --insurance N  --eld N  --plates N  --maint-cpm N  --admin N",
      "",
      "Canonical Hub: https://strongtoweronline.com/calculators/owner-operator-settlement-and-deduction-auditor"
    ].join("\n") + "\n"
  );
}

function parseFlags(argv) {
  const opts = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        opts[key] = next;
        i += 1;
      } else {
        opts[key] = true;
      }
    } else {
      positional.push(arg);
    }
  }
  return { opts, positional };
}

function emitOutput(result, format) {
  const fmt = (format || "json").toLowerCase();
  if (fmt === "report") {
    process.stdout.write(buildAuditReport(result));
  } else if (fmt === "csv") {
    process.stdout.write(buildSettlementCsv(result));
  } else if (fmt === "json") {
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } else {
    process.stderr.write(`Error: Unknown format "${format}". Expected json, report, or csv.\n`);
    process.exit(2);
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    printHelp();
    process.exit(0);
  }

  const command = args[0];
  const { opts, positional } = parseFlags(args.slice(1));

  if (command === "presets") {
    const list = Object.values(PRESETS).map((p) => ({
      id: p.id,
      label: p.label,
      payModel: p.payModel,
      loadedMiles: p.loadedMiles,
      emptyMiles: p.emptyMiles
    }));
    process.stdout.write(JSON.stringify(list, null, 2) + "\n");
    process.exit(0);
  }

  if (command === "preset") {
    const name = positional[0] || opts.name;
    if (!name || !PRESETS[name]) {
      process.stderr.write(`Error: Unknown preset "${name || ""}". Available: ${Object.keys(PRESETS).join(", ")}\n`);
      process.exit(2);
    }
    const result = auditOwnerOperatorSettlement(PRESETS[name]);
    emitOutput(result, opts.format || "json");
    process.exit(0);
  }

  if (command === "audit") {
    const filePath = opts.file || positional[0];
    if (!filePath) {
      process.stderr.write("Error: Missing --file <path.json>\n");
      process.exit(2);
    }
    const payload = JSON.parse(readFileSync(filePath, "utf8"));
    const result = auditOwnerOperatorSettlement(payload);
    emitOutput(result, opts.format || "json");
    process.exit(0);
  }

  if (command === "breakeven") {
    const filePath = opts.file || positional[0];
    const presetName = opts.preset;
    let payload;
    if (filePath) {
      payload = JSON.parse(readFileSync(filePath, "utf8"));
    } else if (presetName && PRESETS[presetName]) {
      payload = PRESETS[presetName];
    } else {
      process.stderr.write("Error: Provide --file <path.json> or --preset <name>\n");
      process.exit(2);
    }
    const targetNet = opts["target-net"] !== undefined ? Number(opts["target-net"]) : 0;
    const solved = solveBreakEvenTarget(payload, targetNet);
    process.stdout.write(JSON.stringify(solved, null, 2) + "\n");
    process.exit(0);
  }

  if (command === "quick") {
    const input = {};
    if (opts["pay-model"]) input.payModel = opts["pay-model"];
    if (opts.loads !== undefined) input.weeklyLoads = Number(opts.loads);
    if (opts["loaded-miles"] !== undefined) input.loadedMiles = Number(opts["loaded-miles"]);
    if (opts["empty-miles"] !== undefined) input.emptyMiles = Number(opts["empty-miles"]);
    if (opts["gross-linehaul"] !== undefined) input.grossLinehaulUsd = Number(opts["gross-linehaul"]);
    if (opts["split-pct"] !== undefined) input.linehaulSplitPct = Number(opts["split-pct"]);
    if (opts["loaded-rate"] !== undefined) input.loadedMileRate = Number(opts["loaded-rate"]);
    if (opts["empty-rate"] !== undefined) input.emptyMileRate = Number(opts["empty-rate"]);
    if (opts["billed-fsc"] !== undefined) input.billedFscUsd = Number(opts["billed-fsc"]);
    if (opts["fsc-pass"] !== undefined) input.fscPassThroughPct = Number(opts["fsc-pass"]);
    if (opts.accessorials !== undefined) input.accessorialsUsd = Number(opts.accessorials);
    if (opts["acc-pass"] !== undefined) input.accessorialPassThroughPct = Number(opts["acc-pass"]);
    if (opts["fuel-gal"] !== undefined) input.fuelGallons = Number(opts["fuel-gal"]);
    if (opts["pump-price"] !== undefined) input.pumpPricePerGal = Number(opts["pump-price"]);
    if (opts["fuel-disc"] !== undefined) input.fuelDiscountPerGal = Number(opts["fuel-disc"]);
    if (opts["fuel-fees"] !== undefined) input.fuelCardFeesUsd = Number(opts["fuel-fees"]);
    if (opts.lease !== undefined) input.tractorLeaseUsd = Number(opts.lease);
    if (opts.insurance !== undefined) input.insuranceUsd = Number(opts.insurance);
    if (opts.eld !== undefined) input.eldFeeUsd = Number(opts.eld);
    if (opts.plates !== undefined) input.platesIftaEscrowUsd = Number(opts.plates);
    if (opts["maint-cpm"] !== undefined) input.maintReservePerMile = Number(opts["maint-cpm"]);
    if (opts.admin !== undefined) input.cargoAdminUsd = Number(opts.admin);

    const result = auditOwnerOperatorSettlement(input);
    emitOutput(result, opts.format || "json");
    process.exit(0);
  }

  process.stderr.write(`Error: Unknown command "${command}". Run with --help for usage.\n`);
  process.exit(2);
}

main();
