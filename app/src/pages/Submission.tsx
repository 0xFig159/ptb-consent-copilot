import { useState } from "react";
import { useTranslation } from "react-i18next";

export default function Submission() {
  const { t } = useTranslation();
  const [copied, setCopied] = useState("");

  const packageId = localStorage.getItem("ptbcc_package_id") || "";

  const projectInfo = {
    name: "PTB Consent Copilot",
    tagline: t("submission.tagline"),
    track: t("submission.track"),
    website: "https://ptb-consent-copilot.vercel.app",
    github: "https://github.com/your-org/ptb-consent-copilot",
    techstack: t("submission.techStack"),
    deployment: {
      network: t("submission.networkValue"),
      packageId: packageId || t("submission.pendingDeploy"),
    },
    features: [
      t("submission.feature1"),
      t("submission.feature2"),
      t("submission.feature3"),
      t("submission.feature4"),
      t("submission.feature5"),
      t("submission.feature6"),
    ],
    links: {
      console: "/console",
      explorer: packageId
        ? `https://suiscan.xyz/testnet/object/${packageId}`
        : "#",
    },
  };

  function copyText(text: string, label: string) {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(""), 2000);
  }

  const shortDesc = `# ${projectInfo.name}\n\n${projectInfo.tagline}\n\n**Track:** ${projectInfo.track}\n\n**Website:** ${projectInfo.website}\n**GitHub:** ${projectInfo.github}\n**Tech Stack:** ${projectInfo.techstack}\n\n## Features\n${projectInfo.features.map((f) => `- ${f}`).join("\n")}\n\n## Deployment\n- Network: ${projectInfo.deployment.network}\n- Package ID: ${projectInfo.deployment.packageId}\n`;

  return (
    <div className="page">
      <h2 className="section-title">{t("submission.title")}</h2>

      {/* Project Info Card */}
      <div className="glass" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
        <h3 style={{ fontSize: "1.125rem", fontWeight: 700, marginBottom: "0.375rem" }}>
          {projectInfo.name}
        </h3>
        <p style={{ fontSize: "0.875rem", color: "var(--text-secondary)", marginBottom: "0.75rem", lineHeight: 1.5 }}>
          {projectInfo.tagline}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1rem" }}>
          <span className="tag tag-low">{projectInfo.track}</span>
          <span className="tag tag-medium">{projectInfo.techstack}</span>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {[
            { label: t("submission.website"), url: projectInfo.website },
            { label: t("submission.github"), url: projectInfo.github },
            ...(projectInfo.links.explorer !== "#"
              ? [{ label: t("submission.explorer"), url: projectInfo.links.explorer }]
              : []),
          ].map((link, idx) => (
              <a
                key={idx}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
              style={{ fontSize: "0.8125rem", textDecoration: "none" }}
            >
              {link.label} ↗
            </a>
          ))}
        </div>
      </div>

      {/* Deployment Info */}
      <div className="glass" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem" }}>
          {t("submission.deployment")}
        </h3>
        <table style={{ width: "100%", fontSize: "0.8125rem", borderCollapse: "collapse" }}>
          <tbody>
            {[
              { label: t("submission.network"), value: projectInfo.deployment.network },
              { label: t("submission.packageId"), value: projectInfo.deployment.packageId, mono: true },
            ].map((row, idx) => (
              <tr key={idx}>
                <td style={{ padding: "0.5rem 0.75rem 0.5rem 0", color: "var(--text-secondary)", width: "120px", verticalAlign: "top" }}>
                  {row.label}
                </td>
                <td style={{ padding: "0.5rem 0", wordBreak: "break-all" }}>
                  <code style={{ fontFamily: row.mono ? "var(--mono)" : undefined, fontSize: "0.75rem" }}>
                    {row.value}
                  </code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Features */}
      <div className="glass" style={{ padding: "1.5rem", marginBottom: "1rem" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 600, marginBottom: "0.75rem" }}>
          {t("submission.features")}
        </h3>
        <ul className="checklist">
          {projectInfo.features.map((f, i) => (
            <li key={i} className="checked">
              <span className="check-icon">✓</span>
              {f}
            </li>
          ))}
        </ul>
      </div>

      {/* Copy */}
      <div className="glass" style={{ padding: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
          <h3 style={{ fontSize: "1rem", fontWeight: 600 }}>{t("submission.quickCopy")}</h3>
          <button
            className="btn btn-outline"
            onClick={() => copyText(shortDesc, "copied")}
            style={{ fontSize: "0.8125rem" }}
          >
            {copied === "copied" ? t("submission.copied") : t("submission.copyClipboard")}
          </button>
        </div>
        <pre
          style={{
            fontSize: "0.75rem",
            fontFamily: "var(--mono)",
            background: "#f8fafc",
            padding: "1rem",
            borderRadius: "var(--radius-sm)",
            overflowX: "auto",
            lineHeight: 1.6,
            whiteSpace: "pre-wrap",
          }}
        >
          {shortDesc}
        </pre>
      </div>
    </div>
  );
}
