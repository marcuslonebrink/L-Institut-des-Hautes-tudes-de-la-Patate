import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { openBundledPilot } from "./pilot.ts";
import { probeNativeSQLite } from "./sqlite-probe.ts";
import "./style.css";

type PilotState =
  | { kind: "checking" }
  | { kind: "ready"; concepts: number; questions: number; contentVersion: string }
  | { kind: "failed" };

function App() {
  const [pilot, setPilot] = useState<PilotState>({ kind: "checking" });
  const [sqlite, setSQLite] = useState<string | null>(null);
  const [sqliteFailed, setSqliteFailed] = useState(false);
  useEffect(() => {
    let active = true;
    void openBundledPilot().then((catalog) => {
      if (active) setPilot({
        kind: "ready", concepts: catalog.concepts.size,
        questions: catalog.questions.size, contentVersion: catalog.contentVersion,
      });
    }, () => {
      if (active) setPilot({ kind: "failed" });
    });
    void probeNativeSQLite().then(version => { if (active) setSQLite(version); }, () => { if (active) setSqliteFailed(true); });
    return () => { active = false; };
  }, []);
  return (
    <main>
      <header className="identity">
        <span className="seal" aria-hidden="true">P</span>
        <span className="brand">L'Institut des Hautes Études<span>de la Patate</span></span>
      </header>
      <h1>Välkommen till köket.</h1>
      <p className="intro">Förstå råvarorna, behärska teknikerna och fördjupa din gastronomiska bildning.</p>
      <section className="panel" aria-live="polite">
        <h2>Utvecklingsversion</h2>
        {pilot.kind === "checking" && <p>Kontrollerar det lokala kunskapspaketet…</p>}
        {pilot.kind === "failed" && <p role="alert">Kunskapspaketet kunde inte verifieras. Studier kan inte startas.</p>}
        {pilot.kind === "ready" && <>
          <p>Det lokala pilotpaketet är tekniskt validerat.</p>
          <dl>
            <div><dt>Koncept</dt><dd>{pilot.concepts}</dd></div>
            <div><dt>Frågor</dt><dd>{pilot.questions}</dd></div>
            <div><dt>Innehållsversion</dt><dd>{pilot.contentVersion}</dd></div>
          </dl>
          {sqlite && <p>Android SQLite {sqlite}: transaktionskontroll i minnet godkänd.</p>}
          {sqliteFailed && <p role="alert">Androids SQLite-kontroll misslyckades.</p>}
          <p>Studiepass och beständig historik kopplas in i nästa utvecklingsmoment.</p>
        </>}
      </section>
      <footer>{Capacitor.getPlatform() === "android" ? "Android" : "Webb"} · Bygggrund 3A</footer>
    </main>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing app root");
createRoot(root).render(<StrictMode><App /></StrictMode>);
