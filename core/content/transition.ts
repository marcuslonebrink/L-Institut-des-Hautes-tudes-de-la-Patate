import { canonical, ptr, validateStructure } from "./schema-validator.ts";
import type { ContentPack, Diagnostic, ValidationResult } from "./types.ts";

const specs=[
  ["topics","topicId","topicIds"],
  ["concepts","conceptId","conceptIds"],
  ["questions","questionId","questionIds"],
  ["sources","sourceId","sourceIds"],
  ["assets","assetId","assetIds"]
] as const;
function compareVersion(a:string,b:string):number{
  const x=a.split(".").map(Number),y=b.split(".").map(Number);
  for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;
}
/** Snapshot-level check only. Call validateContentPack for both snapshots first.
 * No storage write/migration is performed. Keep tombstones in all future versions.
 */
export function validatePackTransition(previousInput:unknown,nextInput:unknown):ValidationResult{
  const diagnostics:Diagnostic[]=[
    ...validateStructure(previousInput).map(d=>({...d,path:"/previous"+d.path})),
    ...validateStructure(nextInput).map(d=>({...d,path:"/next"+d.path}))
  ];
  if(diagnostics.length)return {ok:false,diagnostics};
  const previous=previousInput as ContentPack,next=nextInput as ContentPack;
  const fail=(code:string,path:string,message:string)=>diagnostics.push({severity:"error",code:"transition."+code,path,message});
  for(const k of ["packId","schemaVersion","locale","purpose"] as const)if(previous[k]!==next[k])fail("identity","/next/"+k,"Paketets identitet får inte ändras.");
  if(compareVersion(next.contentVersion,previous.contentVersion)<=0)fail("version","/next/contentVersion","Innehållsversionen måste öka.");
  if(previous.publishDate&&next.publishDate&&next.publishDate<previous.publishDate)fail("publishDate","/next/publishDate","Publiceringsdatum får inte gå bakåt.");
  if(previous.publicationStatus==="approved"&&next.publicationStatus!=="approved")fail("approval","/next/publicationStatus","Ett publicerat paket måste ersättas med ett nytt godkänt paket.");
  for(const [field,idKey,retiredKey] of specs){
    type Entity = {revision:number;[key:string]:any};
    const oldRecords=new Map<string,Entity>((previous[field] as Entity[]).map(r=>[r[idKey],r]));
    const newRecords=new Map<string,{r:Entity;i:number}>((next[field] as Entity[]).map((r,i)=>[r[idKey],{r,i}]));
    const oldRetired=new Set(previous.retiredIds[retiredKey]),newRetired=new Set(next.retiredIds[retiredKey]);
    const retiredPath="/next/retiredIds/"+retiredKey;
    // A tombstone is allowed for an ID previously retired or active, not an arbitrary new ID.
    for(const id of newRetired)if(!oldRetired.has(id)&&!oldRecords.has(id))fail("unknownRetired",retiredPath,"Pensionering utan föregående aktivt ID: "+id);
    for(const id of oldRetired)if(!newRetired.has(id))fail("lostTombstone",retiredPath,"Pensionerat ID försvann: "+id);
    for(const [id,{r,i}] of newRecords){
      const path=ptr("/next/"+field,i);
      if(oldRetired.has(id)||newRetired.has(id))fail("retiredReuse",path,"Pensionerat ID återanvänds: "+id);
      const old=oldRecords.get(id);
      if(!old)continue;
      if(r.revision<old.revision)fail("revisionBackwards",ptr(path,"revision"),"Revision får inte minska: "+id);
      if(canonical(r)!==canonical(old)&&r.revision<=old.revision)fail("revisionUnchanged",ptr(path,"revision"),"Ändrad post kräver ökad revision: "+id);
      if(field==="questions"&&r.conceptId!==old.conceptId)fail("questionMoved",ptr(path,"conceptId"),"Ändrat koncept kräver nytt fråge-ID.");
      if(field==="assets"&&r.sha256!==old.sha256)fail("assetBytesChanged",ptr(path,"sha256"),"Ändrade bildbytes kräver nytt bild-ID.");
    }
    for(const id of oldRecords.keys())if(!newRecords.has(id)&&!newRetired.has(id))fail("missingTombstone",retiredPath,"Borttagen post måste pensioneras: "+id);
  }
  return {ok:!diagnostics.length,diagnostics};
}
