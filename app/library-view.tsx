import { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { KnowledgeLibrary, LibraryEntry, LibraryImage, LibraryTerm } from "../core/library/index.ts";
import { bundledAssetUrl } from "./pilot.ts";
import { PictureCredit } from "./image-credit.tsx";
import type { ReadingNavigation } from "./navigation.ts";

const languageNames: Record<string,string> = {fr:"Franska",en:"Engelska",ja:"Japanska","ja-Latn":"Japanska (latinsk skrift)"};
function Term({term}: {term:LibraryTerm}) {
  return <span lang={term.language}>{term.text}</span>;
}
function BookImage({image}: {image:LibraryImage}) {
  const [failed,setFailed] = useState(false);
  const url = bundledAssetUrl(image.path);
  return <figure className="library-image">
    {!url || failed ? <p className="notice problem">Illustrationen kunde inte visas.</p> :
      <img src={url} alt={image.alt} onError={() => setFailed(true)} />}
    <figcaption>{image.caption}<PictureCredit credit={image.credit}/></figcaption>
  </figure>;
}
function EntryCard({entry,onOpen,buttonRefs}: {
  entry:LibraryEntry; onOpen:(id:string)=>void; buttonRefs:React.RefObject<Map<string,HTMLButtonElement>>
}) {
  const displayTerms = entry.terms.filter(t => t.text.toLocaleLowerCase("sv-SE") !== entry.title.toLocaleLowerCase("sv-SE"));
  return <li>
    <button className="concept-card" ref={el => {if(el)buttonRefs.current.set(entry.id,el);else buttonRefs.current.delete(entry.id);}}
      onClick={() => onOpen(entry.id)}>
      <span className="concept-info">
        <span className="concept-name">{entry.title}</span>
        {displayTerms.length > 0 && <span className="concept-terms">{displayTerms.map((term,i) =>
          <span key={term.language+"-"+i}>{i > 0 && " · "}<Term term={term}/></span>)}</span>}
        <span className="concept-topic">{entry.topics.map(t=>t.title).join(" · ")}</span>
      </span>
      <span className="concept-arrow" aria-hidden="true">›</span>
    </button>
  </li>;
}

export function LibraryView({library, onHome, navigationRef}: {library:KnowledgeLibrary;onHome:()=>void;navigationRef:React.Ref<ReadingNavigation>}) {
  const [query,setQuery] = useState("");
  const [topic,setTopic] = useState("");
  const [entryId,setEntryId] = useState<string|null>(null);
  const entry = entryId ? library.get(entryId) : undefined;
  const results = useMemo(() => library.search(query,topic || null), [library,query,topic]);
  const heading = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const buttons = useRef(new Map<string,HTMLButtonElement>());
  const lastResult = useRef<string|null>(null);
  useEffect(() => {
    if (entryId) {
      window.scrollTo(0,0);
      heading.current?.focus({preventScroll:true});
    } else {
      const button = lastResult.current ? buttons.current.get(lastResult.current) : undefined;
      if (button) { button.focus({preventScroll:true}); button.scrollIntoView({block:"center"}); }
      else { window.scrollTo(0,0); heading.current?.focus({preventScroll:true}); }
    }
  },[entryId]);

  function open(id:string, fromList = false) {
    if (fromList) lastResult.current = id;
    setEntryId(id);
  }
  function back() { if (entryId) setEntryId(null); else onHome(); }
  useImperativeHandle(navigationRef, () => ({back}), [entryId,onHome]);
  function clearSearch() {
    setQuery(""); search.current?.focus();
  }

  return <>
    <nav className="library-nav" aria-label="Biblioteksnavigering">
      <button className="library-back" onClick={back}>
        <span aria-hidden="true">‹</span><span className="back-label">{entry ? "Till träfflistan" : "Till startsidan"}</span>
      </button>
    </nav>
    {entry ? <>
      <article className="panel library-article" aria-labelledby="entry-heading">
        <p className="entry-topic">{entry.topics.map(t=>t.title).join(" · ")}</p>
        <h1 id="entry-heading" ref={heading} tabIndex={-1}>{entry.title}</h1>
        <p className="entry-explanation">{entry.explanation}</p>
        {entry.images.map(image => <BookImage key={image.id} image={image}/>)}
        <section className="entry-section">
          <h2>Lärandemål</h2><p>{entry.objective}</p>
        </section>
        {(entry.aliases.length > 0 || entry.terms.length > 0) && <section className="entry-section">
          <h2>Terminologi</h2>
          {entry.aliases.length > 0 && <p><strong>Även kallat:</strong> {entry.aliases.join(", ")}</p>}
          {entry.terms.length > 0 && <dl className="term-list">
            {entry.terms.map((term,i)=><div key={term.language+"-"+i}><dt>{languageNames[term.language] ?? term.language}</dt>
              <dd><Term term={term}/></dd></div>)}
          </dl>}
        </section>}
        {entry.prerequisites.length > 0 && <section className="entry-section">
          <h2>Förkunskaper</h2>
          <ul className="prerequisite-list">{entry.prerequisites.map(link=>
            <li key={link.id}><button className="secondary" onClick={()=>open(link.id)}>{link.title} <span aria-hidden="true">›</span></button></li>)}</ul>
        </section>}
        <section className="entry-section source-section">
          <h2>Källor</h2>
          <ul className="source-list">
            {entry.sources.map(source => <li key={source.id}>
              <h3>{source.title}</h3>
              <p className="source-meta">{source.publisher} · {source.editionOrDate}</p>
              <p>{source.section}</p>
              {source.url && <a className="source-link" href={source.url} target="_blank" rel="noopener noreferrer">Öppna källa (internet krävs)</a>}
            </li>)}
          </ul>
        </section>
      </article>
    </> : <>
      <h1 ref={heading} tabIndex={-1} id="library-heading">Bibliotek</h1>
      <p className="intro">Utforska gastronomins begrepp och originaltermer.</p>
      <section className="panel library-controls" aria-labelledby="library-heading">
        <label htmlFor="library-search">Sök begrepp</label>
        <div className="search-field">
          <input ref={search} id="library-search" type="search" value={query} onChange={event=>setQuery(event.target.value)}
            placeholder="T.ex. roux, förvällning" autoComplete="off" maxLength={120} />
          {query && <button className="search-clear" onClick={clearSearch}>Rensa</button>}
        </div>
        <label htmlFor="library-topic">Kunskapsområde</label>
        <select id="library-topic" value={topic} onChange={event=>setTopic(event.target.value)}>
          <option value="">Alla områden</option>
          {library.topics.map(t => <option key={t.id} value={t.id}>{t.title} ({t.count})</option>)}
        </select>
      </section>
      <div className="library-result-header">
        <p role="status" aria-live="polite">{results.length} begrepp{(query || topic) ? " hittades" : ""}</p>
      </div>
      {results.length ? <ul className="concept-list" aria-label="Begrepp">
        {results.map(item => <EntryCard key={item.id} entry={item} onOpen={id=>open(id,true)} buttonRefs={buttons}/>)}
      </ul> : <section className="panel empty-library">
        <h2>Inga träffar</h2><p>Prova en annan originalterm eller ett annat kunskapsområde.</p>
        <button className="secondary" onClick={()=>{setTopic("");clearSearch();}}>Visa alla begrepp</button>
      </section>}
    </>}
  </>;
}
