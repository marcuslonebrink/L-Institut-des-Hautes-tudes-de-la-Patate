import { PictureCredit } from "./image-credit.tsx";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { KNOWLEDGE_CHECK_SETTINGS } from "../core/study/session.ts";
import type { openStudyRuntime } from "../core/study/runtime.ts";
import type { AnswerInput, Presentation, SessionPlan, SessionStats } from "../core/study/types.ts";
import { StudyError } from "../core/study/types.ts";
import { bundledImage } from "./pilot.ts";
import { LibraryView } from "./library-view.tsx";
import { ProgressView } from "./progress-view.tsx";
import type { DetailedStudyProgress } from "../core/study/detail-progress.ts";
import type { KnowledgeLibrary } from "../core/library/index.ts";
import { createStudyId, formatStudyTime, studyTime } from "./study-clock.ts";
import { backgroundTask, useSystemBack, type ReadingNavigation } from "./navigation.ts";

type StudyRuntime = Awaited<ReturnType<typeof openStudyRuntime>>;
type Progress = Awaited<ReturnType<StudyRuntime["progress"]>>;
type AnswerResult = Awaited<ReturnType<StudyRuntime["submit"]>>;
type Mode = "practice" | "knowledge-check";
type Session = { id: string; mode: Mode };
type Stats = Pick<SessionStats, "answered" | "correct">;
type QuestionPlan = Extract<SessionPlan, { kind: "question" }>;
type StopPlan = Extract<SessionPlan, { kind: "stop" }>;
type Issue = { message: string; action: "retry" | "new-question" | "edit" };
type Screen =
  | { kind: "home" }
  | { kind: "library" }
  | { kind: "progression" }
  | { kind: "question"; session: Session; plan: QuestionPlan }
  | { kind: "feedback"; session: Session; plan: QuestionPlan; result: AnswerResult; stats: Stats }
  | { kind: "stop"; session: Session; plan: StopPlan }
  | { kind: "session-error"; session: Session; stats: Stats; message: string }
  | { kind: "summary"; session: Session; stats: Stats; uncertain: boolean };

const emptyStats: Stats = { answered: 0, correct: 0 };
const modeName = (mode: Mode) => mode === "practice" ? "Fri träning" : "Kunskapskontroll";

function readError(error: unknown): string {
  if (error instanceof StudyError) {
    switch (error.code) {
      case "clock-rollback": case "invalid-time": case "invalid-study-day":
        return "Kontrollera telefonens datum, tid och tidszon. Historiken har inte ändrats.";
      case "storage-scope-mismatch":
        return "Studiehistoriken tillhör en annan innehållsversion. Den bevaras tills en migrering finns.";
      case "invalid-storage": case "unsupported-storage": case "invalid-history":
        return "Studiehistoriken kan inte verifieras. Den har inte nollställts.";
    }
  }
  return "Institutet kunde inte kontrollera studiehistoriken. Försök igen.";
}
function answerIssue(error: unknown): Issue {
  const code = error instanceof StudyError ? error.code : "";
  if (["stale-presentation", "presentation-conflict", "event-conflict", "invalid-presentation"].includes(code)) {
    return { action: "new-question", message: "Frågan är inte längre aktuell. Historiken har inte skrivits över. Hämta en ny fråga." };
  }
  if (["clock-rollback", "invalid-time", "invalid-study-day", "invalid-answer"].includes(code)) {
    return { action: "edit", message: code === "invalid-answer" ? "Svaret kunde inte godkännas. Välj ett alternativ igen." : readError(error) };
  }
  if (code === "storage-conflict") {
    return { action: "retry", message: "Historiken ändrades under sparningen. Kontrollera samma svar igen." };
  }
  return { action: "retry", message: "Sparstatus är inte bekräftad. Kontrollera samma svar igen innan du fortsätter." };
}

export function Identity({ compact = false }: { compact?: boolean }) {
  return <header className={`identity${compact ? " compact" : ""}`}>
    <span className="seal" aria-hidden="true">P</span>
    <span className="brand" lang="fr">L'Institut des Hautes Études<span>de la Patate</span></span>
  </header>;
}

