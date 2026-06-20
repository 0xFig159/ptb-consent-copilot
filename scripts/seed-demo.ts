#!/usr/bin/env bun
/**
 * Seed demo ConsentReceipts on Sui Testnet.
 *
 * Creates 3 demo receipts representing:
 *   1. A swap PTB (low risk)
 *   2. An authorize/capability PTB (medium risk)
 *   3. A large payment PTB (high risk)
 *
 * Prerequisites: deploy.ts must have been run successfully.
 * The deploy output is read from deployments/testnet.json.
 */

import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const DEPLOYMENTS_FILE = resolve(import.meta.dirname, "..", "deployments", "testnet.json");

interface Deployment {
  network: string;
  packageId: string;
  adminCapId: string;
  signer: string;
  txDigest: string;
  deployedAt: string;
}

function run(cmd: string): string {
  console.log(`> ${cmd}`);
  return execSync(cmd, { encoding: "utf-8" });
}

async function main() {
  console.log("=== PTB Consent Copilot — Seed Demo Receipts ===\n");

  // Read deployment
  if (!existsSync(DEPLOYMENTS_FILE)) {
    console.error(`Deployment file not found: ${DEPLOYMENTS_FILE}`);
    console.error("Run bun run testnet:deploy first.");
    process.exit(1);
  }

  const deployment: Deployment = JSON.parse(readFileSync(DEPLOYMENTS_FILE, "utf-8"));
  const { packageId } = deployment;
  console.log(`Package ID: ${packageId}\n`);

  // Demo receipts to create (using sui client call)
  const demos = [
    {
      name: "Swap PTB (low risk)",
      ptbHash: "0xa1b2c3d4",
      riskScore: 15,
      summaryHash: "0xsum_swap_low_risk",
    },
    {
      name: "Authorize Capability (medium risk)",
      ptbHash: "0xe5f6a7b8",
      riskScore: 55,
      summaryHash: "0xsum_auth_medium_risk",
    },
    {
      name: "Large Payment (high risk)",
      ptbHash: "0xc9d0e1f2",
      riskScore: 85,
      summaryHash: "0xsum_payment_high_risk",
    },
  ];

  for (const demo of demos) {
    console.log(`\n--- ${demo.name} ---`);
    const cmd = [
      "sui client call",
      `--package ${packageId}`,
      "--module consent_receipt",
      "--function mint",
      `--args "${demo.ptbHash}" "${demo.riskScore}" "${demo.summaryHash}"`,
      "--gas-budget 20000000",
      "--json",
    ].join(" ");

    try {
      const output = run(cmd);
      const result = JSON.parse(output);
      const digest = result.digest ?? result.effects?.digest ?? "unknown";
      console.log(`  Digest: ${digest}`);

      // Extract the created receipt object ID
      const created = result.effects?.created ?? result.effects?.created ?? [];
      for (const obj of created) {
        const type = obj.type?.body?.type ?? obj.type ?? "";
        if (type.includes("ConsentReceipt")) {
          const objId = obj.reference?.objectId ?? obj.objectId ?? "";
          console.log(`  Receipt Object ID: ${objId}`);
        }
      }

      console.log(`  Explorer: https://suiscan.xyz/testnet/tx/${digest}`);
    } catch (err) {
      console.error(`  Failed: ${err instanceof Error ? err.message : "unknown error"}`);
    }
  }

  console.log("\n=== Seed complete ===");
}

main().catch(console.error);
