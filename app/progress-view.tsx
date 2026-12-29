import { useEffect, useImperativeHandle, useRef, useState } from "react";
import type { KnowledgeLibrary, LibraryEntry } from "../core/library/index.ts";
import type { ConceptProgress, DetailedStudyProgress } from "../core/study/detail-progress.ts";
import type { ConceptClassification, ConceptReason } from "../core/study/types.ts";
import { formatStudyTime } from "./study-clock.ts";
import type { ReadingNavigation } from "./navigation.ts";

const statusNames: Record<ConceptClassification,string> = {
  new:"Nytt", learning:"Under inlärning", "needs-practice":"Behöver övas", mastered:"Befäst i frågebanken",
};
const reasonText: Record<ConceptReason,string> = {
  unseen:"Inget registrerat svar på begreppet ännu.",
  "limited-evidence":"För få oberoende observationer med tidsavstånd för att klassas som befäst.",
  "recent-error":"Ett fel har brutit den tidigare evidensserien. Nya oberoende observationer behövs.",
  "changed-content":"Innehållet har reviderats. Tidigare evidens behöver förnyas.",
  "independent-delayed-evidence":"Minst två olika frågor har besvarats rätt på olika studiedagar. Den senaste kvalificerande observationen kom minst 24 timmar efter föregående registrerade svar på begreppet.",
};
const statusOrder: ConceptClassification[] = ["needs-practice","learning","new","mastered"];
const variants = (n:number) => n===1 ? "1 obesvarad variant" : `${n} obesvarade varianter`;
function DelayedAnswers({row}: {row:ConceptProgress}) {
  const delayed = row.delayedFirstAnswers;
  return <section className="progress-detail-section">
    <h3>Första fördröjda svar</h3>
    <p>{delayed.attempted ? <><strong>{delayed.correct} av {delayed.attempted} rätt</strong> på tidigare obesvarade varianter.</> : "Inga observationer ännu."}</p>
    {delayed.latest && <p className="subtle">Senaste: {delayed.latest.correct ? "rätt" : "fel"} · {formatStudyTime(delayed.latest.answeredAtMs)}</p>}
    <p className="subtle">Första registrerade svar efter minst 24 timmar och ny studiedag, räknat vid presentation. Även fri träning kan ge sådan evidens.</p>
  </section>;
}
function CheckAvailability({row}: {row:ConceptProgress}) {
  return <section className="progress-detail-section">
    <h3>Kunskapskontroll</h3>
    {row.control.state==="unintroduced" ? <p>Träna på begreppet först.</p> :
      row.control.state==="exhausted" ? <p>Alla frågevarianter har redan besvarats. Fler obesvarade varianter behövs för en ny kontroll.</p> :
      row.control.state==="ready" ? <p>Kontroll möjlig nu. {variants(row.control.unansweredVariants)} kvar.</p> :
      <p>Tidigast {formatStudyTime(row.control.earliestAtMs!)}. Ny studiedag krävs. {variants(row.control.unansweredVariants)} finns.</p>}
    <p className="subtle">Ingen garanti om att en tidigare obesvarad fråga aldrig har visats.</p>
  </section>;
}
function ConceptDetail({entry,row,heading}: {entry:LibraryEntry;row:ConceptProgress;heading:React.RefObject<HTMLHeadingElement|null>}) {
  return <article className="panel progress-detail">
    <p className="entry-topic">{entry.topics.map(t=>t.title).join(" · ")}</p>
    <h1 ref={heading} tabIndex={-1}>{entry.title}</h1>
    <p className={`progress-status status-${row.classification}`}>{statusNames[row.classification]}</p>
    <p>{reasonText[row.reason]}</p>
    <dl className="study-stats">
      <div><dt>Besvarade frågevarianter</dt><dd>{row.answeredVariants} av {row.questionCount}</dd></div>
      <div><dt>Registrerade svar totalt</dt><dd>{row.attempts}</dd></div>
      {row.currentAttempts!==row.attempts && <div><dt>Svar på aktuella revisioner</dt><dd>{row.currentAttempts}</dd></div>}
      <div><dt>Fel på aktuella revisioner</dt><dd>{row.currentErrors}</dd></div>
      <div><dt>Oberoende korrekta observationer i nuvarande serie</dt><dd>{row.evidenceQuestions} {row.evidenceQuestions===1?"fråga":"frågor"} · {row.evidenceDays} {row.evidenceDays===1?"dag":"dagar"}</dd></div>
      <div><dt>Förfallna repetitionsfrågor</dt><dd>{row.dueQuestions}</dd></div>
      {row.nextReviewAtMs!==null && <div><dt>Nästa framtida repetition</dt><dd>{formatStudyTime(row.nextReviewAtMs)}</dd></div>}
      {row.lastAnsweredAtMs!==null && <div><dt>Senaste registrerade svar</dt><dd>{formatStudyTime(row.lastAnsweredAtMs)}</dd></div>}
    </dl>
    <DelayedAnswers row={row}/>
    <CheckAvailability row={row}/>
  </article>;
}

