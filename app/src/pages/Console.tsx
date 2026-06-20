import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDemo } from "../DemoMode";
import { Transaction } from "@mysten/sui/transactions";
import type { DryRunTransactionBlockResponse } from "@mysten/sui/client";
import { dryRunPTB, buildMintReceiptTx, getClient } from "../lib/sui";
import { analyzeRisk, RiskReport } from "../lib/risk";

type Step = "input" | "analyzing" | "review" | "signing" | "done";
type WalletMethod = "sui-dapp-kit" | "window" | "none";

const DEMO_PTBS = {
  swap: `{
  "version": 1,
  "sender": "0x0000000000000000000000000000000000000000",
  "inputs": [],
  "commands": [
    {
      "kind": "MoveCall",
      "target": "0x2::coin::split",
      "arguments": [
        { "kind": "GasCoin" },
        { "kind": "Input", "index": 0 }
      ]
    }
  ]
}`,
  payment: `{
  "version": 1,
  "sender": "0x0000000000000000000000000000000000000000",
  "inputs": [],
  "commands": [
    {
      "kind": "MoveCall",
      "target": "0x2::coin::transfer",
      "arguments": [
        { "kind": "GasCoin" },
        { "kind": "Input", "index": 0 }
      ]
    }
  ]
}`,
};

const DEMO_PACKAGE_ID = "0x6fe314e91d68c1b12af72a972e88c0e2f661b580a9560694f55614fd78c949d6";

const DEMO_RISK_REPORT: RiskReport = {
  score: 25,
  level: "low",
  summary: "This PTB involves 1 outgoing, 1 incoming asset(s). No significant concerns detected.",
  summaryHash: "0xa1b2c3d4",
  assetFlows: [
    { type: "send", asset: "SUI", amount: "50000000", to: "0x2b…f7e3" },
    { type: "receive", asset: "SUI", amount: "49990000" },
  ],
  permissionChanges: [],
  worstCase: "Assets leave your wallet — verify recipient addresses match your intent.",
  warnings: ["PTB transfers objects — verify recipient addresses"],
};

const DEMO_DRY_RUN = {
  effects: { status: { status: "success" }, gasUsed: { computationCost: "1000000", storageCost: "200000", storageRebate: "0", nonRefundableStorageFee: "0" }, modifiedAtVersions: [], sharedObjects: [], dependencies: [] },
  objectChanges: [
    { type: "mutated", objectType: "0x2::coin::Coin<0x2::sui::SUI>", objectId: "0x1a", version: "2", digest: "111", owner: { AddressOwner: "0xaa" }, previousVersion: "1", sender: "0xaa" },
    { type: "transferred", objectType: "0x2::coin::Coin<0x2::sui::SUI>", objectId: "0x1b", version: "2", digest: "222", recipient: { AddressOwner: "0x2b" }, sender: "0xaa" },
  ],
  input: { kind: "TransactionBlock", sender: "0xaa", gasData: { payment: [], owner: "0xaa", price: "1000", budget: "2000000" }, transaction: { inputs: [] } },
  rawTransaction: "",
  errors: [],
  balanceChanges: [
    { owner: { AddressOwner: "0xaa" }, coinType: "0x2::sui::SUI", amount: "-50000000" },
    { owner: { AddressOwner: "0x2b" }, coinType: "0x2::sui::SUI", amount: "49990000" },
  ],
} as unknown as DryRunTransactionBlockResponse;