function ControlDescription({ progress }: { progress: Progress }) {
  const control = progress.control;
  if (control.readyConcepts > 0) return <p>{control.readyConcepts} koncept kan kontrolleras nu.</p>;
  if (control.nextCheckAtMs !== null) return <p>Nästa möjliga kontroll: {formatStudyTime(control.nextCheckAtMs)}.</p>;
  if (control.unintroducedConcepts > 0) return <p>Träna först på fler koncept. En kontroll kräver en tidigare obesvarad variant och minst ett dygns mellanrum.</p>;
  return <p>Det finns inga tidigare obesvarade kontrollvarianter kvar i den studerade frågebanken. Du kan fortsätta träna fritt.</p>;
}

function Home({ progress, error, busy, onStart, refresh, onLibrary, restoreLibraryFocus, onProgression, restoreProgressFocus }: {
  progress: Progress | null; error: string | null; busy: boolean;
  onStart: (mode: Mode) => void; refresh: () => void; onLibrary: () => void; restoreLibraryFocus: boolean; onProgression: () => void; restoreProgressFocus: boolean;
}) {
  const available = !!progress && !error && !busy;
  const libraryButton = useRef<HTMLButtonElement>(null);
  const progressButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (!restoreLibraryFocus && !restoreProgressFocus) heading.current?.focus({preventScroll:true}); }, [restoreLibraryFocus,restoreProgressFocus]);
  useEffect(() => { if (restoreLibraryFocus) libraryButton.current?.focus({preventScroll:true}); },[restoreLibraryFocus]);
  useEffect(() => { if (restoreProgressFocus && progress) progressButton.current?.focus(); }, [restoreProgressFocus, !!progress]);
  return <>
    <Identity />
    <h1 ref={heading} tabIndex={-1}>Välkommen till köket.</h1>
    <p className="intro">Förstå råvarorna, behärska teknikerna och fördjupa din gastronomiska bildning.</p>
    <nav className="home-library-nav home-study-nav" aria-label="Bibliotek och progression">
      <button ref={libraryButton} className="open-library" onClick={onLibrary} disabled={busy}><span className="nav-label">Bibliotek</span><span aria-hidden="true">›</span></button>
      <button ref={progressButton} className="open-library" onClick={onProgression} disabled={!available}><span className="nav-label">Visa min progression</span><span aria-hidden="true">›</span></button>
    </nav>
    {error && <section className="panel problem" role="alert">
      <h2>Studiehistoriken kunde inte öppnas</h2>
      <p>{error}</p><button className="secondary" onClick={refresh} disabled={busy}>Försök igen</button>
    </section>}
    {!progress && !error && <p role="status">Kontrollerar studiehistoriken…</p>}
    <div className="home-practice-grid">
    <section className="panel" aria-labelledby="practice-title">
      <h2 id="practice-title">Fri träning</h2>
      {progress ? <p>{progress.dueQuestions === 0 ? "Inga förfallna frågor just nu." :
        progress.dueQuestions === 1 ? "1 fråga väntar på repetition." : `${progress.dueQuestions} frågor väntar på repetition.`} Nya frågor och extraövning följer i din egen takt.</p> :
        <p>Studera så länge du vill.</p>}
      <button className="primary" onClick={() => onStart("practice")} disabled={!available}>
        {busy ? "Öppnar…" : progress?.totalAnswers ? "Fortsätt träna" : "Börja träna"}
      </button>
    </section>
    <section className="panel" aria-labelledby="control-title">
      <h2 id="control-title">Kunskapskontroll</h2>
      {progress ? <ControlDescription progress={progress}/> : <p>Frivillig kontroll på tidigare obesvarade frågevarianter.</p>}
      <button className="secondary" onClick={() => onStart("knowledge-check")} disabled={!available}>Starta kunskapskontroll</button>
    </section>
    </div>
    {progress && <section className="panel stats-panel" aria-labelledby="stats-title">
      <h2 id="stats-title">Mina studier</h2>
      <dl className="study-stats">
        <div><dt>Besvarade frågor</dt><dd>{progress.totalAnswers}</dd></div>
        <div><dt>Studerade koncept</dt><dd>{progress.studiedConcepts} av {progress.totalConcepts}</dd></div>
        <div><dt>Behöver övas</dt><dd>{progress.bankStatus.needsPractice}</dd></div>
        <div><dt>Befäst i frågebanken</dt><dd>{progress.bankStatus.establishedInBank}</dd></div>
        <div><dt>Första fördröjda svar</dt><dd>{progress.delayedFirstAnswers.attempted ?
          `${progress.delayedFirstAnswers.correct} av ${progress.delayedFirstAnswers.attempted} rätt` : "Inga ännu"}</dd></div>
      </dl>
      <p className="subtle">Bankstatus och fördröjda svar är olika mått, inte bevis på praktisk kompetens.</p>
    </section>}
  </>;
}

