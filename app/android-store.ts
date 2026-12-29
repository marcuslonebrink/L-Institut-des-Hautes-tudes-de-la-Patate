import { Capacitor, registerPlugin } from "@capacitor/core";
import { ACTIVE_SCOPE, OLD_SCOPE, NEW_SCOPE, equalScope, validateExpansionSnapshot, type ExpansionSnapshot, type ExpansionRequest } from "../core/study/expansion.ts";
import type { Catalog } from "../core/study/types.ts";
import { canonical } from "../core/content/schema-validator.ts";
import { assertHead, sameHead } from "../core/study/store.ts";
import type { LedgerHead, StorageAppend, StorageAppendResult, StoredLedger, StudyEventStore, StudyScope } from "../core/study/store.ts";
import { StudyError } from "../core/study/types.ts";

export interface NativeStudyBridge {
  inspectExpansion?(input: Record<string, never>): Promise<ExpansionSnapshot>;
  activateExpansion?(input: ExpansionRequest): Promise<LedgerHead>;
  open(input: { scope: StudyScope }): Promise<LedgerHead>;
  readHead(input: { scope: StudyScope }): Promise<LedgerHead>;
  read(input: { scope: StudyScope }): Promise<StoredLedger>;
  append(input: StorageAppend & { scope: StudyScope }): Promise<StorageAppendResult>;
}

const nativeBridge = registerPlugin<NativeStudyBridge>("PatateStudyStore");
const safeMessages: Record<string, string> = {
  "invalid-storage": "Den lokala studiehistoriken är ofullständig eller skadad. Den har inte nollställts.",
  "unsupported-storage": "Studiehistorikens lagringsversion stöds inte.",
  "storage-scope-mismatch": "Studiehistoriken tillhör en annan innehållsversion. Den bevaras tills en migrering finns.",
  "storage-conflict": "Historiken ändrades under uppgraderingen. Försök igen.",
  "storage-error": "Den lokala studiehistoriken kunde inte läsas eller sparas.",
};
function normalizeNativeError(error: unknown): StudyError {
  if (error instanceof StudyError) return error;
  const code = error && typeof error === "object" && "code" in error && typeof error.code === "string" &&
    Object.hasOwn(safeMessages, error.code) ? error.code : "storage-error";
  return new StudyError(code, safeMessages[code]);
}
async function nativeCall<T>(call: () => Promise<T>): Promise<T> {
  try { return await call(); } catch (error) { throw normalizeNativeError(error); }
}

/** The injected bridge is intentionally a test seam, not a production fallback.
 * Real app activation uses openAndroidStudyStore and refuses non-Android.
 * Every returned head is checked before the runtime can trust it.
 */
export async function connectStudyBridge(scopeInput: StudyScope, bridge: NativeStudyBridge): Promise<StudyEventStore> {
  const scope = structuredClone(scopeInput);
  const initial = await nativeCall(() => bridge.open({ scope: structuredClone(scope) }));
  assertHead(initial, scope);
  return Object.freeze({
    async readHead() {
      const head = await nativeCall(() => bridge.readHead({ scope: structuredClone(scope) }));
      assertHead(head, scope);
      return structuredClone(head);
    },
    async read() {
      const result = await nativeCall(() => bridge.read({ scope: structuredClone(scope) }));
      if (!result || !Array.isArray(result.events)) throw new StudyError("invalid-storage", safeMessages["invalid-storage"]);
      assertHead(result.head, scope);
      return structuredClone(result);
    },
    async append(input: StorageAppend) {
      assertHead(input.expected, scope);
      const result = await nativeCall(() => bridge.append({ ...structuredClone(input), scope: structuredClone(scope) }));
      if (!result || (result.kind !== "committed" && result.kind !== "conflict"))
        throw new StudyError("invalid-storage", "Ogiltig sparbekräftelse.");
      assertHead(result.head, scope);
      return structuredClone(result);
    },
  });
}

export async function connectExpandedStudyBridge(old:Catalog,middle:Catalog,next:Catalog,bridge:NativeStudyBridge):Promise<StudyEventStore>{
  try{return await connectStudyBridge(ACTIVE_SCOPE,bridge);}
  catch(e){if(!(e instanceof StudyError)||e.code!=="storage-scope-mismatch"||!bridge.inspectExpansion||!bridge.activateExpansion)throw e;}
  const snapshot=await nativeCall(()=>bridge.inspectExpansion!({}));
  const source=equalScope(snapshot.head,OLD_SCOPE)?old:equalScope(snapshot.head,NEW_SCOPE)?middle:null;
  if(!source)throw new StudyError("storage-scope-mismatch",safeMessages["storage-scope-mismatch"]);
  const request=validateExpansionSnapshot(source,next,snapshot,old);
  const updated=await nativeCall(()=>bridge.activateExpansion!(request));
  const expected={...request.expected,...ACTIVE_SCOPE};
  assertHead(updated,ACTIVE_SCOPE);
  if(!sameHead(updated,expected))throw new StudyError("invalid-storage","Ogiltig uppgraderingsbekräftelse.");
  const store=await connectStudyBridge(ACTIVE_SCOPE,bridge);
  const after=await store.read();
  if(!sameHead(after.head,expected)||canonical(after.events)!==canonical(snapshot.events))
    throw new StudyError("invalid-storage","Historiken kunde inte verifieras efter uppgraderingen.");
  return store;
}

export async function openAndroidStudyStore(scope: StudyScope, expansion?:{old:Catalog;middle:Catalog;next:Catalog}): Promise<StudyEventStore> {
  if (Capacitor.getPlatform() !== "android" || !Capacitor.isPluginAvailable("PatateStudyStore")) {
    throw new StudyError("storage-unavailable", "Beständig studielagring kräver Androidversionen.");
  }
  return expansion ? connectExpandedStudyBridge(expansion.old,expansion.middle,expansion.next,nativeBridge) : connectStudyBridge(scope, nativeBridge);
}
