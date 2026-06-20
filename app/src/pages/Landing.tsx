import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDemo } from "../DemoMode";
import { getClient, getReferenceGasPrice } from "../lib/sui";

type TestnetStatus = "checking" | "online" | "offline";

export default function Landing() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { demo } = useDemo();
  const [status, setStatus] = useState<TestnetStatus>("checking");
  const [gasPrice, setGasPrice] = useState<string>("");
  const [statusDetail, setStatusDetail] = useState("");

  useEffect(() => {
    if (!demo) checkTestnet();
    else setStatus("online");
  }, [demo]);

  async function checkTestnet() {
    setStatus("checking");
    setStatusDetail(t("landing.connecting"));
    try {
      const client = getClient();
      const gp = await getReferenceGasPrice();
      setGasPrice((Number(gp) / 1e9).toFixed(2));
      setStatus("online");
      setStatusDetail(t("landing.gasPrice", { price: (Number(gp) / 1e9).toFixed(2) }));
    } catch (err) {
      setStatus("offline");
      setStatusDetail(
        err instanceof Error ? err.message : t("landing.connectionFailed")
      );
    }
  }

  return (
    <div className="page">
      {/* Hero */}
      <div className="glass" style={{ padding: "3rem 2rem", textAlign: "center", marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "0.75rem" }}>
          {t("landing.heroTitle")}
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "1.125rem", maxWidth: "560px", margin: "0 auto 1.5rem", lineHeight: 1.6 }}>
          {t("landing.heroDesc")}
        </p>

        {/* Testnet status */}
        <div
          className="glass"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "0.5rem 1rem",
            marginBottom: "1.5rem",
            fontSize: "0.8125rem",
          }}
        >
          <span className={`status-dot ${status}`} />
          <span>
            {t("landing.testnetLabel")}{" "}
            {status === "checking"
              ? t("landing.testnetChecking")
              : status === "online"
                ? t("landing.testnetOnline")
                : t("landing.testnetOffline")}
          </span>
          {statusDetail && (
            <span style={{ color: "var(--text-muted)" }}>{statusDetail}</span>
          )}
          {status === "offline" && (
            <button className="btn btn-outline" onClick={checkTestnet} style={{ padding: "0.25rem 0.75rem" }}>
              {t("landing.retry")}
            </button>
          )}
        </div>

        {status === "online" && (
          <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
            {demo && <span className="demo-badge" style={{ alignSelf: "center" }}>🧪 Demo Mode</span>}
            <button className="btn btn-primary" onClick={() => navigate("/console")}>
              {t("landing.openConsole")}
            </button>
            <button className="btn btn-outline" onClick={() => navigate("/evidence")}>
              {t("landing.viewEvidence")}
            </button>
          </div>
        )}
      </div>

      {/* How it works */}
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        {[
          { step: "1", titleKey: "landing.step1Title", descKey: "landing.step1Desc" },
          { step: "2", titleKey: "landing.step2Title", descKey: "landing.step2Desc" },
          { step: "3", titleKey: "landing.step3Title", descKey: "landing.step3Desc" },
          { step: "4", titleKey: "landing.step4Title", descKey: "landing.step4Desc" },
        ].map((card) => (
          <div key={card.step} className="glass" style={{ padding: "1.5rem" }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: "var(--accent)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "0.875rem",
                marginBottom: "0.75rem",
              }}
            >
              {card.step}
            </div>
            <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.375rem" }}>
              {t(card.titleKey)}
            </h3>
            <p style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              {t(card.descKey)}
            </p>
          </div>
        ))}
      </div>

      {/* Track badge */}
      <div style={{ textAlign: "center", marginTop: "2rem" }}>
        <span className="tag tag-low">{t("landing.trackBadge")}</span>
      </div>
    </div>
  );
}