function SessionHeader({ session, stats, busy, onEnd }: { session: Session; stats: Stats; busy: boolean; onEnd: () => void }) {
  return <>
    <Identity compact />
    <div className="session-bar">
      <div><span className="session-mode">{modeName(session.mode)}</span><span className="session-count">{stats.answered} {stats.answered === 1 ? "besvarad fråga" : "besvarade frågor"}</span></div>
      <button className="exit" onClick={onEnd} disabled={busy}>Avsluta passet</button>
    </div>
  </>;
}

function QuestionOptions({ presentation, selected, disabled, onSelect, feedback }: {
  presentation: Presentation; selected: string | null; disabled: boolean; onSelect: (id: string) => void;
  feedback?: AnswerResult;
}) {
  return <fieldset disabled={disabled || !!feedback}>
    <legend>Välj ett alternativ</legend>
    {presentation.options.map(option => {
      const correct = feedback?.feedback?.correctOptionId === option.optionId;
      const wrong = !!feedback && !feedback.event.correct && feedback.event.selectedOptionId === option.optionId;
      return <label key={option.optionId} className={`option${selected === option.optionId ? " selected" : ""}${correct ? " right" : ""}${wrong ? " wrong" : ""}`}>
        <input type="radio" name="answer" value={option.optionId} checked={selected === option.optionId}
          onChange={() => onSelect(option.optionId)} disabled={disabled || !!feedback}/>
        <span className="option-text">{option.text}
          {correct && <span className="option-state">Rätt alternativ</span>}
          {wrong && <span className="option-state">Ditt svar</span>}
        </span>
      </label>;
    })}
  </fieldset>;
}

function QuestionScreen({ plan, selected, busy, pending, issue, onSelect, onSubmit, onRetry, onRefresh }: {
  plan: QuestionPlan; selected: string | null; busy: boolean; pending: boolean; issue: Issue | null;
  onSelect: (id: string) => void; onSubmit: () => void; onRetry: () => void; onRefresh: () => void;
}) {
  const p = plan.presentation;
  const image = p.assetId ? bundledImage(p.assetId) : undefined;
  const [imageReady, setImageReady] = useState(!p.assetId);
  const [imageFailed, setImageFailed] = useState(!!p.assetId && !image);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { window.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }); }, []);
  const locked = busy || pending || issue?.action === "new-question";
  const submit = (event: FormEvent) => { event.preventDefault(); if (!locked && selected && imageReady && !imageFailed) onSubmit(); };
  return <section className="panel question-panel">
    <h2 ref={heading} tabIndex={-1} className="question-title">{p.prompt}</h2>
    {image && <figure className="question-image"><img src={image.url} alt={image.alt}
      onLoad={() => setImageReady(true)} onError={() => { setImageReady(false); setImageFailed(true); }}/></figure>}
    {imageFailed && <div role="alert" className="notice problem">
      <p>Illustrationen kunde inte visas. Frågan kan inte besvaras.</p>
      <button className="secondary" onClick={onRefresh} disabled={busy || pending}>Hämta frågan igen</button>
    </div>}
    <form onSubmit={submit}>
      <QuestionOptions presentation={p} selected={selected} disabled={locked || imageFailed} onSelect={onSelect}/>
      {!pending && issue?.action !== "new-question" &&
        <button type="submit" className="primary" disabled={locked || !selected || !imageReady || imageFailed}>Bekräfta svar</button>}
    </form>
    {busy && pending && <p className="subtle" role="status">Sparar svaret…</p>}
    {issue && <div className="notice problem" role="alert">
      <p>{issue.message}</p>
      {issue.action === "retry" && <button className="primary" disabled={busy} onClick={onRetry}>Kontrollera sparningen igen</button>}
      {issue.action === "new-question" && <button className="primary" disabled={busy} onClick={onRefresh}>Hämta ny fråga</button>}
    </div>}
  </section>;
}

