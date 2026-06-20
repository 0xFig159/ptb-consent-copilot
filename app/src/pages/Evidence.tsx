import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useDemo } from "../DemoMode";

interface ReceiptEvidence {
  digest: string;
  ptbHash: string;
  riskScore: number;
  ts: number;
}

const DEMO_PACKAGE_ID = "0x6fe314e91d68c1b12af72a972e88c0e2f661b580a9560694f55614fd78c949d6";

const DEMO_RECEIPTS: ReceiptEvidence[] = [
  { digest: "DemoDigest_a1b2c3d4e5f6g7h8", ptbHash: "0x7a8b9c0d1e2f", riskScore: 25, ts: Date.now() - 7200000 },
  { digest: "DemoDigest_i9j0k1l2m3n4o5p6", ptbHash: "0x3e4f5a6b7c8d", riskScore: 72, ts: Date.now() - 3600000 },
];

export default function Evidence() {
  const { t } = useTranslation();
  const { demo } = useDemo();
  const [packageId, setPackageId] = useState(
    demo ? DEMO_PACKAGE_ID : (localStorage.getItem("ptbcc_package_id") || "")
  );
  const [digests, setDigests] = useState<ReceiptEvidence[]>(demo ? DEMO_RECEIPTS : []);
  const [editingPkg, setEditingPkg] = useState(false);
  const [pkgInput, setPkgInput] = useState(packageId);

  useEffect(() => {
    if (demo) return;
    const stored = localStorage.getItem("ptbcc_evidence_digests");
    if (stored) {
      try {
        setDigests(JSON.parse(stored));
      } catch {
        // ignore
      }
    }
  }, [demo]);

  function savePkg() {
    setPackageId(pkgInput);
    localStorage.setItem("ptbcc_package_id", pkgInput);
    setEditingPkg(false);
  }

  return (
    <div className="page">
      <h2 className="section-title">{t("evidence.title")}</h2>

      {/* Package ID */}
      <div className="glass" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{t("evidence.packageId")}</span>
            {editingPkg ? (
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.25rem" }}>
                <input
                  className="input"
                  value={pkgInput}
                  onChange={(e) => setPkgInput(e.target.value)}
                  placeholder="0x..."
                  style={{ width: "400px", maxWidth: "100%" }}
                />
                <button className="btn btn-primary" onClick={savePkg}>
                  {t("evidence.save")}
                </button>
                <button className="btn btn-outline" onClick={() => setEditingPkg(false)}>
                  {t("evidence.cancel")}
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <code style={{ fontSize: "0.8125rem", fontFamily: "var(--mono)" }}>
                  {packageId || t("evidence.notSet")}
                </code>
                <button className="btn btn-outline" onClick={() => setEditingPkg(true)} style={{ padding: "0.25rem 0.75rem", fontSize: "0.75rem" }}>
                  {t("evidence.edit")}
                </button>
              </div>
            )}
          </div>
          {packageId && (
            <a
              href={`https://suiscan.xyz/testnet/object/${packageId}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: "0.8125rem", color: "var(--accent)" }}
            >
              {t("evidence.suiscan")}
            </a>
          )}
        </div>
      </div>

      {/* Transaction Digests */}
      <div className="glass" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem" }}>
          {t("evidence.receiptTxs")}
        </h3>
        {digests.length === 0 ? (
          <p style={{ fontSize: "0.875rem", color: "var(--text-muted)" }}>
            {t("evidence.noTxs")}
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {[...digests].reverse().map((ev, i) => (
              <div
                key={i}
                className="glass"
                style={{
                  padding: "1rem",
                  fontSize: "0.8125rem",
                  borderLeft: `4px solid ${ev.riskScore <= 30 ? "var(--success)" : ev.riskScore <= 65 ? "var(--warning)" : "var(--danger)"}`,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.375rem" }}>
                  <span className={`tag tag-${ev.riskScore <= 30 ? "low" : ev.riskScore <= 65 ? "medium" : "high"}`}>
                    {t("evidence.risk", { score: ev.riskScore })}
                  </span>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                    {new Date(ev.ts).toLocaleString()}
                  </span>
                </div>
                <div style={{ marginBottom: "0.25rem" }}>
                  <span style={{ color: "var(--text-muted)" }}>{t("evidence.digest")} </span>
                  <code style={{ fontFamily: "var(--mono)", fontSize: "0.75rem", wordBreak: "break-all" }}>
                    {ev.digest}
                  </code>
                </div>
                <div>
                  <span style={{ color: "var(--text-muted)" }}>{t("evidence.ptbHash")} </span>
                  <code style={{ fontFamily: "var(--mono)", fontSize: "0.75rem" }}>
                    {ev.ptbHash}
                  </code>
                </div>
                <div style={{ marginTop: "0.5rem" }}>
                  <a
                    href={`https://suiscan.xyz/testnet/tx/${ev.digest}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "var(--accent)", fontSize: "0.8125rem" }}
                  >
                    {t("evidence.viewOnSuiscan")}
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fresh state check */}
      <div className="glass" style={{ padding: "1.5rem" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.5rem" }}>
          {t("evidence.dataIntegrity")}
        </h3>
        <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
          {t("evidence.dataIntegrityDesc")}
        </p>
      </div>
    </div>
  );
}