export default function Console() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { demo } = useDemo();
  const [step, setStep] = useState<Step>("input");
  const [ptbJson, setPtbJson] = useState("");
  const [ptbError, setPtbError] = useState("");
  const [dryRunResult, setDryRunResult] =
    useState<DryRunTransactionBlockResponse | null>(null);
  const [riskReport, setRiskReport] = useState<RiskReport | null>(null);
  const [checked, setChecked] = useState({
    understood: false,
    verifiedRecipient: false,
    acceptRisk: false,
  });
  const [walletMethod, setWalletMethod] = useState<WalletMethod>("window");
  const [txDigest, setTxDigest] = useState("");
  const [txError, setTxError] = useState("");
  const [packageId, setPackageId] = useState(
    localStorage.getItem("ptbcc_package_id") || ""
  );

  // Demo mode: pre-populate PTB + risk analysis
  useEffect(() => {
    if (demo) {
      setPtbJson(DEMO_PTBS.payment);
      setDryRunResult(DEMO_DRY_RUN);
      setRiskReport(DEMO_RISK_REPORT);
      setPackageId(DEMO_PACKAGE_ID);
      setStep("review");
    }
  }, [demo]);

  function loadDemo(type: "swap" | "payment") {
    setPtbJson(DEMO_PTBS[type]);
    setPtbError("");
    setDryRunResult(null);
    setRiskReport(null);
    setStep("input");
  }

  async function handleDryRun() {
    setPtbError("");
    if (!ptbJson.trim()) {
      setPtbError(t("console.pleaseEnterJson"));
      return;
    }
    let tx: Transaction;
    try {
      tx = Transaction.from(JSON.parse(ptbJson));
    } catch (err) {
      setPtbError(t("console.invalidJson", { error: err instanceof Error ? err.message : t("console.parseError") }));
      return;
    }

    setStep("analyzing");
    try {
      const client = getClient();
      const txBytes = await tx.build({ client });
      const result = await dryRunPTB(txBytes);
      setDryRunResult(result);
      const report = analyzeRisk(result, ptbJson);
      setRiskReport(report);
      setStep("review");
    } catch (err) {
      setPtbError(
        t("console.dryRunFailed", { error: err instanceof Error ? err.message : t("console.unknownError") })
      );
      setStep("input");
    }
  }

  async function handleMint() {
    if (!riskReport || !packageId) return;

    setStep("signing");
    setTxError("");

    const ptbHash = "0x" + simpleHash(ptbJson);
    const { summaryHash } = riskReport;

    let digest = "";
    try {
      if (demo) {
        // Simulate a successful mint in demo mode
        await new Promise((r) => setTimeout(r, 800));
        digest = "DemoDigest_" + ptbHash.slice(0, 16);
      } else if (walletMethod === "window" && typeof window !== "undefined") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const suiWallet = (window as any).suiWallet;
        if (suiWallet?.signAndExecuteTransactionBlock) {
          const tx = buildMintReceiptTx(
            packageId,
            ptbHash,
            riskReport.score,
            summaryHash
          );
          const result = await suiWallet.signAndExecuteTransactionBlock({
            transactionBlock: tx,
          });
          digest = result.digest || "";
        } else {
          throw new Error(t("console.noWallet"));
        }
      } else {
        throw new Error(t("console.walletNotConnected"));
      }
    } catch (err) {
      setTxError(
        err instanceof Error ? err.message : t("console.txFailed")
      );
      setStep("review");
      return;
    }

    setTxDigest(digest);
    // Store evidence
    const evidence = {
      packageId,
      digests: JSON.parse(
        localStorage.getItem("ptbcc_evidence_digests") || "[]"
      ),
    };
    evidence.digests.push({ digest, ptbHash, riskScore: riskReport.score, ts: Date.now() });
    localStorage.setItem(
      "ptbcc_evidence_digests",
      JSON.stringify(evidence.digests)
    );

    setStep("done");
  }

  // Track which checklist items are checked
  const allChecked = checked.understood && checked.verifiedRecipient && checked.acceptRisk;

  // Build a key from the demo button to show the PTB when loading a demo
  const isLoading = step === "analyzing" || step === "signing";

  return (
    <div className="page">
      <h2 className="section-title">{t("console.title")}</h2>

      {/* Demo quick-load */}
      {step === "input" && (
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", alignSelf: "center" }}>
            {t("console.loadDemo")}
          </span>
          <button className="btn btn-outline" onClick={() => loadDemo("swap")}>
            {t("console.swap")}
          </button>
          <button className="btn btn-outline" onClick={() => loadDemo("payment")}>
            {t("console.payment")}
          </button>
        </div>
      )}

      {/* Step 1: PTB Input */}
      <div className="glass" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
        <label style={{ display: "block", fontWeight: 600, fontSize: "0.875rem", marginBottom: "0.5rem" }}>
          {t("console.pasteLabel")}
        </label>
        <textarea
          className="textarea"
          rows={8}
          placeholder={t("console.pastePlaceholder")}
          value={ptbJson}
          onChange={(e) => {
            setPtbJson(e.target.value);
            setPtbError("");
          }}
          disabled={isLoading}
          style={{ fontFamily: "var(--mono)", fontSize: "0.75rem" }}
        />
        {ptbError && (
          <p style={{ color: "var(--danger)", fontSize: "0.8125rem", marginTop: "0.5rem" }}>
            {ptbError}
          </p>
        )}
        <div style={{ marginTop: "0.75rem" }}>
          <button
            className="btn btn-primary"
            onClick={handleDryRun}
            disabled={isLoading || !ptbJson.trim()}
          >
            {step === "analyzing" ? t("console.analyzing") : t("console.dryRunAnalyze")}
          </button>
        </div>
      </div>

      {/* Step 3: Risk Review */}
      {riskReport && (step === "review" || step === "signing") && (
        <>
          {/* Risk Score */}
          <div className="glass" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "1rem" }}>
              {t("console.riskAssessment")}
            </h3>

            <div style={{ marginBottom: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.375rem" }}>
                <span style={{ fontSize: "0.8125rem", fontWeight: 500 }}>
                  {t("console.riskScore")}
                </span>
                <span className={`tag tag-${riskReport.level}`}>
                  {t("console.scoreLabel", {
                    score: riskReport.score,
                    level: riskReport.level === "low" ? t("console.riskLow") : riskReport.level === "medium" ? t("console.riskMedium") : t("console.riskHigh")
                  })}
                </span>
              </div>
              <div className="risk-bar">
                <div
                  className={`risk-bar-fill risk-${riskReport.level}`}
                  style={{ width: `${riskReport.score}%` }}
                />
              </div>
            </div>

            <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginBottom: "1rem", lineHeight: 1.5 }}>
              {riskReport.summary}
            </p>

            {/* Asset Flows */}
            {riskReport.assetFlows.length > 0 && (
              <div style={{ marginBottom: "1rem" }}>
                <h4 style={{ fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.5rem", color: "var(--text-secondary)" }}>
                  {t("console.assetFlows")}
                </h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem" }}>
                  {riskReport.assetFlows.map((f, i) => (
                    <div key={i} style={{ fontSize: "0.8125rem", padding: "0.375rem 0.5rem", background: "rgba(0,0,0,0.02)", borderRadius: "4px" }}>
                      <span className={`tag tag-${f.type === "send" ? "high" : f.type === "receive" ? "low" : "medium"}`} style={{ marginRight: "0.5rem" }}>
                        {f.type}
                      </span>
                      {f.amount && <strong>{f.amount} </strong>}
                      {f.asset}
                      {f.to && <span style={{ color: "var(--text-muted)" }}> → {f.to.slice(0, 18)}...</span>}
                      {f.from && <span style={{ color: "var(--text-muted)" }}> from {f.from.slice(0, 18)}...</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Permission Changes */}
            {riskReport.permissionChanges.length > 0 && (
              <div style={{ marginBottom: "1rem" }}>
                <h4 style={{ fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.5rem", color: "var(--text-secondary)" }}>
                  {t("console.permissionChanges")}
                </h4>
                {riskReport.permissionChanges.map((p, i) => (
                  <div key={i} style={{ fontSize: "0.8125rem", padding: "0.375rem 0.5rem", background: "rgba(220,38,38,0.04)", borderRadius: "4px", marginBottom: "0.25rem" }}>
                    <span className="tag tag-high" style={{ marginRight: "0.5rem" }}>{p.type}</span>
                    {p.description}
                  </div>
                ))}
              </div>
            )}

            {/* Warnings */}
            {riskReport.warnings.length > 0 && (
              <div style={{ marginBottom: "1rem" }}>
                <h4 style={{ fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.5rem", color: "var(--text-secondary)" }}>
                  {t("console.warnings")}
                </h4>
                {riskReport.warnings.map((w, i) => (
                  <div key={i} style={{ fontSize: "0.8125rem", padding: "0.375rem 0.5rem", background: "var(--warning-bg)", borderRadius: "4px", marginBottom: "0.25rem" }}>
                    ⚠ {w}
                  </div>
                ))}
              </div>
            )}

            {/* Worst Case */}
            <div style={{ marginBottom: "1rem" }}>
              <h4 style={{ fontSize: "0.8125rem", fontWeight: 600, marginBottom: "0.375rem", color: "var(--text-secondary)" }}>
                {t("console.worstCaseScenario")}
              </h4>
              <p style={{ fontSize: "0.875rem", color: "var(--text)", padding: "0.5rem 0.75rem", background: "rgba(0,0,0,0.02)", borderRadius: "4px" }}>
                {riskReport.worstCase}
              </p>
            </div>
          </div>

          {/* Pre-sign Checklist */}
          <div className="glass" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem" }}>
              {t("console.preSignChecklist")}
            </h3>

            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", cursor: "pointer", padding: "0.375rem 0" }}>
                <input
                  type="checkbox"
                  checked={checked.understood}
                  onChange={(e) => setChecked((c) => ({ ...c, understood: e.target.checked }))}
                  style={{ marginTop: "0.1875rem" }}
                />
                <div>
                  <strong style={{ fontSize: "0.875rem" }}>{t("console.checkReviewed")}</strong>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    {t("console.checkReviewedDesc")}
                  </p>
                </div>
              </label>

              <label style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", cursor: "pointer", padding: "0.375rem 0" }}>
                <input
                  type="checkbox"
                  checked={checked.verifiedRecipient}
                  onChange={(e) => setChecked((c) => ({ ...c, verifiedRecipient: e.target.checked }))}
                  style={{ marginTop: "0.1875rem" }}
                />
                <div>
                  <strong style={{ fontSize: "0.875rem" }}>{t("console.checkVerified")}</strong>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    {t("console.checkVerifiedDesc")}
                  </p>
                </div>
              </label>

              <label style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", cursor: "pointer", padding: "0.375rem 0" }}>
                <input
                  type="checkbox"
                  checked={checked.acceptRisk}
                  onChange={(e) => setChecked((c) => ({ ...c, acceptRisk: e.target.checked }))}
                  style={{ marginTop: "0.1875rem" }}
                />
                <div>
                  <strong style={{ fontSize: "0.875rem" }}>{t("console.checkAcceptRisk")}</strong>
                  <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    {t("console.checkAcceptRiskDesc")}
                  </p>
                </div>
              </label>
            </div>

            {/* Package ID + Wallet */}
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block", fontSize: "0.8125rem", fontWeight: 500, marginBottom: "0.375rem" }}>
                {t("console.packageIdLabel")}
              </label>
              <input
                className="input"
                value={packageId}
                onChange={(e) => {
                  setPackageId(e.target.value);
                  localStorage.setItem("ptbcc_package_id", e.target.value);
                }}
                placeholder={t("console.packageIdPlaceholder")}
              />
            </div>

            {txError && (
              <p style={{ color: "var(--danger)", fontSize: "0.8125rem", marginBottom: "0.75rem" }}>
                {txError}
              </p>
            )}

            <button
              className="btn btn-primary"
              onClick={handleMint}
              disabled={!allChecked || !packageId || step === "signing"}
            >
              {step === "signing" ? t("console.signingMinting") : t("console.signMint")}
            </button>
          </div>
        </>
      )}

      {/* Step 4: Done */}
      {step === "done" && txDigest && (
        <div className="glass" style={{ padding: "1.5rem", textAlign: "center" }}>
          <div style={{ fontSize: "3rem", marginBottom: "0.75rem" }}>✅</div>
          <h3 style={{ fontSize: "1.125rem", fontWeight: 600, marginBottom: "0.5rem" }}>
            {t("console.receiptMinted")}
          </h3>
          <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginBottom: "1rem" }}>
            {t("console.txDigest")}
          </p>
          <code
            style={{
              display: "block",
              padding: "0.5rem 0.75rem",
              background: "#f1f5f9",
              borderRadius: "var(--radius-sm)",
              fontSize: "0.75rem",
              fontFamily: "var(--mono)",
              wordBreak: "break-all",
              marginBottom: "1.5rem",
            }}
          >
            {txDigest}
          </code>
          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
            <button
              className="btn btn-primary"
              onClick={() => {
                window.open(
                  `https://suiscan.xyz/testnet/tx/${txDigest}`,
                  "_blank"
                );
              }}
            >
              {t("console.viewOnSuiscan")}
            </button>
            <button className="btn btn-outline" onClick={() => navigate("/evidence")}>
              {t("console.evidencePage")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function simpleHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const chr = str.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0;
  }
  return Math.abs(hash).toString(16).padStart(8, "0");
}
