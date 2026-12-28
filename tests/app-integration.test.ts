import test from "node:test";
import assert from "node:assert/strict";
import { localStudyDay, studyTime } from "../app/study-clock.ts";
import { connectStudyBridge, type NativeStudyBridge } from "../app/android-store.ts";
import { StudyError } from "../core/study/types.ts";
import type { LedgerHead, StorageAppend } from "../core/study/store.ts";

test("local day respects Stockholm midnight and daylight saving", () => {
  const old = process.env.TZ;
  process.env.TZ = "Europe/Stockholm";
  try {
    assert.equal(localStudyDay(Date.UTC(2026, 11, 28, 22, 59)), "2026-12-28");
    assert.equal(localStudyDay(Date.UTC(2026, 11, 28, 23, 0)), "2026-12-29");
    assert.equal(localStudyDay(Date.UTC(2026, 6, 1, 21, 59)), "2026-07-01");
    assert.equal(localStudyDay(Date.UTC(2026, 6, 1, 22, 0)), "2026-07-02");
    const now = Date.UTC(2026, 6, 1, 22, 0);
    assert.deepEqual(studyTime(now), { nowMs: now, logicalStudyDay: "2026-07-02" });
  } finally { if (old === undefined) delete process.env.TZ; else process.env.TZ = old; }
});
const scope = { packId: "pack.fixture", contentVersion: "0.1.0" };
const head: LedgerHead = { ...scope, count: 0, lastEventId: null };
const bridge = (extra: Partial<NativeStudyBridge> = {}): NativeStudyBridge => ({
  async open() { return head; },
  async readHead() { return head; },
  async read() { return { head, events: [] }; },
  async append() { return { kind: "conflict", head }; },
  ...extra,
});
const code = (expected: string) => (error: unknown) => error instanceof StudyError && error.code === expected;

test("bridge refuses wrong scope and unsafe head identity instead of opening empty storage", async () => {
  await assert.rejects(connectStudyBridge(scope, bridge({ async open() { return { ...head, contentVersion: "9.0.0" }; } })), code("storage-scope-mismatch"));
  await assert.rejects(connectStudyBridge(scope, bridge({ async open() { return { ...head, count: 1 }; } })), code("invalid-storage"));
});
test("bridge sanitizes native errors and preserves explicit scope mismatch", async () => {
  await assert.rejects(connectStudyBridge(scope, bridge({ async open() { throw { code: "storage-scope-mismatch", message: "/private/path" }; } })),
    error => code("storage-scope-mismatch")(error) && !(error as Error).message.includes("/private/path"));
  await assert.rejects(connectStudyBridge(scope, bridge({ async open() { throw new Error("/private/path"); } })),
    error => code("storage-error")(error) && !(error as Error).message.includes("/private/path"));
});
test("bridge validates read and append acknowledgements and clones returned objects", async () => {
  const store = await connectStudyBridge(scope, bridge());
  const copy = await store.readHead(); copy.count = 999;
  assert.equal((await store.readHead()).count, 0);
  const malformed = await connectStudyBridge(scope, bridge({ async read() { return { head: { ...head, count: -1 }, events: [] }; } }));
  await assert.rejects(malformed.read(), code("invalid-storage"));
  // This invalid fake event never reaches a real SQLite adapter.
  const input = { expected: head, event: {} } as StorageAppend;
  const wrongAck = await connectStudyBridge(scope, bridge({ async append() { return { kind: "committed", head: { ...head, packId: "pack.other" } }; } }));
  await assert.rejects(wrongAck.append(input), code("storage-scope-mismatch"));
});
