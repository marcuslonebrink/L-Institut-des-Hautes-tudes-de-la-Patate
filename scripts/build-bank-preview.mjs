import { imageCredit } from "../core/content/image-credits.ts";
/** Build a self-contained, read-only demonstration of the expansion candidate.
 * This is NOT a study runtime, migration, or a release APK. It neither reads
 * nor writes Android history. No network resources are required. */
import { readFile,writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { validateContentPack } from "../core/content/validator.ts";
import { validatePackTransition } from "../core/content/transition.ts";
const version=process.argv[3]??"0.2.0";
if(!["0.2.0","0.3.0","0.4.0","0.5.0","0.5.1","0.5.2","0.6.0","0.7.0","0.8.0","0.9.0","0.9.1","0.9.2","0.9.3","0.9.4","0.9.5","0.9.6","0.9.7","0.9.8","0.9.9"].includes(version))throw Error("Unknown candidate version");
const dir=new URL(`../content/candidates/gastronomy-core-${version}/`,import.meta.url);
const previous=version==="0.9.9"?"../content/candidates/gastronomy-core-0.9.8/pack.json":version==="0.9.8"?"../content/candidates/gastronomy-core-0.9.7/pack.json":version==="0.9.7"?"../content/candidates/gastronomy-core-0.9.6/pack.json":version==="0.9.6"?"../content/candidates/gastronomy-core-0.9.5/pack.json":version==="0.9.5"?"../content/candidates/gastronomy-core-0.9.4/pack.json":version==="0.9.4"?"../content/candidates/gastronomy-core-0.9.3/pack.json":version==="0.9.3"?"../content/candidates/gastronomy-core-0.9.2/pack.json":version==="0.9.2"?"../content/candidates/gastronomy-core-0.9.1/pack.json":version==="0.2.0"?"../content/packs/gastronomy-core/pack.json":version==="0.3.0"?"../content/candidates/gastronomy-core-0.2.0/pack.json":version==="0.4.0"?"../content/candidates/gastronomy-core-0.3.0/pack.json":version==="0.5.0"?"../content/candidates/gastronomy-core-0.4.0/pack.json":version==="0.5.1"?"../content/candidates/gastronomy-core-0.5.0/pack.json":version==="0.5.2"?"../content/candidates/gastronomy-core-0.5.1/pack.json":version==="0.6.0"?"../content/candidates/gastronomy-core-0.5.2/pack.json":version==="0.7.0"?"../content/candidates/gastronomy-core-0.6.0/pack.json":version==="0.8.0"?"../content/candidates/gastronomy-core-0.7.0/pack.json":version==="0.9.0"?"../content/candidates/gastronomy-core-0.8.0/pack.json":"../content/candidates/gastronomy-core-0.9.0/pack.json";
const old=JSON.parse(await readFile(new URL(previous,import.meta.url),"utf8"));
const pack=JSON.parse(await readFile(new URL("pack.json",dir),"utf8"));
const readAsset=path=>readFile(new URL(path,dir));
const checked=await validateContentPack(pack,{mode:"release",readAsset});
if(!checked.ok || checked.diagnostics.length || !validatePackTransition(old,pack).ok)throw Error("Invalid expansion candidate");
const output=process.argv[2];if(!output)throw Error("Usage: node scripts/build-bank-preview.mjs output.html [0.2.0|0.3.0|0.4.0|0.5.0|0.5.1|0.5.2|0.6.0|0.7.0|0.8.0|0.9.0|0.9.1|0.9.2|0.9.3|0.9.4|0.9.5|0.9.6|0.9.7|0.9.8|0.9.9]");
const editorial=version==="0.5.1"||version==="0.5.2"||version==="0.9.1"||version==="0.9.2"||version==="0.9.3"||version==="0.9.4"||version==="0.9.5"||version==="0.9.6"||version==="0.9.7"||version==="0.9.8"||version==="0.9.9";
const revisionById=new Map(pack.questions.map(q=>[q.questionId,q.revision]));
const originalIds=old.questions.filter(q=>!editorial||revisionById.get(q.questionId)===q.revision).map(q=>q.questionId);
const pictureData=Object.fromEntries(await Promise.all(pack.assets.map(async a=>[a.assetId,`data:${a.mediaType};base64,${(await readAsset(a.path)).toString("base64")}`])));
const data=JSON.stringify({pack,originalIds,pictureData,pictureCredits:Object.fromEntries(pack.assets.map(a=>[a.assetId,imageCredit(a)]))}).replaceAll("<","\\u003c").replaceAll("\u2028","\\u2028").replaceAll("\u2029","\\u2029");
const css=await readFile(new URL("../app/style.css",import.meta.url),"utf8");
const html=`<!DOCTYPE html>
<html lang="sv"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light"><title>Institutet · kunskapsbank ${pack.contentVersion}</title>
<style>${css}
main{width:min(100%,48rem);padding-top:1.75rem}
.identity{margin:.5rem 0 1.65rem}.subtle{font-size:.9rem}.preview-head{margin-bottom:1.4rem}
.preview-head .eyebrow{font-size:.8rem;color:var(--gold);letter-spacing:.07em;margin-bottom:.65rem}
.preview-head .intro{margin-bottom:.8rem}
.tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem;margin:1.4rem 0}
.tabs button{color:var(--paper);background:transparent;border:1px solid #9aab98}
.tabs button[aria-pressed=true]{background:var(--paper);color:var(--deep);border-color:var(--paper)}
.filter-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12.5rem),1fr));gap:.9rem}
.controls label{display:block;font-weight:650;font-size:.88rem;margin-bottom:.25rem}
.controls select,.controls input[type=search]{font:inherit;width:100%;min-width:0;background:#fff9ed;color:var(--deep);border:1px solid #aeb8a7;border-radius:.55rem;padding:.65rem;min-height:48px}
.controls{margin-bottom:1rem}
.checkline{display:flex;align-items:center;gap:.65rem;margin-top:.7rem;cursor:pointer;min-height:44px}
.checkline input{width:1.2rem;height:1.2rem;accent-color:#173b32}
.controls .checkline label{margin:0}.counter{display:flex;flex-wrap:wrap;justify-content:space-between;gap:.5rem;margin:0 0 .7rem;color:#dce7dc;font-size:.9rem}
#question-card{max-width:39rem;margin-inline:auto}#library-card{margin-top:1rem}.empty{padding:1.5rem;text-align:center;background:var(--paper);color:var(--deep);border-radius:.7rem}
.answer-actions{display:grid;grid-template-columns:1fr;gap:.55rem}
.answer-actions button{margin:0}.source-links{padding-left:1.15rem;overflow-wrap:anywhere}
.source-links a{color:#235842}.source-links li{margin:.45rem 0}.source-links small{display:block}
#question-prompt:focus,#concept-heading:focus{outline:none}.quiz-illustration{margin:1rem 0}.library-image img{max-height:23rem}
[hidden]{display:none!important}.count-label{font-size:.9rem;margin:.75rem 0;color:#e2e5d7}
@media(min-width:640px){.answer-actions{grid-template-columns:1fr 1fr}.answer-actions .primary{grid-column:span 2}}
</style></head>
<body><main>
<header class="identity"><span class="seal" aria-hidden="true">P</span><span class="brand" lang="fr">L'Institut des Hautes Études<span>de la Patate</span></span></header>
<section class="preview-head"><div class="eyebrow">${editorial?"SPRÅKGRANSKAD KUNSKAPSBANK":"FOTOGRAFISK KUNSKAPSBANK"} · ${pack.contentVersion}</div><h1>Välkommen till läsesalen.</h1><p class="intro">${pack.concepts.length} begrepp · ${pack.questions.length} frågor · ${pack.assets.filter(a=>a.origin==="third-party").length} fotografiska bilder och ${pack.assets.filter(a=>a.origin==="original").length} diagram</p><p class="intro">Prova materialet. Den här fristående förhandsvisningen sparar inte dina svar och påverkar inte Androidappen.</p></section>
<nav class="tabs" aria-label="Välj vy"><button id="quiz-tab" aria-pressed="true">Examination</button><button id="library-tab" aria-pressed="false">Bibliotek</button></nav>
<section id="quiz-view">
<div class="panel controls">
<div class="filter-grid"><div><label for="scope">Frågeurval</label><select id="scope"><option value="new">${editorial?"Reviderade frågor":"Nya frågor"} (${pack.questions.length-originalIds.length})</option><option value="all">Alla frågor (${pack.questions.length})</option></select></div><div><label for="topic">Kunskapsområde</label><select id="topic"><option value="">Alla områden</option></select></div></div>
<div class="checkline"><input type="checkbox" id="pictures-only"><label for="pictures-only">Endast bildfrågor</label></div>
</div>
<div class="counter"><span id="available"></span><span id="answered" aria-live="polite"></span></div>
<section id="question-card" class="panel" aria-labelledby="question-prompt">
<h2 class="question-title" id="question-prompt" tabindex="-1"></h2>
<figure id="question-image" class="question-image" hidden><img id="question-img" alt=""><figcaption id="caption" hidden></figcaption></figure>
<form id="answer-form"><fieldset id="options"><legend>Välj ett alternativ</legend><div id="option-list"></div></fieldset><button type="submit" class="primary" id="submit" disabled>Bekräfta svar</button></form>
<section id="feedback" class="feedback" hidden aria-live="polite"><h3 id="feedback-heading" tabindex="-1"></h3><p id="rationale"></p><details><summary>Källor och begrepp</summary><p id="concept-explanation"></p><ul id="question-sources" class="source-links"></ul></details><div class="answer-actions"><button class="primary" id="next">Nästa fråga</button></div></section>
<button class="secondary" id="skip">Hoppa över</button>
</section>
<p id="empty" class="empty" hidden>Inga frågor matchar det valda urvalet. Ändra filtren.</p>
</section>
<section id="library-view" hidden>
<div id="library-browse"><div class="panel controls"><div class="filter-grid"><div><label for="query">Sök begrepp</label><input id="query" type="search" placeholder="T.ex. koagulation, miso, béchamel"></div><div><label for="library-topic">Kunskapsområde</label><select id="library-topic"><option value="">Alla områden</option></select></div></div></div><p id="library-count" class="count-label" aria-live="polite"></p><ul id="concept-list" class="concept-list"></ul></div>
<div id="library-detail" hidden><button class="library-back" id="library-back">‹ Till begreppen</button><article id="library-card" class="panel library-article"><p id="concept-topic" class="entry-topic"></p><h1 id="concept-heading" tabindex="-1"></h1><p id="concept-terms" class="concept-terms"></p><p id="concept-text" class="entry-explanation"></p><div id="library-pictures"></div><section class="entry-section"><h2>Lärandemål</h2><p id="concept-objective"></p></section><section id="prerequisites" class="entry-section" hidden><h2>Förkunskaper</h2><ul class="prerequisite-list" id="requires"></ul></section><section class="entry-section"><h2>Källor</h2><p class="subtle">Källänkar kräver internet; resten fungerar offline.</p><ul class="source-links" id="concept-sources"></ul></section></article></div>
</section>
<footer>Redaktionell testbank · källgranskad för privat pilot, ännu inte sakkunniggranskad.</footer>
</main><script id="bank-data" type="application/json">${data}</script>
<script>
"use strict";
const {pack,originalIds,pictureData,pictureCredits}=JSON.parse(document.getElementById("bank-data").textContent), originals=new Set(originalIds);
const el=id=>document.getElementById(id);
const concepts=new Map(pack.concepts.map(c=>[c.conceptId,c]));
const topics=new Map(pack.topics.map(t=>[t.topicId,t]));
const assets=new Map(pack.assets.map(a=>[a.assetId,a]));
const sources=new Map(pack.sources.map(s=>[s.sourceId,s]));
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function credit(id){const c=pictureCredits[id],s=node("span",c.attribution,"image-credit");for(const [url,label] of [[c.sourceUrl,"Originalbild"],[c.licenseUrl,c.licenseLabel]]){if(!url)continue;const a=node("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";s.append(document.createTextNode(" · "),a)}return s}
function shuffle(arr){const list=arr.slice();for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
function sourceList(target,ids){target.replaceChildren();for(const id of ids){const s=sources.get(id),item=node("li"),link=node("a",s.title);link.href=s.url;link.target="_blank";link.rel="noopener noreferrer";item.append(link,node("small",s.publisher+" · "+s.section));target.append(item)}}
function tab(view){const active=view==="quiz";el("quiz-tab").setAttribute("aria-pressed",String(active));el("library-tab").setAttribute("aria-pressed",String(!active));el("quiz-view").hidden=!active;el("library-view").hidden=active}
el("quiz-tab").onclick=()=>tab("quiz");el("library-tab").onclick=()=>tab("library");
for(const t of pack.topics){for(const id of ["topic","library-topic"]){const opt=node("option",t.title);opt.value=t.topicId;el(id).append(opt)}}
let pool=[],queue=[],current=null,answered=0,correct=0,submitted=false,previous=null;
function resetPool(first=false){const scope=el("scope").value,topic=el("topic").value,pictures=el("pictures-only").checked;pool=pack.questions.filter(q=>(scope==="all"||!originals.has(q.questionId))&&(!topic||concepts.get(q.conceptId).topicIds.includes(topic))&&(!pictures||q.assetId));queue=shuffle(pool);answered=0;correct=0;previous=null;if(first){const i=queue.findIndex(q=>q.assetId);if(i>0)[queue[0],queue[i]]=[queue[i],queue[0]]}el("available").textContent=pool.length+(pool.length===1?" fråga i urvalet":" frågor i urvalet");showNext(false)}
function scoreboard(){el("answered").textContent=answered+" besvarade · "+correct+" rätt"}
function showNext(focus=true){scoreboard();el("question-card").hidden=!pool.length;el("empty").hidden=!!pool.length;if(!pool.length){current=null;return}if(!queue.length){queue=shuffle(pool);if(queue.length>1&&queue[0].questionId===previous)[queue[0],queue[1]]=[queue[1],queue[0]]}current=queue.shift();previous=current.questionId;submitted=false;el("feedback").hidden=true;el("feedback").className="feedback";el("submit").hidden=false;el("submit").disabled=true;el("skip").hidden=false;el("options").disabled=false;el("question-prompt").textContent=current.prompt;el("caption").hidden=true;el("caption").textContent="";const image=assets.get(current.assetId);el("question-image").hidden=!image;if(image){el("question-img").src=pictureData[image.assetId];el("question-img").alt=image.neutralAltText}else{el("question-img").removeAttribute("src");el("question-img").alt=""}
const list=el("option-list");list.replaceChildren();for(const o of shuffle(current.options)){const lab=node("label",undefined,"option"),input=node("input"),txt=node("span",o.text,"option-text");input.type="radio";input.name="answer";input.value=o.optionId;input.addEventListener("change",()=>{for(const l of list.children)l.classList.toggle("selected",l.querySelector("input").checked);el("submit").disabled=false});lab.append(input,txt);list.append(lab)}if(focus)el("question-prompt").focus({preventScroll:false})}
for(const id of ["scope","topic","pictures-only"])el(id).addEventListener("change",()=>resetPool());
el("answer-form").onsubmit=e=>{e.preventDefault();if(!current||submitted)return;const chosen=el("option-list").querySelector("input:checked");if(!chosen)return;submitted=true;answered++;const good=chosen.value===current.correctOptionId;if(good)correct++;scoreboard();el("options").disabled=true;for(const label of el("option-list").children){const input=label.querySelector("input");if(input.value===current.correctOptionId){label.classList.add("right");label.querySelector(".option-text").append(node("span","Rätt svar","option-state"))}else if(input.checked){label.classList.add("wrong");label.querySelector(".option-text").append(node("span","Ditt svar","option-state"))}}
el("submit").hidden=true;el("skip").hidden=true;el("feedback-heading").textContent=good?"Rätt svar.":"Inte riktigt.";el("feedback").classList.toggle("incorrect",!good);el("rationale").textContent=current.rationale;el("concept-explanation").textContent=concepts.get(current.conceptId).title+" · "+concepts.get(current.conceptId).explanation;sourceList(el("question-sources"),current.sourceIds);if(current.assetId){el("caption").textContent=assets.get(current.assetId).postAnswerDescription;el("caption").append(credit(current.assetId));el("caption").hidden=false}el("feedback").hidden=false;el("feedback-heading").focus()};
el("next").onclick=()=>showNext();el("skip").onclick=()=>showNext();
const norm=s=>s.normalize("NFD").replace(/\\p{M}/gu,"").toLocaleLowerCase("sv-SE").replace(/[^\\p{L}\\p{N}]+/gu," ").trim();
const sort=new Intl.Collator("sv-SE",{sensitivity:"base"});let lastFocus=null;
function browse(){const filter=el("library-topic").value,terms=norm(el("query").value).split(" ").filter(Boolean);
const results=pack.concepts.filter(c=>(!filter||c.topicIds.includes(filter))&&terms.every(t=>norm([c.title,...c.aliases,...c.originalTerms.map(o=>o.text),...c.topicIds.map(id=>topics.get(id).title)].join(" ")).includes(t))).sort((a,b)=>sort.compare(a.title,b.title));el("library-count").textContent=results.length+" begrepp";const ul=el("concept-list");ul.replaceChildren();for(const c of results){const li=node("li"),b=node("button",undefined,"concept-card"),info=node("span",undefined,"concept-info");info.append(node("span",c.title,"concept-name"));if(c.originalTerms.length)info.append(node("span",c.originalTerms.map(t=>t.text).join(" · "),"concept-terms"));info.append(node("span",c.topicIds.map(id=>topics.get(id).title).join(", "),"concept-topic"));b.append(info,node("span","›","concept-arrow"));b.addEventListener("click",()=>{lastFocus=b;detail(c.conceptId)});li.append(b);ul.append(li)}if(!results.length)ul.append(node("li","Inga begrepp med dessa filter. Ändra sökningen.","empty"))}
function detail(id){const c=concepts.get(id);if(!c)return;el("library-browse").hidden=true;el("library-detail").hidden=false;el("concept-topic").textContent=c.topicIds.map(x=>topics.get(x).title).join(", ");el("concept-heading").textContent=c.title;el("concept-terms").textContent=c.originalTerms.map(t=>t.text).join(" · ");el("concept-text").textContent=c.explanation;el("concept-objective").textContent=c.learningObjective;const figs=el("library-pictures");figs.replaceChildren();for(const id of c.assetIds){const a=assets.get(id),f=node("figure",undefined,"library-image"),img=node("img");img.src=pictureData[id];img.alt=a.neutralAltText;const caption=node("figcaption",a.postAnswerDescription);caption.append(credit(id));f.append(img,caption);figs.append(f)}const req=el("requires");req.replaceChildren();for(const id of c.prerequisiteIds){const li=node("li"),b=node("button",concepts.get(id).title,"secondary");b.onclick=()=>detail(id);li.append(b);req.append(li)}el("prerequisites").hidden=!c.prerequisiteIds.length;sourceList(el("concept-sources"),c.sourceIds);el("concept-heading").focus()}
el("library-back").onclick=()=>{el("library-detail").hidden=true;el("library-browse").hidden=false;lastFocus?.focus()};
el("query").addEventListener("input",browse);el("library-topic").addEventListener("change",browse);
browse();resetPool(true);
</script></body></html>`;
await writeFile(resolve(output),html,{flag:"wx",mode:0o600});
console.log("Built standalone candidate preview: "+resolve(output));
