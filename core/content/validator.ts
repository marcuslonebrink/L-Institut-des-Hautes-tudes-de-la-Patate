import { ptr, validateStructure } from "./schema-validator.ts";
import type { Asset, AssetReader, ContentPack, ContentValidationResult, Diagnostic, Source, Topic, ValidationMode } from "./types.ts";

const MAX_IMAGE_BYTES=10*1024*1024;
type Indexed<T> = Map<string,{record:T;path:string}>;
type SafetyItem = {safetyCritical:boolean;safetyReview?:{reviewedOn:string;sourceIds:string[];notes:string};sourceIds:string[];reviewedOn?:string};
type Reviewed = {reviewStatus:string;reviewedOn?:string};
const normalize=(s:string)=>s.normalize("NFKC").trim().replace(/\s+/gu," ").toLocaleLowerCase("sv-SE");
const magicType=(b:Uint8Array): string|null => {
  const match=(offset:number,signature:number[])=>b.length>=offset+signature.length&&signature.every((v,i)=>b[offset+i]===v);
  if(match(0,[137,80,78,71,13,10,26,10]))return "image/png";
  if(match(0,[255,216,255]))return "image/jpeg";
  if(match(0,[82,73,70,70])&&match(8,[87,69,66,80]))return "image/webp";
  return null;
};
function digestHex(bytes: ArrayBuffer):string{return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("");}

