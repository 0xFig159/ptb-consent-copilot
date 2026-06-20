import { useTranslation } from "react-i18next";

export default function LangSwitch() {
  const { t, i18n } = useTranslation();

  function toggle() {
    const next = i18n.language.startsWith("zh") ? "en" : "zh";
    i18n.changeLanguage(next);
  }

  return (
    <button
      className="btn btn-outline lang-switch"
      onClick={toggle}
      title={i18n.language.startsWith("zh") ? "Switch to English" : "切换到中文"}
      style={{ padding: "0.25rem 0.75rem", fontSize: "0.8125rem" }}
    >
      {i18n.language.startsWith("zh") ? t("lang.en") : t("lang.zh")}
    </button>
  );
}
