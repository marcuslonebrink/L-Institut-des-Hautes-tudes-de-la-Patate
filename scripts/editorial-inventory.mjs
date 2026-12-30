/** Deterministic, read-only editorial triage. Flags are suggestions, not a human review. */
import {readFile,writeFile} from "node:fs/promises";
import {resolve} from "node:path";
const version=process.argv[2]??"0.9.1";
const output=process.argv[3];
if(!output)throw Error("Usage: node scripts/editorial-inventory.mjs version report.json");
const pack=JSON.parse(await readFile(new URL(`../content/candidates/gastronomy-core-${version}/pack.json`,import.meta.url),"utf8"));
const index=new Map(pack.concepts.map(c=>[c.conceptId,c]));
const assets=new Map(pack.assets.map(a=>[a.assetId,a]));
const normalize=s=>s.normalize("NFKC").toLocaleLowerCase("sv").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const groups=new Map(),urls=new Map(),flags={longAnswer:[],shortAnswer:[],explicitImageReferenceWithoutAsset:[],literalAltAnswer:[]};
const topics=pack.topics.map(t=>({...{topicId:t.topicId,title:t.title},questions:0,concepts:pack.concepts.filter(c=>c.topicIds.includes(t.topicId)).length,illustrated:0,unillustrated:[],possibleVisualPriority:[]}));
for(const q of pack.questions){
  const c=index.get(q.conceptId);
  const a=q.options.find(o=>o.optionId===q.correctOptionId).text;
  const wrong=q.options.filter(o=>o.optionId!==q.correctOptionId).map(o=>[...o.text].length);
  const same=normalize(q.prompt);groups.set(same,[...(groups.get(same)??[]),{questionId:q.questionId,assetId:q.assetId??null}]);
  if([...a].length>=1.7*Math.max(...wrong))flags.longAnswer.push(q.questionId);
  if([...a].length<=0.5*Math.min(...wrong))flags.shortAnswer.push(q.questionId);
  if(q.assetId&&normalize(a).length>=4&&normalize(assets.get(q.assetId).neutralAltText).includes(normalize(a)))flags.literalAltAnswer.push(q.questionId);
  if(!q.assetId&&(q.variantKind==="visual-identification"||/\b(på bilden|bilden visar|titta på bilden|den här bilden|fotot)\b/i.test(q.prompt)))flags.explicitImageReferenceWithoutAsset.push(q.questionId);
  for(const t of topics.filter(t=>c.topicIds.includes(t.topicId))){
    t.questions++;
    if(q.assetId)t.illustrated++;
    else {
      t.unillustrated.push(q.questionId);
      // Candidate queue only; an editor must establish whether an actual image teaches anything.
      if(q.variantKind==="identification"||/\b(snitt|skärning|form|utseende|färg|yta|skorpa|konsistens|struktur|blad|stjälk|skal|klyfta|tvärsnitt|lager|gropar|ränder|skivor|stavar|tärningar|snittet|konsistensen|färgen|ytan|skorpan|formen)\b/i.test(q.prompt))t.possibleVisualPriority.push(q.questionId);
    }
  }
}
for(const s of pack.sources){if(s.url){const u=s.url.replace(/\/$/,"");urls.set(u,[...(urls.get(u)??[]),s.sourceId]);}}
const report={
  contentVersion:pack.contentVersion,
  description:"Automatisk inventering för 5K. Ordträffar och avvikande längder är endast granskningssignaler. Samma bildfrågeformulering för olika bilder eller en delad källadress är inte automatiskt ett fel. Bildprioritet kräver individuell pedagogisk bedömning, inte dekorativ kvot.",
  questionCount:pack.questions.length,
  conceptCount:pack.concepts.length,
  illustrated:pack.questions.filter(q=>q.assetId).length,
  imageCount:pack.assets.length,
  identicalNormalizedPrompts:[...groups].filter(([,v])=>v.length>1).map(([prompt,questions])=>({prompt,questions})),
  sharedSourceUrls:[...urls].filter(([,v])=>v.length>1).map(([url,sourceIds])=>({url,sourceIds})),
  flags,
  topics
};
await writeFile(resolve(output),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({version,questions:report.questionCount,illustrated:report.illustrated,unillustrated:report.questionCount-report.illustrated,prioritySuggestions:topics.reduce((s,t)=>s+t.possibleVisualPriority.length,0),flags:Object.fromEntries(Object.entries(flags).map(([k,v])=>[k,v.length]))}));
