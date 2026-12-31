import { StrictMode, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { openBundledPilot, openBundledStudy } from "./pilot.ts";
import { Identity, StudyApp } from "./study-app.tsx";
import { StudyError } from "../core/study/types.ts";
import { version as appVersion } from "../package.json";
import "./style.css";

type Boot =
  | { kind: "checking" }
  | { kind: "ready"; study: Awaited<ReturnType<typeof openBundledStudy>> }
  | { kind: "web"; concepts: number; questions: number; version: string }
  | { kind: "failed"; message: string };

async function boot(): Promise<Boot> {
  try {
    if (Capacitor.getPlatform() === "android") return { kind: "ready", study: await openBundledStudy() };
    const pilot = await openBundledPilot();
    return { kind: "web", concepts: pilot.concepts.size, questions: pilot.questions.size, version: pilot.contentVersion };
  } catch (error) {
    const code = error instanceof StudyError ? error.code : "";
    const message = code === "invalid-catalog" ?
      "Kunskapspaketet kunde inte verifieras. Studier kan inte startas." :
      code === "storage-scope-mismatch" ?
      "Studiehistoriken tillhör en annan innehållsversion. Den har bevarats. En migrering krävs innan du kan fortsätta." :
      "Institutet kunde inte öppna den lokala studiehistoriken. Ingen historik har nollställts.";
    return { kind: "failed", message };
  }
}

function App() {
  const [state, setState] = useState<Boot>({ kind: "checking" });
  const [attempt, setAttempt] = useState(0);
  const opening = useRef<Promise<Boot> | null>(null);
  useEffect(() => {
    let active = true;
    // StrictMode effect replay must not race two database initializations.
    opening.current ??= boot();
    void opening.current.then(result => { if (active) setState(result); });
    return () => { active = false; };
  }, [attempt]);

  return <main>
    {state.kind === "ready" ? <StudyApp runtime={state.study.runtime} library={state.study.library}/> : <>
      <Identity/>
      <h1>Välkommen till köket.</h1>
      <p className="intro">Förstå råvarorna, behärska teknikerna och fördjupa din gastronomiska bildning.</p>
      <section className="panel" aria-live="polite">
        {state.kind === "checking" && <><h2>Öppnar Institutet</h2><p>Kontrollerar det lokala kunskapspaketet och studiehistoriken…</p></>}
        {state.kind === "failed" && <>
          <h2>Institutet kunde inte öppnas</h2>
          <p role="alert">{state.message}</p>
          <button className="secondary" onClick={() => { opening.current = null; setState({ kind: "checking" }); setAttempt(n => n + 1); }}>Försök igen</button>
        </>}
        {state.kind === "web" && <>
          <h2>Androidversionen</h2>
          <p>Det lokala kunskapspaketet är tekniskt validerat.</p>
          <dl className="study-stats"><div><dt>Koncept</dt><dd>{state.concepts}</dd></div>
            <div><dt>Frågor</dt><dd>{state.questions}</dd></div>
            <div><dt>Innehållsversion</dt><dd>{state.version}</dd></div></dl>
          <p>Beständig studielagring kräver Androidversionen. Webbversionen tillkommer senare.</p>
        </>}
      </section>
    </>}
    <footer>Institut de la Patate · Testversion {import.meta.env.MODE==="revision-candidate"?"0.9.9-rc.1":appVersion}</footer>
  </main>;
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing app root");
createRoot(root).render(<StrictMode><App/></StrictMode>);
