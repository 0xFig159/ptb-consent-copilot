#!/usr/bin/env bun
/**
 * Deploy the Move contract to Sui Testnet.
 *
 * Prerequisites:
 *   1. sui keytool list — ensure an active key exists
 *   2. sui client switch --env testnet
 *   3. The active address should have testnet SUI (use sui client faucet)
 *
 * Output: writes to deployments/testnet.json
 */

import { execSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";

const CONTRACTS_DIR = resolve(import.meta.dirname, "..", "contracts", "consent_copilot");
const DEPLOYMENTS_DIR = resolve(import.meta.dirname, "..", "deployments");
const DEPLOYMENTS_FILE = resolve(DEPLOYMENTS_DIR, "testnet.json");

function run(cmd: string): string {
  console.log(`> ${cmd}`);
  return execSync(cmd, { encoding: "utf-8", cwd: CONTRACTS_DIR });
}

async function main() {
  console.log("=== PTB Consent Copilot — Deploy to Testnet ===\n");

  // 1. Build
  console.log("Building Move package...");
  try {
    run("sui move build");
    console.log("Build OK\n");
  } catch {
    console.error("Build failed. Check your Move code.");
    process.exit(1);
  }

  // 2. Check active env
  const envOutput = run("sui client active-env");
  const env = envOutput.trim();
  console.log(`Active environment: ${env}`);
  if (env !== "testnet") {
    console.error("ERROR: Active env is not testnet. Run: sui client switch --env testnet");
    process.exit(1);
  }

  // 3. Check active address
  const addrOutput = run("sui client active-address");
  const signer = addrOutput.trim();
  console.log(`Signer address: ${signer}`);

  // 4. Check gas
  const gasOutput = run(`sui client gas ${signer}`);
  const gasLines = gasOutput.trim().split("\n");
  // The last line has the total
  const totalLine = gasLines[gasLines.length - 1];
  console.log(`Gas: ${totalLine}`);

  // 5. Publish
  console.log("\nPublishing package...");
  const publishOutput = run(
    "sui client publish --gas-budget 50000000 --skip-dependency-verification --json"
  );

  let publishJson;
  try {
    publishJson = JSON.parse(publishOutput);
  } catch {
    console.error("Failed to parse publish output:\n", publishOutput.slice(0, 2000));
    process.exit(1);
  }

  // Extract package ID and objects
  const effects = publishJson.effects;
  const created = effects?.created ?? [];
  const mutated = effects?.mutatedObjects ?? effects?.mutated ?? [];

  let packageId = "";
  let adminCapId = "";

  for (const obj of created) {
    const type = obj.type?.body?.type ?? obj.type ?? "";
    if (type.includes("package") || obj.metadata?.type === "package") {
      packageId = obj.reference?.objectId ?? obj.objectId ?? "";
    }
    if (type.includes("AdminCap")) {
      adminCapId = obj.reference?.objectId ?? obj.objectId ?? "";
    }
  }

  // Try finding package ID from the package output
  if (!packageId) {
    // In newer sui versions, the package data might be in a different location
    const packageData = publishJson.package;
    if (packageData) {
      packageId = packageData.id ?? "";
    }
  }

  if (!packageId) {
    console.error("Could not extract Package ID from publish output.");
    console.error("Full output keys:", Object.keys(publishJson));
    process.exit(1);
  }

  const digest = effects?.digest ?? publishJson.digest ?? "";

  const deployment = {
    network: "testnet",
    packageId,
    adminCapId,
    signer,
    txDigest: digest,
    deployedAt: new Date().toISOString(),
  };

  // Write deployment file
  if (!existsSync(DEPLOYMENTS_DIR)) {
    mkdirSync(DEPLOYMENTS_DIR, { recursive: true });
  }
  writeFileSync(DEPLOYMENTS_FILE, JSON.stringify(deployment, null, 2));
  console.log(`\nDeployment written to ${DEPLOYMENTS_FILE}`);
  console.log(JSON.stringify(deployment, null, 2));

  // Print explorer link
  console.log(`\nExplorer: https://suiscan.xyz/testnet/object/${packageId}`);
}

main().catch(console.error);
