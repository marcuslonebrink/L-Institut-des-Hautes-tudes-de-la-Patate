import { validateContentPack } from "../content/validator.ts";
import type { AssetReader } from "../content/types.ts";
import { asciiCompare } from "./clock.ts";
import { StudyError } from "./types.ts";
import type { Catalog } from "./types.ts";

function deepFreeze<T>(value:T):T{
  if(value!==null&&typeof value==="object"&&!Object.isFrozen(value)){
    for(const child of Object.values(value))deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}
/** Uses the same publication gate as the content validator. A fixture is explicit. */
export async function makeStudyCatalog(input:unknown,options:{mode:"fixture"|"release";readAsset?:AssetReader}={mode:"release"}):Promise<Catalog>{
  if(options.mode!=="fixture"&&options.mode!=="release")throw new StudyError("invalid-catalog-mode","Studier kräver ett releasetestat paket eller uttrycklig syntetisk fixture.");
  const validation=await validateContentPack(input,options);
  if(!validation.ok||!validation.pack){
    const codes=validation.diagnostics.filter(d=>d.severity==="error").slice(0,12).map(d=>d.code).join(", ");
    throw new StudyError("invalid-catalog","Kunskapspaketet kunde inte aktiveras: "+codes);
  }
  const p=validation.pack;
  const concepts=new Map(p.concepts.map(c=>[c.conceptId,deepFreeze(c)] as const));
  const questions=new Map(p.questions.map(q=>[q.questionId,deepFreeze(q)] as const));
  const grouped=new Map<string,string[]>();
  for(const id of concepts.keys())grouped.set(id,[]);
  for(const [id,q] of questions)grouped.get(q.conceptId)!.push(id);
  const readonlyGrouped=new Map<string,readonly string[]>();
  for(const [id,items] of grouped)readonlyGrouped.set(id,Object.freeze(items.sort(asciiCompare)));
  return Object.freeze({packId:p.packId,contentVersion:p.contentVersion,mode:options.mode,questions,concepts,questionIdsByConcept:readonlyGrouped,
    retiredQuestionIds:new Set(p.retiredIds.questionIds),retiredConceptIds:new Set(p.retiredIds.conceptIds)});
}