function FeedbackScreen({ plan, result, busy, onNext }: { plan: QuestionPlan; result: AnswerResult; busy: boolean; onNext: () => void }) {
  const p = plan.presentation;
  const feedback = result.feedback;
  const image = p.assetId ? bundledImage(p.assetId) : undefined;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  return <section className="panel question-panel">
    <h2 className="question-title">{p.prompt}</h2>
    {image && <figure className="question-image"><img src={image.url} alt={image.alt}/><figcaption><span>{image.description}</span><PictureCredit credit={image.credit}/></figcaption></figure>}
    <QuestionOptions presentation={p} selected={result.event.selectedOptionId} disabled onSelect={() => {}} feedback={result}/>
    <div className={`feedback ${result.event.correct ? "correct" : "incorrect"}`} role="status">
      <h3 ref={heading} tabIndex={-1}>{result.event.correct ? "Rätt svar." : "Inte riktigt."}</h3>
      {feedback ? <>
        <p>{feedback.rationale}</p>
        {feedback.misconceptionExplanation && <p className="subtle">{feedback.misconceptionExplanation}</p>}
      </> : <p>Svaret är sparat, men förklaringen är inte tillgänglig för denna revision.</p>}
      <p className="saved">Svaret är sparat.</p>
    </div>
    <button className="primary" onClick={onNext} disabled={busy}>{busy ? "Hämtar fråga…" : "Nästa fråga"}</button>
  </section>;
}

function StopView({ plan, session, busy, retry }: { plan: StopPlan; session: Session; busy: boolean; retry: () => void }) {
  const isControl = session.mode === "knowledge-check";
  const headingRef=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{window.scrollTo(0,0);headingRef.current?.focus({preventScroll:true});},[]);
  const heading = isControl ? "Inga kontrollfrågor just nu" : "Tillfälligt uppehåll";
  return <section className="panel">
    <h2 ref={headingRef} tabIndex={-1}>{heading}</h2>
    <p>{isControl ? "Kontrollen behöver en tidigare obesvarad variant och minst 24 timmar sedan senaste registrerade svaret på konceptet." :
      "De tillgängliga frågorna behöver just nu lite tidsavstånd. Det finns ingen daglig kvot."}</p>
    {plan.nextCheckAtMs !== null ? <p>Nästa möjliga fråga: {formatStudyTime(plan.nextCheckAtMs)}.</p> :
      <p>{isControl ? "Om du redan har besvarat alla varianter behöver frågebanken utökas för att fler kontroller ska kunna göras. Fri träning är fortfarande öppen." : "Du kan återvända till träningen när du vill."}</p>}
    <button className="secondary" onClick={retry} disabled={busy}>Kontrollera igen</button>
  </section>;
}

function EndPassDialog({uncertain,onContinue,onEnd}: {uncertain:boolean;onContinue:()=>void;onEnd:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const continueButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    const node=dialog.current;
    if(node && !node.open) node.showModal();
    continueButton.current?.focus();
    return ()=>{if(node?.open)node.close();};
  },[]);
  return <dialog ref={dialog} className="end-dialog panel" aria-labelledby="end-dialog-title" aria-describedby="end-dialog-description"
    onCancel={event=>{event.preventDefault();onContinue();}}>
    <h2 id="end-dialog-title">Avsluta passet?</h2>
    <p id="end-dialog-description">{uncertain ?
      "Det senaste svarets sparstatus är osäker. Institutet läser om historiken när du återgår till startsidan." :
      "Sparade svar bevaras. Ett obekräftat val sparas inte."}</p>
    <button ref={continueButton} className="primary" onClick={onContinue}>Fortsätt passet</button>
    <button className="secondary" onClick={onEnd}>Avsluta passet</button>
  </dialog>;
}

function Summary({stats,uncertain,onHome}: {stats:Stats;uncertain:boolean;onHome:()=>void}) {
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{window.scrollTo(0,0);heading.current?.focus({preventScroll:true});},[]);
  return <>
    <Identity compact />
    <section className="panel summary">
      <h1 ref={heading} tabIndex={-1}>Passet är avslutat.</h1>
      {stats.answered > 0 ? <>
        <p className="summary-score">{stats.correct}<span> / {stats.answered}</span></p>
        <p>Korrekta av bekräftade svar i passet.</p>
      </> : <p>Inga bekräftade svar i passet.</p>}
      {uncertain && <p className="notice problem">Det senaste svarets sparstatus kunde inte bekräftas. Institutet läser om den lokala historiken när du återgår till startsidan.</p>}
      <button className="primary" onClick={onHome}>Till startsidan</button>
    </section>
  </>;
}

