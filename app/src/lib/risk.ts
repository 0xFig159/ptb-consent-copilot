import { DryRunTransactionBlockResponse } from "@mysten/sui/client";

export interface RiskReport {
  score: number;
  level: "low" | "medium" | "high";
  assetFlows: AssetFlow[];
  permissionChanges: PermissionChange[];
  worstCase: string;
  warnings: string[];
  summary: string;
  summaryHash: string;
}

interface AssetFlow {
  type: "send" | "receive" | "swap" | "unknown";
  asset: string;
  amount?: string;
  from?: string;
  to?: string;
}

interface PermissionChange {
  type: "capability" | "transfer" | "freeze" | "upgrade" | "other";
  description: string;
}

function ownerAddress(owner: unknown): string {
  if (typeof owner === "string") return owner;
  if (owner && typeof owner === "object") {
    if ("AddressOwner" in (owner as Record<string, unknown>)) return ((owner as Record<string, unknown>).AddressOwner as string);
    if ("ObjectOwner" in (owner as Record<string, unknown>)) return ((owner as Record<string, unknown>).ObjectOwner as string);
  }
  return "shared";
}

/** Analyze dry-run effects and produce a risk report */
export function analyzeRisk(
  dryRun: DryRunTransactionBlockResponse,
  ptbJson: string
): RiskReport {
  const effects = dryRun.effects;
  const warnings: string[] = [];
  const assetFlows: AssetFlow[] = [];
  const permissionChanges: PermissionChange[] = [];

  // Transaction success check
  if (effects.status.status !== "success") {
    warnings.push(
      `Transaction would fail: ${effects.status.error || "unknown error"}`
    );
  }

  // Use objectChanges from the response (top-level, not inside effects)
  const objectChanges = dryRun.objectChanges ?? [];

  for (const change of objectChanges) {
    const objType = "objectType" in change ? change.objectType : "";

    if (change.type === "created") {
      // New object created
      if (objType.includes("AdminCap") || objType.includes("Cap")) {
        permissionChanges.push({
          type: "capability",
          description: `New capability created: ${objType}`,
        });
      } else {
        assetFlows.push({
          type: "receive",
          asset: objType,
          to: "owner" in change ? ownerAddress(change.owner) : "unknown",
        });
      }
    } else if (change.type === "mutated") {
      // Object mutated
      if (objType.includes("Cap") || objType.includes("capability")) {
        permissionChanges.push({
          type: "capability",
          description: `Capability mutated: ${objType}`,
        });
      }
    } else if (change.type === "deleted") {
      assetFlows.push({
        type: "send",
        asset: objType,
        from: "sender" in change ? change.sender : "unknown",
      });
    } else if (change.type === "transferred") {
      assetFlows.push({
        type: "send",
        asset: objType,
        to: "recipient" in change ? ownerAddress(change.recipient) : "unknown",
      });
    } else if (change.type === "published") {
      permissionChanges.push({
        type: "upgrade",
        description: `New package published: ${change.packageId}`,
      });
    }
  }

  // Balance changes
  const balanceChanges = dryRun.balanceChanges ?? [];
  for (const bc of balanceChanges) {
    const amount = BigInt(bc.amount);
    if (amount < 0n) {
      assetFlows.push({
        type: "send",
        asset: bc.coinType === "0x2::sui::SUI" ? "SUI" : bc.coinType,
        amount: (-amount).toString(),
        to: "transaction fees / recipient",
      });
    } else if (amount > 0n) {
      assetFlows.push({
        type: "receive",
        asset: bc.coinType === "0x2::sui::SUI" ? "SUI" : bc.coinType,
        amount: amount.toString(),
      });
    }
  }

  // Gas cost check
  const gasUsed = effects.gasUsed;
  const gasInSui = (BigInt(gasUsed.computationCost) + BigInt(gasUsed.storageCost));
  const gasValue = Number(gasInSui) / 1e9;

  if (gasValue > 0.01) {
    warnings.push(
      `High gas estimate: ~${gasValue.toFixed(4)} SUI`
    );
  }

  // Detect patterns from PTB JSON
  try {
    const parsed = JSON.parse(ptbJson);
    const inputJson = JSON.stringify(parsed);
    if (
      inputJson.includes("0x2::transfer") ||
      inputJson.includes("transfer_to_object")
    ) {
      warnings.push("PTB transfers objects — verify recipient addresses");
    }
    if (inputJson.includes("public_transfer")) {
      warnings.push(
        "PTB uses public transfer — objects may be transferable by anyone"
      );
    }
    if (inputJson.includes("0x2::coin::split") && gasValue > 0.005) {
      warnings.push("PTB splits coins — check for unintended dust coins");
    }
  } catch {
    // ignore parse errors
  }

  // Calculate risk score
  let score = 0;
  score += assetFlows.filter((f) => f.type === "send" || f.type === "swap").length * 10;
  score += permissionChanges.length * 20;
  score += warnings.length * 8;
  score += gasValue > 0.01 ? 10 : 0;
  if (effects.status.status !== "success") score += 30;
  score = Math.min(100, score);

  const level: "low" | "medium" | "high" =
    score <= 30 ? "low" : score <= 65 ? "medium" : "high";

  // Worst-case
  let worstCase = "No significant concerns detected.";
  if (permissionChanges.length > 0) {
    worstCase = `Unauthorized capability transfer or upgrade — an attacker could gain ${permissionChanges.length} permission(s).`;
  } else if (assetFlows.some((f) => f.type === "send")) {
    worstCase = "Assets leave your wallet — verify recipient addresses match your intent.";
  }

  // Summary
  const parts: string[] = [];
  const outgoing = assetFlows.filter((f) => f.type === "send").length;
  const incoming = assetFlows.filter((f) => f.type === "receive").length;
  if (outgoing > 0 || incoming > 0) {
    parts.push(`${outgoing} outgoing, ${incoming} incoming asset(s)`);
  }
  if (permissionChanges.length > 0) {
    parts.push(`${permissionChanges.length} permission change(s)`);
  }
  if (warnings.length > 0) {
    parts.push(`${warnings.length} warning(s)`);
  }
  const summary =
    parts.length > 0
      ? `This PTB involves ${parts.join(", ")}.`
      : "No significant effects detected from dry-run.";

  return {
    score,
    level,
    assetFlows,
    permissionChanges,
    worstCase,
    warnings,
    summary,
    summaryHash: simpleHash(summary),
  };
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const chr = str.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0;
  }
  return "0x" + Math.abs(hash).toString(16).padStart(8, "0");
}

export function riskLabel(score: number): string {
  if (score <= 30) return "Low";
  if (score <= 65) return "Medium";
  return "High";
}

export function riskColor(score: number): string {
  if (score <= 30) return "var(--success)";
  if (score <= 65) return "var(--warning)";
  return "var(--danger)";
}
