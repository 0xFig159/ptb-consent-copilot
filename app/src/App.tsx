import { Routes, Route, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDemo } from "./DemoMode";
import Landing from "./pages/Landing";
import Console from "./pages/Console";
import Evidence from "./pages/Evidence";
import Submission from "./pages/Submission";
import LangSwitch from "./components/LangSwitch";

export default function App() {
  const { t } = useTranslation();
  const { demo } = useDemo();
  return (
    <>
      <nav className="navbar">
        <NavLink to="/" className="navbar-brand">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          {t("app.brand")}
        </NavLink>
        <div className="navbar-links">
          <NavLink to="/" end>{t("app.navLanding")}</NavLink>
          <NavLink to="/console">{t("app.navConsole")}</NavLink>
          <NavLink to="/evidence">{t("app.navEvidence")}</NavLink>
          <NavLink to="/submission">{t("app.navSubmission")}</NavLink>
        </div>
        {demo ? <span className="demo-badge">🧪 Demo</span> : <LangSwitch />}
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/console" element={<Console />} />
          <Route path="/evidence" element={<Evidence />} />
          <Route path="/submission" element={<Submission />} />
        </Routes>
      </main>
    </>
  );
}
