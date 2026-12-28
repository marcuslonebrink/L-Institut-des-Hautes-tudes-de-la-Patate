/** Node 24 reference adapter for real transaction/reopen tests.
 * Not bundled into Android/web; the mobile adapter must implement the
 * same transaction contract. No automatic data migrations. */
import { DatabaseSync } from "node:sqlite";
import { validEntityId, validId, validVersion } from "../study/clock.ts";
import { afterAppend, assertHead, sameHead } from "../study/store.ts";
import type { LedgerHead, StorageAppend, StudyEventStore, StudyScope } from "../study/store.ts";
import { StudyError } from "../study/types.ts";
import type { ReviewEvent } from "../study/types.ts";

export function openNodeSqliteStore(path:string,suppliedScope:StudyScope):StudyEventStore&{close():void}{
  const scope=structuredClone(suppliedScope);
  if(!validEntityId(scope.packId,"pack")||!validVersion(scope.contentVersion))throw new StudyError("invalid-storage","Ogiltig lagringsidentitet.");
  const db=new DatabaseSync(path);
  const transaction=<T>(write:boolean,fn:()=>T):T=>{
    db.exec(write?"BEGIN IMMEDIATE":"BEGIN");
    try{const r=fn();db.exec("COMMIT");return r;}
    catch(e){try{db.exec("ROLLBACK");}catch{/* outcome may be unknown */}throw e;}
  };
  try{
    db.exec("PRAGMA busy_timeout=5000; PRAGMA synchronous=FULL;");
    transaction(true,()=>{
      db.exec(`CREATE TABLE IF NOT EXISTS study_scope (
        singleton INTEGER PRIMARY KEY CHECK(singleton=1), schema_version INTEGER NOT NULL,
        pack_id TEXT NOT NULL, content_version TEXT NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS study_event (
        sequence INTEGER PRIMARY KEY CHECK(sequence>0),
        event_id TEXT NOT NULL UNIQUE,
        presentation_id TEXT NOT NULL UNIQUE,
        body TEXT NOT NULL
      ) STRICT;`);
      const meta=db.prepare("SELECT schema_version,pack_id,content_version FROM study_scope WHERE singleton=1").get();
      if(!meta){
        // Never attach existing rows without metadata to a new catalog.
        if(db.prepare("SELECT sequence FROM study_event LIMIT 1").get())throw new StudyError("invalid-storage","Logg saknar katalogidentitet.");
        db.prepare("INSERT INTO study_scope VALUES(1,1,?,?)").run(scope.packId,scope.contentVersion);
      }else if(meta.schema_version!==1)throw new StudyError("unsupported-storage","Okänd lagringsversion.");
      else if(meta.pack_id!==scope.packId||meta.content_version!==scope.contentVersion)throw new StudyError("storage-scope-mismatch","Befintlig logg kräver uttrycklig migrering.");
    });
  }catch(e){db.close();throw e;}
  function head():LedgerHead{
    const meta=db.prepare("SELECT schema_version,pack_id,content_version FROM study_scope WHERE singleton=1").get();
    if(!meta||meta.schema_version!==1)throw new StudyError("invalid-storage","Loggens metadata kan inte läsas.");
    const last=db.prepare("SELECT sequence,event_id FROM study_event ORDER BY sequence DESC LIMIT 1").get();
    const h={packId:meta.pack_id as string,contentVersion:meta.content_version as string,count:last?Number(last.sequence):0,lastEventId:last?last.event_id as string:null};
    assertHead(h,scope);return h;
  }
  return {
    async readHead(){return transaction(false,head);},
    async read(){
      return transaction(false,()=>{
        const h=head(),rows=db.prepare("SELECT sequence,event_id,presentation_id,body FROM study_event ORDER BY sequence").all();
        const events=rows.map(row=>{
          const e=JSON.parse(row.body as string) as ReviewEvent;
          if(!e||e.sequence!==row.sequence||e.eventId!==row.event_id||e.presentationId!==row.presentation_id)throw new StudyError("invalid-storage","Loggens radidentitet stämmer inte.");
          return e;
        });
        return {head:h,events};
      });
    },
    async append(input:StorageAppend){
      const {expected,event}=structuredClone(input);
      return transaction(true,()=>{
        const current=head();
        if(!sameHead(current,expected))return {kind:"conflict" as const,head:current};
        if(event.sequence!==current.count+1||event.packId!==scope.packId||event.contentVersion!==scope.contentVersion||
          !validId(event.eventId)||typeof event.presentationId!=="string")throw new StudyError("invalid-storage","Ogiltig appendidentitet.");
        // Unique constraints are the final arbiter inside BEGIN IMMEDIATE.
        db.prepare("INSERT INTO study_event(sequence,event_id,presentation_id,body) VALUES(?,?,?,?)").run(event.sequence,event.eventId,event.presentationId,JSON.stringify(event));
        return {kind:"committed" as const,head:afterAppend(current,event)};
      });
    },
    close(){db.close();}
  };
}