export function StudyApp({ runtime, library }: { runtime: StudyRuntime; library: KnowledgeLibrary }) {
  const [screen, setScreen] = useState<Screen>({ kind: "home" });
  const [restoreLibraryFocus,setRestoreLibraryFocus] = useState(false);
  const [restoreProgressFocus,setRestoreProgressFocus] = useState(false);
  const [detailed,setDetailed] = useState<DetailedStudyProgress|null>(null);
  const [detailError,setDetailError] = useState<string|null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [pending, setPending] = useState<AnswerInput | null>(null);
  const pendingRef = useRef<AnswerInput | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const readingNavigation=useRef<ReadingNavigation|null>(null);
  const [exitPrompt,setExitPrompt]=useState(false);

  useEffect(() => {
    if (screen.kind !== "home") return;
    let active = true;
    const load = () => {
      const { nowMs, logicalStudyDay } = studyTime();
      void runtime.progress(nowMs, logicalStudyDay).then(
        state => { if (active) { setProgress(state); setProgressError(null); } },
        error => { if (active) { setProgress(null); setProgressError(readError(error)); } }
      );
    };
    const timer = window.setInterval(load, 60_000);
    const visibility = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", visibility);
    setProgress(null); setProgressError(null);
    window.scrollTo(0, 0);
    load();
    return () => { active = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", visibility); };
  }, [screen.kind, runtime, refresh]);

  useEffect(() => {
    if (screen.kind !== "progression") return;
    let active = true;
    const load = () => {
      const {nowMs,logicalStudyDay}=studyTime();
      void runtime.detailedProgress(nowMs,logicalStudyDay).then(
        value=>{if(active){setDetailed(value);setDetailError(null);}},
        error=>{if(active){setDetailed(null);setDetailError(readError(error));}}
      );
    };
    const timer=window.setInterval(load,60_000);
    const visibility=()=>{if(!document.hidden)load();};
    document.addEventListener("visibilitychange",visibility);
    load();
    return ()=>{active=false;window.clearInterval(timer);document.removeEventListener("visibilitychange",visibility);};
  },[screen.kind,runtime,refresh]);

  function clearPending() {
    pendingRef.current = null; setPending(null);
  }
  function acquire() {
    if (busyRef.current) return false;
    busyRef.current = true; setBusy(true); return true;
  }
  function release() { busyRef.current = false; setBusy(false); }

  async function getPlan(session: Session, stats: Stats) {
    if (!acquire()) return;
    // Never replan while an answer has uncertain status.
    if (pendingRef.current) { release(); return; }
    setIssue(null); setSelected(null);
    try {
      const args = { sessionId: session.id, ...studyTime(),
        ...(session.mode === "knowledge-check" ? { settings: KNOWLEDGE_CHECK_SETTINGS } : {}) };
      const plan = await runtime.plan(args);
      setScreen(plan.kind === "question" ? { kind: "question", session, plan } : { kind: "stop", session, plan });
    } catch (error) {
      setScreen({ kind: "session-error", session, stats, message: readError(error) });
    } finally { release(); }
  }

  async function submitAnswer() {
    if (screen.kind !== "question" || !acquire()) return;
    const { session, plan } = screen;
    const existing = pendingRef.current;
    if (!existing && (!selected || issue?.action === "new-question")) { release(); return; }
    let input = existing;
    try {
      if (!input) {
        const { nowMs, logicalStudyDay } = studyTime();
        input = { eventId: createStudyId(), presentation: plan.presentation,
          selectedOptionId: selected!, answeredAtMs: nowMs, logicalStudyDay };
        pendingRef.current = input; setPending(input);
      }
      setIssue(null);
      const result = await runtime.submit(input);
      // A retry can return already-recorded. The plan's counters predate that
      // answer, so add exactly one confirmed answer in either case.
      setScreen({ kind: "feedback", session, plan, result,
        stats: { answered: plan.stats.answered + 1, correct: plan.stats.correct + (result.event.correct ? 1 : 0) } });
      clearPending();
    } catch (error) {
      const next = answerIssue(error);
      if (next.action !== "retry") clearPending();
      setIssue(next);
    } finally { release(); }
  }

  function endSession(session: Session, stats: Stats) {
    if (busyRef.current) return;
    const uncertain = pendingRef.current !== null;
    setExitPrompt(false); clearPending(); setIssue(null); setSelected(null);
    setScreen({ kind: "summary", session, stats, uncertain });
    window.scrollTo(0, 0);
  }

  function returnHome() {
    setProgress(null); setProgressError(null); setScreen({kind:"home"});
  }
  useSystemBack(()=>{
    if (busyRef.current) return; // Do not interrupt a durable acknowledgement.
    switch(screen.kind) {
      case "home": backgroundTask(); return;
      case "library": case "progression": readingNavigation.current?.back(); return;
      case "summary": returnHome(); return;
      default: setExitPrompt(open=>!open);
    }
  });

  if (screen.kind === "home") return <Home progress={progress} error={progressError} busy={busy}
    onStart={mode => { setRestoreLibraryFocus(false); setRestoreProgressFocus(false); void getPlan({ id: createStudyId(), mode }, emptyStats); }}
    refresh={() => setRefresh(n => n + 1)}
    restoreLibraryFocus={restoreLibraryFocus}
    restoreProgressFocus={restoreProgressFocus}
    onProgression={()=>{if(!busyRef.current && !pendingRef.current){setRestoreLibraryFocus(false);setRestoreProgressFocus(false);setDetailed(null);setDetailError(null);setScreen({kind:"progression"});}}}
    onLibrary={() => { if (!busyRef.current && !pendingRef.current) { setRestoreLibraryFocus(false); setRestoreProgressFocus(false); setScreen({kind:"library"}); } }}/>;
  if (screen.kind === "library") return <>
    <Identity compact/>
    <LibraryView navigationRef={readingNavigation} library={library} onHome={() => { setProgress(null); setProgressError(null); setRestoreLibraryFocus(true); setScreen({kind:"home"}); }}/>
  </>;
  if (screen.kind === "progression") return <>
    <Identity compact/>
    <ProgressView navigationRef={readingNavigation} library={library} progress={detailed} error={detailError} onRetry={()=>setRefresh(n=>n+1)}
      onHome={()=>{setProgress(null);setProgressError(null);setRestoreProgressFocus(true);setScreen({kind:"home"});}}/>
  </>;
  if (screen.kind === "summary") return <Summary stats={screen.stats} uncertain={screen.uncertain} onHome={returnHome}/>;
  const stats = screen.kind === "feedback" || screen.kind === "session-error" ? screen.stats : screen.plan.stats;
  return <>
    <SessionHeader session={screen.session} stats={stats} busy={busy} onEnd={() => endSession(screen.session, stats)}/>
    {screen.kind === "question" && <QuestionScreen key={`${screen.plan.presentation.presentationId}-${screen.plan.presentation.presentedAtMs}`}
      plan={screen.plan} selected={selected} busy={busy} pending={pending !== null} issue={issue}
      onSelect={id => { if (!busyRef.current && !pendingRef.current) { setSelected(id); if (issue?.action === "edit") setIssue(null); } }}
      onSubmit={() => { void submitAnswer(); }} onRetry={() => { void submitAnswer(); }}
      onRefresh={() => { void getPlan(screen.session, stats); }}/>}
    {screen.kind === "feedback" && <FeedbackScreen plan={screen.plan} result={screen.result} busy={busy}
      onNext={() => { void getPlan(screen.session, stats); }}/>}
    {screen.kind === "stop" && <StopView plan={screen.plan} session={screen.session} busy={busy}
      retry={() => { void getPlan(screen.session, stats); }}/>}
    {exitPrompt && <EndPassDialog uncertain={pending!==null} onContinue={()=>setExitPrompt(false)} onEnd={()=>endSession(screen.session,stats)}/>}
    {screen.kind === "session-error" && <section className="panel problem" role="alert">
      <h2>Frågan kunde inte hämtas</h2><p>{screen.message}</p>
      <button className="secondary" disabled={busy} onClick={() => { void getPlan(screen.session, stats); }}>Försök igen</button>
    </section>}
  </>;
}