export function ProgressView({library, progress, error, onRetry, onHome, navigationRef}: {
  library:KnowledgeLibrary; progress:DetailedStudyProgress|null; error:string|null; onRetry:()=>void; onHome:()=>void; navigationRef:React.Ref<ReadingNavigation>;
}) {
  const [status,setStatus] = useState<ConceptClassification|"">("");
  const [topic,setTopic] = useState("");
  const [entryId,setEntryId] = useState<string|null>(null);
  function back() { if (entryId) setEntryId(null); else onHome(); }
  useImperativeHandle(navigationRef,()=>({back}),[entryId,onHome]);
  const heading = useRef<HTMLHeadingElement>(null);
  const lastResult = useRef<string|null>(null);
  const buttons = useRef(new Map<string,HTMLButtonElement>());
  useEffect(()=>{
    const button = !entryId && lastResult.current ? buttons.current.get(lastResult.current) : undefined;
    if(button) {button.focus({preventScroll:true});button.scrollIntoView({block:"center"});}
    else {window.scrollTo(0,0);heading.current?.focus({preventScroll:true});}
  },[entryId,!!progress]);
  const entries = progress ? new Map(progress.concepts.map(c=>[c.conceptId,c])) : null;
  const entry = entryId ? library.get(entryId) : undefined;
  const row = entryId ? entries?.get(entryId) : undefined;
  // Do not display stale numbers if a failed verification clears the snapshot.
  const list = progress ? library.entries.flatMap(entry=>{
    const row=entries?.get(entry.id);
    return row && (!status || row.classification===status) && (!topic || entry.topicIds.includes(topic)) ? [{row,entry}] : [];
  }).sort((a,b)=>statusOrder.indexOf(a.row.classification)-statusOrder.indexOf(b.row.classification) || b.row.dueQuestions-a.row.dueQuestions) : [];
  const summary=progress?.summary;
  return <>
    <nav className="library-nav" aria-label="Progressionsnavigering">
      <button className="library-back progress-back" onClick={back}><span aria-hidden="true">‹</span><span className="back-label">{entryId ? "Till konceptöversikten" : "Till startsidan"}</span></button>
    </nav>
    {error ? <section className="panel problem" role="alert">
      <h1 ref={heading} tabIndex={-1}>Progressionen kunde inte visas</h1><p>{error}</p>
      <button className="secondary" onClick={onRetry}>Försök igen</button>
    </section> : !progress || !summary ? <><h1 ref={heading} tabIndex={-1}>Mina studier</h1><p role="status">Kontrollerar studiehistoriken…</p></> :
    entry && row ? <ConceptDetail entry={entry} row={row} heading={heading}/> : <>
      <h1 ref={heading} tabIndex={-1}>Mina studier</h1>
      <section className="panel progress-overview" aria-label="Studieresultat">
        <div className="progress-hero">
          <div><p>Studerade begrepp</p><strong>{summary.studiedConcepts}<span> / {summary.totalConcepts}</span></strong></div>
          <div><p>Svar idag</p><strong>{progress.todayAnswers}</strong></div>
        </div>
        <dl className="study-stats progress-summary">
          <div><dt>Nya</dt><dd>{summary.bankStatus.unseen}</dd></div>
          <div><dt>Under inlärning</dt><dd>{summary.bankStatus.learning}</dd></div>
          <div><dt>Behöver övas</dt><dd>{summary.bankStatus.needsPractice}</dd></div>
          <div><dt>Befästa i frågebanken</dt><dd>{summary.bankStatus.establishedInBank}</dd></div>
          <div><dt>Förfallna frågor</dt><dd>{summary.dueQuestions}</dd></div>
          <div><dt>Första fördröjda svar</dt><dd>{summary.delayedFirstAnswers.attempted ? `${summary.delayedFirstAnswers.correct} av ${summary.delayedFirstAnswers.attempted} rätt` : "Inga ännu"}</dd></div>
          <div><dt>Begrepp möjliga att kontrollera nu</dt><dd>{summary.control.readyConcepts}</dd></div>
          <div><dt>Besvarade frågor totalt</dt><dd>{summary.totalAnswers}</dd></div>
        </dl>
        <p className="subtle">Bankstatus, repetition och kontrollresultat är separata mått. De är inte ett bevis på praktisk kompetens.</p>
      </section>
      <section className="panel library-controls progress-controls" aria-labelledby="progress-filter-heading">
        <h2 id="progress-filter-heading">Konceptöversikt</h2>
        <label htmlFor="progress-status">Kunskapsläge</label>
        <select id="progress-status" value={status} onChange={e=>setStatus(e.target.value as ConceptClassification|"")}>
          <option value="">Alla kunskapslägen</option>
          {statusOrder.map(s=><option key={s} value={s}>{statusNames[s]}</option>)}
        </select>
        <label htmlFor="progress-topic">Kunskapsområde</label>
        <select id="progress-topic" value={topic} onChange={e=>setTopic(e.target.value)}>
          <option value="">Alla områden</option>
          {library.topics.map(t=><option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </section>
      <div className="library-result-header"><p role="status">{list.length} begrepp</p></div>
      {list.length ? <ul className="concept-list" aria-label="Konceptprogression">{list.map(({entry,row})=><li key={entry.id}>
        <button className="concept-card progress-card" ref={el=>{if(el)buttons.current.set(entry.id,el);else buttons.current.delete(entry.id);}}
          onClick={()=>{lastResult.current=entry.id;setEntryId(entry.id);}}>
          <span className="concept-info"><span className="concept-name">{entry.title}</span>
            <span className={`progress-status status-${row.classification}`}>{statusNames[row.classification]}</span>
            <span className="concept-terms">{row.answeredVariants} / {row.questionCount} varianter besvarade{row.dueQuestions>0 ? ` · ${row.dueQuestions} ${row.dueQuestions===1?"förfallen":"förfallna"}` : ""}</span>
            {row.control.state==="ready" && <span className="concept-topic">Kontroll möjlig</span>}
          </span><span className="concept-arrow" aria-hidden="true">›</span>
        </button>
      </li>)}</ul> : <section className="panel empty-library"><h2>Inga begrepp i urvalet</h2><button className="secondary" onClick={()=>{setStatus("");setTopic("");}}>Visa alla begrepp</button></section>}
    </>}
  </>;
}