export async function validateContentPack(input:unknown, options:{mode:ValidationMode;readAsset?:AssetReader}):Promise<ContentValidationResult>{
  if(!["draft","fixture","release"].includes(options?.mode))throw new Error("Ogiltigt valideringsläge.");
  const diagnostics=validateStructure(input);
  if(diagnostics.length)return {ok:false,diagnostics};
  // Isolate the checked snapshot before awaiting file I/O.
  const pack=structuredClone(input) as ContentPack, release=options.mode==="release", fixture=options.mode==="fixture";
  const add=(severity:"error"|"warning",code:string,path:string,message:string)=>diagnostics.push({severity,code,path,message});
  const err=(code:string,path:string,message:string)=>add("error",code,path,message);
  const warn=(code:string,path:string,message:string)=>add("warning",code,path,message);
  if(fixture&&pack.purpose!=="fixture")err("pack.purpose","/purpose","Fixtureläge kräver ett markerat testpaket.");
  if(!fixture&&pack.purpose!=="learning")err("pack.purpose","/purpose","Endast riktiga lärandepaket tillåts utanför fixtureläge.");
  if(release&&pack.publicationStatus!=="approved")err("pack.unapproved","/publicationStatus","Publicering kräver godkänt paket.");
  if(release&&!pack.publishDate)err("pack.publishDate","/publishDate","Publiceringsdatum saknas.");
  const publicationDate=pack.publishDate;

  function index<T>(records:T[],getId:(record:T)=>string,path:string,retired:string[]):Indexed<T>{
    const map:Indexed<T>=new Map(), tombstones=new Set(retired);
    records.forEach((record,i)=>{
      const key=getId(record),where=ptr(path,i);
      if(map.has(key))err("id.duplicate",where,"Duplicerat ID: "+key);
      else map.set(key,{record,path:where});
      if(tombstones.has(key))err("id.retired",where,"Aktivt ID är redan pensionerat: "+key);
    });
    return map;
  }
  const topics=index(pack.topics,x=>x.topicId,"/topics",pack.retiredIds.topicIds);
  const concepts=index(pack.concepts,x=>x.conceptId,"/concepts",pack.retiredIds.conceptIds);
  const questions=index(pack.questions,x=>x.questionId,"/questions",pack.retiredIds.questionIds);
  const sources=index(pack.sources,x=>x.sourceId,"/sources",pack.retiredIds.sourceIds);
  const assets=index(pack.assets,x=>x.assetId,"/assets",pack.retiredIds.assetIds);
  function refs<T>(ids:string[],map:Indexed<T>,path:string){
    ids.forEach((id,i)=>{if(!map.has(id))err("ref.missing",ptr(path,i),"Okänd eller pensionerad referens: "+id);});
  }
  // DFS with explicit stack: cycles cannot hang validation even in a large snapshot.
  function cycles<T>(map:Indexed<T>,edges:(record:T)=>string[],field:string){
    const color=new Map<string,number>();
    for(const root of map.keys()){
      if(color.has(root))continue;
      color.set(root,1);const stack:{id:string;next:number;edges:string[]}[]=[{id:root,next:0,edges:edges(map.get(root)!.record)}];
      while(stack.length){
        const frame=stack[stack.length-1];
        if(frame.next>=frame.edges.length){color.set(frame.id,2);stack.pop();continue;}
        const target=frame.edges[frame.next++];
        if(!map.has(target))continue;
        if(color.get(target)===1){err("ref.cycle",ptr(map.get(frame.id)!.path,field),"Cykliskt beroende: "+frame.id+" → "+target);continue;}
        if(!color.has(target)){color.set(target,1);stack.push({id:target,next:0,edges:edges(map.get(target)!.record)});}
      }
    }
  }
  function review(item:Reviewed,path:string){
    if(release&&item.reviewStatus!=="approved")err("review.unapproved",ptr(path,"reviewStatus"),"Publicering kräver redaktionellt godkännande.");
    if(item.reviewStatus==="approved"&&!item.reviewedOn)err("review.date",ptr(path,"reviewedOn"),"Granskningsdatum saknas för godkänd post.");
    if(item.reviewedOn&&publicationDate&&item.reviewedOn>publicationDate)err("review.afterPublication",ptr(path,"reviewedOn"),"Granskning efter angivet publiceringsdatum.");
  }
  const topicSafety=new Set<string>();
  for(const [id,{record,path}] of topics){
    if(record.parentTopicId&&!topics.has(record.parentTopicId))err("ref.missing",ptr(path,"parentTopicId"),"Okänt överordnat ämne.");
    const seen=new Set<string>();let current:string|undefined=id;
    while(current&&!seen.has(current)){
      seen.add(current);const t:Topic|undefined=topics.get(current)?.record;
      if(!t)break;
      if(t.requiresSafetyReview){topicSafety.add(id);break;}
      current=t.parentTopicId;
    }
  }
  cycles(topics,t=>t.parentTopicId?[t.parentTopicId]:[],"parentTopicId");
  cycles(concepts,c=>c.prerequisiteIds,"prerequisiteIds");

  const isTestUrl=(url:string|undefined)=>{
    if(!url)return false;
    const host=new URL(url).hostname.toLowerCase();
    return host==="localhost"||host.endsWith(".invalid")||host==="example.com"||host==="example.net"||host==="example.org"||host.endsWith(".test");
  };
  for(const {record:s,path} of sources.values()){
    review(s,path);
    if(!fixture&&(s.kind==="synthetic"||isTestUrl(s.url)))err("source.synthetic",path,"Syntetisk testkälla hör endast hemma i fixtureläget.");
  }
  function safety(item:SafetyItem,path:string){
    if(!item.safetyCritical&&item.safetyReview)err("safety.inconsistent",ptr(path,"safetyReview"),"Säkerhetsgranskning kräver safetyCritical.");
    if(!item.safetyCritical)return;
    const sr=item.safetyReview;
    if(!sr){(release?err:warn)("safety.reviewMissing",ptr(path,"safetyReview"),"Säkerhetskritisk post behöver dokumenterad granskning.");return;}
    refs(sr.sourceIds,sources,ptr(ptr(path,"safetyReview"),"sourceIds"));
    for(const id of sr.sourceIds)if(!item.sourceIds.includes(id))err("safety.sourceMismatch",ptr(path,"safetyReview"),"Säkerhetskälla måste även vara postens källreferens: "+id);
    const approvedOfficial=sr.sourceIds.some(id=>{const s=sources.get(id)?.record;return s?.kind==="official"&&s.reviewStatus==="approved"&&!!s.reviewedOn&&s.reviewedOn<=sr.reviewedOn;});
    if(!approvedOfficial)(release?err:warn)("safety.officialSource",ptr(path,"safetyReview"),"Säkerhetsgranskning kräver en godkänd auktoritativ källa granskad senast på granskningsdatumet.");
    if(publicationDate&&sr.reviewedOn>publicationDate)err("safety.afterPublication",ptr(path,"safetyReview"),"Säkerhetsgranskning ligger efter publicering.");
    if(item.reviewedOn&&sr.reviewedOn>item.reviewedOn)err("safety.afterEditorialReview",ptr(path,"safetyReview"),"Säkerhetsgranskning ligger efter postens godkännande.");
  }
  for(const {record:c,path} of concepts.values()){
    refs(c.topicIds,topics,ptr(path,"topicIds"));refs(c.prerequisiteIds,concepts,ptr(path,"prerequisiteIds"));
    refs(c.sourceIds,sources,ptr(path,"sourceIds"));refs(c.assetIds,assets,ptr(path,"assetIds"));review(c,path);
    if(c.topicIds.some(id=>topicSafety.has(id))&&!c.safetyCritical)err("safety.unmarked",ptr(path,"safetyCritical"),"Koncept i säkerhetsämne måste markeras säkerhetskritiskt.");
    safety(c,path);
    const terms=new Set<string>();
    for(const [i,t] of c.originalTerms.entries()){
      const key=t.language.toLowerCase()+":"+normalize(t.text);
      if(terms.has(key))warn("concept.duplicateTerm",ptr(ptr(path,"originalTerms"),i),"Upprepad originalterm.");
      terms.add(key);
    }
  }

  const conceptQuestions=new Map<string,{total:number;nonVisual:number;visual:number}>();
  const promptSeen=new Map<string,string>();
  for(const {record:q,path} of questions.values()){
    const c=concepts.get(q.conceptId)?.record;
    if(!c)err("ref.missing",ptr(path,"conceptId"),"Frågans koncept saknas.");
    refs(q.sourceIds,sources,ptr(path,"sourceIds"));
    if(q.assetId&&!assets.has(q.assetId))err("ref.missing",ptr(path,"assetId"),"Frågans bild saknas.");
    if(q.variantKind==="visual-identification"&&!q.assetId)err("question.visualAsset",ptr(path,"assetId"),"Bildidentifiering kräver en bildreferens.");
    const ids=new Set<string>(), texts=new Set<string>();
    q.options.forEach((option,i)=>{
      const normalized=normalize(option.text),where=ptr(ptr(path,"options"),i);
      if(ids.has(option.optionId))err("question.duplicateOptionId",ptr(where,"optionId"),"Alternativets ID är duplicerat.");
      if(texts.has(normalized))err("question.duplicateOptionText",ptr(where,"text"),"Två alternativ har samma normaliserade text.");
      ids.add(option.optionId);texts.add(normalized);
    });
    if(!ids.has(q.correctOptionId))err("question.invalidCorrectOption",ptr(path,"correctOptionId"),"Facit måste vara ett av frågans fyra alternativ-ID:n.");
    review(q,path);
    if((c?.safetyCritical||q.variantKind==="safety")&&!q.safetyCritical)err("safety.unmarked",ptr(path,"safetyCritical"),"Fråga inom säkerhetskritisk kunskap måste markeras.");
    safety(q,path);
    const counts=conceptQuestions.get(q.conceptId)||{total:0,nonVisual:0,visual:0};
    counts.total++;if(!q.assetId)counts.nonVisual++;if(q.variantKind==="visual-identification")counts.visual++;
    conceptQuestions.set(q.conceptId,counts);
    const key=q.conceptId+"\u0000"+normalize(q.prompt);
    if(promptSeen.has(key))warn("question.duplicatePrompt",ptr(path,"prompt"),"Likadan frågeformulering inom konceptet: "+promptSeen.get(key));
    else promptSeen.set(key,q.questionId);
  }
  for(const [id,{path}] of concepts){
    const counts=conceptQuestions.get(id);
    if(!counts?.total)(release?err:warn)("concept.noQuestions",path,"Koncept utan frågor.");
    else if(counts.total<2)warn("concept.fewVariants",path,"Bara en fråga; konceptet kan inte beläggas med flera frågevarianter.");
    if(counts?.visual&&!counts.nonVisual)(release?err:warn)("concept.noNonVisualVariant",path,"Bildidentifiering behöver en icke-visuell variant av samma koncept.");
  }

  const assetPaths=new Set<string>();
  const extensionMime:Record<string,string>={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",webp:"image/webp"};
  for(const {record:a,path} of assets.values()){
    if(assetPaths.has(a.path))err("asset.duplicatePath",ptr(path,"path"),"Flera bildposter pekar på samma fil.");
    assetPaths.add(a.path);
    if(extensionMime[a.path.split(".").at(-1)!]!==a.mediaType)err("asset.extension",ptr(path,"mediaType"),"Filändelse stämmer inte med deklarerad bildtyp.");
    if(a.origin==="third-party"&&!a.sourceUrl)err("asset.sourceMissing",ptr(path,"sourceUrl"),"Tredjepartsbild kräver källadress.");
    if(!fixture&&(a.origin==="synthetic-test"||a.rights.basis==="synthetic-test"||isTestUrl(a.sourceUrl)))err("asset.synthetic",path,"Syntetisk testbild hör endast hemma i fixtureläget.");
    if(a.verificationStatus==="approved"&&!a.verifiedOn)err("asset.verificationDate",ptr(path,"verifiedOn"),"Godkänd bild måste ha verifieringsdatum.");
    if(a.verifiedOn&&publicationDate&&a.verifiedOn>publicationDate)err("asset.afterPublication",ptr(path,"verifiedOn"),"Bildverifiering efter angivet publiceringsdatum.");
    if(release&&a.rights.status!=="cleared")err("asset.rightsPending",ptr(path,"rights"),"Bildrättigheter är inte klarerade.");
    if(release&&a.verificationStatus!=="approved")err("asset.unapproved",ptr(path,"verificationStatus"),"Bild är inte godkänd.");
    await checkBytes(a,path);
  }
  async function checkBytes(a:Asset,path:string){
    if(!options.readAsset){(release?err:warn)("asset.bytesUnavailable",ptr(path,"path"),"Ingen filläsare ansluten; bilden har inte verifierats.");return;}
    try{
      const data=await options.readAsset(a.path);
      if(data===null){(release?err:warn)("asset.missingFile",ptr(path,"path"),"Bildfil saknas.");return;}
      if(!(data instanceof Uint8Array)||data.length===0||data.length>MAX_IMAGE_BYTES){err("asset.size",ptr(path,"path"),"Bildfil måste innehålla minst en byte och högst 10 MiB data.");return;}
      if(magicType(data)!==a.mediaType)err("asset.magic",ptr(path,"mediaType"),"Bildens signatur stämmer inte med deklarerad typ.");
      const hash=digestHex(await crypto.subtle.digest("SHA-256",new Uint8Array(data)));
      if(hash!==a.sha256)err("asset.hash",ptr(path,"sha256"),"Bildfilen matchar inte SHA-256.");
    }catch{err("asset.unreadable",ptr(path,"path"),"Bildfilen kunde inte läsas eller verifieras.");}
  }

  const ok=!diagnostics.some(d=>d.severity==="error");
  return {ok,diagnostics,...(ok?{pack}:{})};
}
