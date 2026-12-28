import { validEntityId, validId, validVersion } from "./clock.ts";
import { StudyError } from "./types.ts";
import type { ReviewEvent } from "./types.ts";
export type StudyScope={packId:string;contentVersion:string};
export type LedgerHead=StudyScope&{count:number;lastEventId:string|null};
export type StoredLedger={head:LedgerHead;events:readonly ReviewEvent[]};
export type StorageAppend={expected:LedgerHead;event:ReviewEvent};
export type StorageAppendResult={kind:"committed"|"conflict";head:LedgerHead};

/** Trusted local adapter contract; do not mutate/delete/replace ledger rows
 * outside a separately implemented, exclusive, validated migration.
 * read() is one consistent snapshot; append() is a single transaction with
 * scope + head CAS and unique sequence, eventId, presentationId. Resolve
 * committed only after transaction success. Throw if outcome is uncertain.
 * A scope mismatch must fail, not create an empty ledger or reset history. */
export interface StudyEventStore{
  readHead():Promise<LedgerHead>;
  read():Promise<StoredLedger>;
  append(input:StorageAppend):Promise<StorageAppendResult>;
}
export function sameHead(a:LedgerHead,b:LedgerHead){
  return a.packId===b.packId&&a.contentVersion===b.contentVersion&&a.count===b.count&&a.lastEventId===b.lastEventId;
}
export function assertHead(h:LedgerHead,scope:StudyScope){
  if(!h||!validEntityId(h.packId,"pack")||!validVersion(h.contentVersion)||!Number.isSafeInteger(h.count)||h.count<0||
    (h.count===0?h.lastEventId!==null:!validId(h.lastEventId)))throw new StudyError("invalid-storage","Ogiltigt logghuvud.");
  if(h.packId!==scope.packId||h.contentVersion!==scope.contentVersion)throw new StudyError("storage-scope-mismatch","Loggens aktiva innehållsversion skiljer sig. Ingen automatisk migrering eller nollställning.");
}
export function afterAppend(head:LedgerHead,event:ReviewEvent):LedgerHead{
  return {packId:head.packId,contentVersion:head.contentVersion,count:event.sequence,lastEventId:event.eventId};
}
