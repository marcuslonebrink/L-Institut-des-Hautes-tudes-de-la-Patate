import { canonical } from "../content/schema-validator.ts";
import type { AssetReader } from "../content/types.ts";
import { makeStudyCatalog } from "./catalog.ts";
import { revisionCatalog } from "./revision-bank.ts";
import type { VerifiedRevisionBank } from "./revision-bank.ts";
import { isRevisionTarget } from "./revision-scope.ts";
import { createStudyReplayCursor } from "./ledger.ts";
import { describeStudyProgress } from "./progress.ts";
import { describeDetailedStudyProgress } from "./detail-progress.ts";
import { DEFAULT_STUDY_SETTINGS, nextWithProjection, prepareAnswer } from "./session.ts";
import { afterAppend, assertHead, sameHead } from "./store.ts";
import type { LedgerHead, StudyEventStore } from "./store.ts";
import { StudyError } from "./types.ts";
import type { AnswerInput, AnswerResult, Catalog, ReviewEvent, StudySettings } from "./types.ts";

/** App-facing serialized runtime. The catalog is validated and privately
 * owned; no externally mutable ledger/projection is trusted. Only durable
 * acknowledgements advance the cursor. History is still the source of truth.
 * A store can be shared by runtimes: CAS protects the actual append even
 * after a racing readHead. This is not a storage implementation. */
export async function openStudyRuntime(input:unknown,options:{store:StudyEventStore;mode?:"fixture"|"release";readAsset?:AssetReader}){
  const catalog=await makeStudyCatalog(input,{mode:options.mode??"release",readAsset:options.readAsset});
  if(isRevisionTarget(catalog))throw new StudyError("invalid-revision-bank","Slutbanken kräver verifierat revisionsunderlag.");
  return runtimeForCatalog(catalog,options.store);
}
export async function openRevisionStudyRuntime(bank:VerifiedRevisionBank,store:StudyEventStore){
  // Fresh privately owned catalog on every open; same verified policy.
  return runtimeForCatalog(revisionCatalog(bank),store);
}
async function runtimeForCatalog(catalog:Catalog,store:StudyEventStore){
  const scope={packId:catalog.packId,contentVersion:catalog.contentVersion};
  let cursor=createStudyReplayCursor(catalog),events:ReviewEvent[]=[],head:LedgerHead|null=null;
  let tail:Promise<unknown>=Promise.resolve();
  function serial<T>(fn:()=>Promise<T>):Promise<T>{
    const run=tail.then(fn,fn);tail=run.then(()=>undefined,()=>undefined);return run;
  }
  async function reload(){
    head=null;
    const saved=await store.read();
    assertHead(saved.head,scope);
    if(!Array.isArray(saved.events)||saved.events.length!==saved.head.count||
      (saved.events.at(-1)?.eventId??null)!==saved.head.lastEventId)throw new StudyError("invalid-storage","Loggens innehåll matchar inte logghuvudet.");
    const verified=structuredClone(saved.events) as ReviewEvent[],next=createStudyReplayCursor(catalog);
    if(verified.length<events.length||events.some((e,i)=>canonical(e)!==canonical(verified[i])))throw new StudyError("invalid-storage","Tidigare verifierad historik har ändrats eller försvunnit.");
    for(const e of verified)next.append(e);
    events=verified;cursor=next;head=structuredClone(saved.head);
  }
  async function sync(){
    if(head===null){await reload();return;}
    const current=await store.readHead();assertHead(current,scope);
    if(!sameHead(current,head))await reload();
  }
  await reload();
  function plan(input:{sessionId:string;nowMs:number;logicalStudyDay:string;settings?:StudySettings}){
    const args=structuredClone(input);
    return serial(async()=>{
      await sync();return nextWithProjection(catalog,events,cursor.snapshot(),args.sessionId,args.nowMs,args.logicalStudyDay,args.settings??DEFAULT_STUDY_SETTINGS);
    });
  }
  function submit(input:AnswerInput):Promise<Omit<AnswerResult,"events">>{
    const args=structuredClone(input);
    return serial(async()=>{
      await sync();
      const projection=cursor.snapshot(),prepared=prepareAnswer(catalog,events,projection,args);
      if(prepared.status==="already-recorded")return {...prepared,projection};
      const expected=structuredClone(head!);
      let result;
      try{result=await store.append({expected:structuredClone(expected),event:structuredClone(prepared.event)});}
      catch{
        // May have committed just before losing acknowledgement. Never
        // advance a speculative cursor or tell the UI to create a new reply.
        head=null;throw new StudyError("storage-outcome-unknown","Sparstatus är okänd. Läs om historiken och försök samma svar igen.");
      }
      if(result?.kind==="conflict"){
        head=null;throw new StudyError("storage-conflict","Historiken har ändrats. Läs om eller försök samma svar igen.");
      }
      try{
        const wanted=afterAppend(expected,prepared.event);
        if(result?.kind!=="committed"||!sameHead(result.head,wanted))throw Error("Invalid acknowledgement");
        cursor.append(prepared.event);events.push(structuredClone(prepared.event));head=wanted;
      }catch{
        head=null;throw new StudyError("storage-outcome-unknown","Sparstatus måste kontrolleras mot historiken.");
      }
      return {...prepared,projection:cursor.snapshot()};
    });
  }
  function progress(nowMs:number,logicalStudyDay:string){
    return serial(async()=>{await sync();return describeStudyProgress(catalog,cursor.snapshot(),nowMs,logicalStudyDay);});
  }
  function detailedProgress(nowMs:number,logicalStudyDay:string){
    return serial(async()=>{await sync();return describeDetailedStudyProgress(catalog,cursor.snapshot(),events,nowMs,logicalStudyDay);});
  }
  function snapshot(){return serial(async()=>{await sync();return cursor.snapshot();});}
  return Object.freeze({plan,submit,progress,detailedProgress,snapshot});
}
