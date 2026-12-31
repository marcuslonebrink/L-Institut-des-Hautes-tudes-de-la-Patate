/**
 * Real Android/WebView end-to-end verification for a disposable CI AVD only.
 * CDP drives DOM controls in the actual installed app; no bridge, clock,
 * assets, JS application code or network responses replaced. No export.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";
import { makeStudyCatalog, projectStudy } from "../../core/study/index.ts";

const app = "se.institutpatate.app";
const serial = process.env.ANDROID_SERIAL;
assert.equal(process.env.GITHUB_ACTIONS, "true", "Only run in GitHub CI");
assert.equal(process.env.RUNNER_ENVIRONMENT, "github-hosted", "Only a disposable hosted runner");
assert.equal(process.env.PATATE_DISPOSABLE_EMULATOR, "1");
assert.match(serial ?? "", /^emulator-[0-9]+$/);
const adb = (...args) => execFileSync("adb", ["-s", serial, ...args], { timeout: 45_000, maxBuffer: 8 * 1024 * 1024 });
const shell = (...args) => adb("shell", ...args).toString().trim();
assert.equal(shell("getprop", "ro.kernel.qemu"), "1");
assert.equal(shell("settings", "get", "global", "airplane_mode_on"), "1");
assert.equal(shell("settings", "get", "global", "wifi_on"), "0");

const mode=process.argv[2]??"sequential";
assert.ok(["fresh","direct","sequential","revision"].includes(mode));
let dir = new URL((mode==="fresh"||mode==="revision")?"../../content/candidates/gastronomy-core-0.3.0/":"../../content/packs/gastronomy-core/", import.meta.url);
let pack = JSON.parse(await readFile(new URL("pack.json", dir), "utf8"));
let catalog = await makeStudyCatalog(pack, { mode: "release", readAsset: p => readFile(new URL(p, dir)) });
const matches = (fn, name) => {
  if (!fn) throw new Error("Missing " + name);
  return fn;
};
async function poll(action, accept, label, timeout = 30_000) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try {
      const result = await action();
      if (accept(result)) return result;
    } catch (e) { last = e; }
    await sleep(120);
  }
  throw new Error("Timed out: " + label, last ? { cause: last } : undefined);
}
async function verifyOffline() {
  // mobile_data is a remembered preference, not the current radio state;
  // Android may leave it set while airplane mode disconnects cellular.
  await poll(() => ({
    airplane: shell("settings", "get", "global", "airplane_mode_on"),
    wifi: shell("settings", "get", "global", "wifi_on"),
    defaultNetwork: shell("dumpsys", "connectivity").match(/Active default network:\s*(\S+)/i)?.[1]?.toLowerCase(),
  }), x => x.airplane === "1" && x.wifi === "0" && ["none", "null"].includes(x.defaultNetwork), "no active Android default network", 45_000);
}

class CDP {
  constructor(socket) {
    this.socket = socket;
    this.id = 0;
    this.pending = new Map();
    socket.addEventListener("message", e => {
      const v = JSON.parse(e.data);
      const req = this.pending.get(v.id);
      if (req) {
        this.pending.delete(v.id);
        clearTimeout(req.timer);
        if (v.error) req.reject(new Error("CDP rejected " + req.method));
        else req.resolve(v.result);
      }
    });
    socket.addEventListener("close", () => {
      for (const req of this.pending.values()) {
        clearTimeout(req.timer); req.reject(new Error("WebView disconnected"));
      }
      this.pending.clear();
    });
  }
  static async connect(url) {
    const ws = new WebSocket(url);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { ws.close(); reject(new Error("CDP connect timeout")); }, 10_000);
      ws.addEventListener("open", () => { clearTimeout(timer); resolve(); }, { once: true });
      ws.addEventListener("error", () => { clearTimeout(timer); reject(new Error("CDP connect failed")); }, { once: true });
    });
    return new CDP(ws);
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      const timer = setTimeout(() => { this.pending.delete(id); reject(new Error("CDP timeout: " + method)); }, 15_000);
      this.pending.set(id, { resolve, reject, timer, method });
      this.socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async evaluate(fn, arg) {
    const result = await this.send("Runtime.evaluate", {
      expression: `(${fn.toString()})(${JSON.stringify(arg ?? null)})`,
      returnByValue: true, awaitPromise: true,
    });
    if (result.exceptionDetails) throw new Error("WebView evaluation exception");
    return result.result.value;
  }
  close() { this.socket.close(); }
}

let cdp, port;
function detach() {
  cdp?.close(); cdp = undefined;
  if (port) { adb("forward", "--remove", "tcp:" + port); port = undefined; }
}
async function launch() {
  shell("am", "start", "-W", "-n", app + "/.MainActivity");
  const pid = await poll(() => shell("pidof", app), x => /^\d+$/.test(x), "app process");
  port = adb("forward", "tcp:0", "localabstract:webview_devtools_remote_" + pid).toString().trim();
  assert.match(port, /^\d+$/);
  const target = await poll(async () => {
    const res = await fetch("http://127.0.0.1:" + port + "/json/list", { signal: AbortSignal.timeout(2000) });
    return (await res.json()).find(t => t.type === "page" && t.url.startsWith("https://localhost") && t.webSocketDebuggerUrl);
  }, Boolean, "installed app WebView", 60_000);
  // Only connect through the ADB-forwarded loopback port, and never an
  // arbitrary target URL that may appear in the system's browser.
  const endpoint = new URL(target.webSocketDebuggerUrl);
  assert.equal(endpoint.protocol, "ws:");
  assert.match(endpoint.pathname, /^\/devtools\/page\//);
  cdp = await CDP.connect("ws://127.0.0.1:" + port + endpoint.pathname);
  assert.equal(await cdp.evaluate(() => location.origin), "https://localhost");
  await poll(() => cdp.evaluate(() => window.Capacitor?.getPlatform?.()), v => v === "android", "native platform");
  await poll(() => cdp.evaluate(() => window.Capacitor?.isPluginAvailable?.("PatateStudyStore")), v => v === true, "native study plugin");
}
async function stop() {
  detach();
  shell("am", "force-stop", app);
  // No use of pm clear or deletion at any point in the test.
  await poll(() => {
    try { return shell("pidof", app); } catch { return ""; }
  }, x => x === "", "force-stopped process");
}

function state() {
  const form = document.querySelector("form");
  const img = document.querySelector(".question-image img");
  const text = sel => document.querySelector(sel)?.textContent?.trim() ?? "";
  const buttons = Array.from(document.querySelectorAll("button")).map(b => ({ text: b.textContent.trim(), enabled: !b.disabled }));
  return {
    prompt: text("h2.question-title"),
    radios: form ? Array.from(form.querySelectorAll("input[type=radio]")).map(r => ({
      text: r.closest("label")?.querySelector(".option-text")?.textContent?.trim(),
      selected: r.checked, enabled: !r.disabled && !r.closest("fieldset")?.disabled,
    })) : [],
    image: img ? { alt: img.alt, loaded: img.complete && img.naturalWidth > 0 } : null,
    description: text(".question-image figcaption > span:first-child") || text(".question-image figcaption"),
    feedback: text(".feedback h3"), saved: text(".saved"),
    rationale: document.querySelector(".feedback > p")?.textContent?.trim() ?? "",
    summary: text(".summary-score"), count: text(".session-count"),
    history: [...document.querySelectorAll(".study-stats > div")].find(x => x.querySelector("dt")?.textContent === "Besvarade frågor")?.querySelector("dd")?.textContent ?? null,
    buttons, alert: text('[role="alert"]'),
    overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > document.documentElement.clientWidth + 1,
    secure: window.isSecureContext,
  };
}
const get = () => cdp.evaluate(state);
async function expectState(predicate, label) { return poll(get, predicate, label, 45_000); }
async function button(name) {
  await expectState(s => s.buttons.some(b => b.text === name && b.enabled), "enabled button " + name);
  assert.equal(await cdp.evaluate(name => {
    const button = [...document.querySelectorAll("button")].find(b => b.textContent.trim() === name && !b.disabled);
    if (!button) return false;
    button.click(); return true;
  }, name), true);
}
async function home(count) {
  const s = await expectState(x => x.history === String(count) && x.buttons.some(b => /^(Börja|Fortsätt) träna$/.test(b.text) && b.enabled), "home with " + count + " answers");
  assert.equal(s.secure, true);
  assert.equal(s.overflow, false);
  assert.equal(s.alert, "");
  return s;
}
async function start(count) {
  const s = await home(count);
  await button(s.buttons.find(b => /^(Börja|Fortsätt) träna$/.test(b.text)).text);
}
const images = new Set();
async function choose(correct = true) {
  const s = await expectState(x => x.radios.length === 4 && x.radios.every(r => r.enabled) && (!x.image || x.image.loaded), "ready question");
  assert.equal(s.overflow, false);
  assert.equal(s.feedback, "");
  assert.equal(s.description, "");
  assert.ok(s.radios.every(r => !r.selected));
  assert.ok(s.buttons.some(b => b.text === "Bekräfta svar" && !b.enabled));
  const q = matches(pack.questions.find(q => q.prompt === s.prompt && (
    q.assetId ? pack.assets.find(a => a.assetId === q.assetId).neutralAltText === s.image?.alt : !s.image)), "question");
  if (q.assetId) images.add(q.assetId);
  const option = matches(q.options.find(o => (o.optionId === q.correctOptionId) === correct), "option");
  assert.equal(await cdp.evaluate(text => {
    const input = [...document.querySelectorAll("form input[type=radio]")].find(r => r.closest("label")?.querySelector(".option-text")?.textContent.trim() === text);
    if (!input || input.disabled) return false;
    input.click(); return true;
  }, option.text), true);
  await expectState(x => x.radios.some(r => r.selected && r.text === option.text) && x.buttons.some(b => b.text === "Bekräfta svar" && b.enabled), "selection");
  return q;
}
async function answer(correct, duplicate = false) {
  const q = await choose(correct);
  if (duplicate) {
    // Two submit events in the same JS turn; the native bridge is real.
    await cdp.evaluate(() => { const f = document.querySelector("form"); f.requestSubmit(); f.requestSubmit(); });
  } else await button("Bekräfta svar");
  const s = await expectState(x => x.saved === "Svaret är sparat." && x.feedback === (correct ? "Rätt svar." : "Inte riktigt."), "confirmed feedback");
  assert.equal(s.rationale, q.rationale);
  if (q.assetId) {
    assert.equal(s.description, pack.assets.find(a => a.assetId === q.assetId).postAnswerDescription);
  }
}

let rawInitial = null, rawPrefix = null, rawMiddle = null, rawRevision = null;
async function databaseSnapshot(expected) {
  // Called only while the brand-new test app is force-stopped. Read only the
  // actual test ledger through run-as, in memory/temp folder; no upload.
  const tmp = await mkdtemp(join(tmpdir(), "patate-ci-ledger-"));
  try {
    const file = join(tmp, "ledger.db");
    const bytes = adb("exec-out", "run-as", app, "cat", "databases/patate-study-v1.db");
    await writeFile(file, bytes);
    const db = new DatabaseSync(file, { readOnly: true });
    try {
      assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check, "ok");
      const rows = db.prepare("SELECT sequence,event_id,presentation_id,body FROM study_event ORDER BY sequence").all();
      assert.equal(rows.length, expected);
      assert.equal(db.prepare("SELECT content_version FROM study_scope").get().content_version,pack.contentVersion);
      if(expected===2 && !rawInitial)rawInitial=rows;
      if(expected>=2 && rawInitial)assert.deepEqual(rows.slice(0,2),rawInitial);
      if(expected===72 && !rawPrefix)rawPrefix=rows;
      if(expected>=72 && rawPrefix)assert.deepEqual(rows.slice(0,72),rawPrefix);
      if(expected===73 && pack.contentVersion==="0.2.0" && !rawMiddle)rawMiddle=rows;
      if(expected>=73 && rawMiddle)assert.deepEqual(rows.slice(0,73),rawMiddle);
      if(mode==="revision"&&expected===75&&!rawRevision)rawRevision=rows;
      if(rawRevision)assert.deepEqual(rows.slice(0,75),rawRevision);
      rows.forEach((r, i) => assert.equal(r.sequence, i + 1));
      assert.equal(new Set(rows.map(r => r.event_id)).size, expected);
      assert.equal(new Set(rows.map(r => r.presentation_id)).size, expected);
      const events = rows.map(r => {
        const e = JSON.parse(r.body);
        assert.equal(e.eventId, r.event_id); assert.equal(e.presentationId, r.presentation_id);
        return e;
      });
      // Validate every real Android-created event using the same domain reducer.
      projectStudy(catalog, events);
      return events;
    } finally { db.close(); }
  } finally { await rm(tmp, { recursive: true, force: true }); }
}

try {
  await verifyOffline();
  if(mode==="revision"){
    await stop();
    const prefix=await databaseSnapshot(75);
    const uid=shell("dumpsys","package",app).match(/(?:userId|appId)=(\d+)/)?.[1];
    assert.ok(uid);
    adb("install","-r",process.env.PATATE_REVISION_DEBUG_APK);
    assert.match(shell("dumpsys","package",app),/versionCode=10\b/);
    assert.equal(shell("dumpsys","package",app).match(/(?:userId|appId)=(\d+)/)?.[1],uid);
    const {readEvidenceInputs,snapshotDir}=await import("../../scripts/verify-evidence-manifest.ts");
    const {verifyRevisionBank,revisionCatalog,revisionTargetPack}=await import("../../core/study/revision-bank.ts");
    const {manifestBytes,bytes}=await readEvidenceInputs();
    const bank=await verifyRevisionBank({manifestBytes,snapshots:bytes,readAsset:p=>readFile(new URL(p,snapshotDir("0.9.9")))});
    catalog=revisionCatalog(bank);pack=revisionTargetPack(bank);
    await launch();await home(75);await stop();
    assert.deepEqual(await databaseSnapshot(75),prefix);
    await launch();await start(75);await answer(true);
    await button("Avsluta passet");await button("Till startsidan");await home(76);await stop();
    const latest=await databaseSnapshot(76);
    assert.deepEqual(latest.slice(0,75),prefix);
    assert.equal(latest[75].contentVersion,"0.9.9");
    await launch();await home(76);await stop();
    assert.deepEqual(await databaseSnapshot(76),latest);
    await verifyOffline();
    console.log("PASS: actual offline revision upgrade code 9 -> 10, same UID, raw 75-event prefix, new answer and restart.");
  }else{
  await launch();
  await home(0);
  await button("Starta kunskapskontroll");
  await expectState(s => s.buttons.some(b => b.text === "Kontrollera igen" && b.enabled), "no premature control");
  await button("Avsluta passet"); await button("Till startsidan");
  await start(0);
  await answer(true, true);
  await button("Nästa fråga");
  await answer(false);
  await button("Nästa fråga");
  await choose(true); // unconfirmed choice must not become a persisted event
  await stop();
  const prefix = await databaseSnapshot(2);
  assert.deepEqual(prefix.map(e => e.correct), [true, false]);
  console.log("PASS: actual Android SQLite: 2 distinct events, duplicated submit guarded, unconfirmed selection absent after force-stop.");

  if(mode==="fresh"){
    assert.match(shell("dumpsys","package",app),/versionCode=9\b/);
    assert.ok(prefix.every(e=>e.contentVersion==="0.3.0"));
    await launch();await home(2);await stop();
    assert.deepEqual(await databaseSnapshot(2),prefix);await verifyOffline();
    console.log("PASS: pristine candidate install, two genuine answers in active bank, restart offline, exact ledger.");
  }else if(mode==="direct"){
    const beforeInfo=shell("dumpsys","package",app);
    assert.match(beforeInfo,/versionCode=7\b/);
    const uid=info=>info.match(/(?:userId|appId)=(\d+)/)?.[1];
    const candidate=process.env.PATATE_CI_DEBUG_APK;
    assert.ok(candidate?.startsWith(process.env.RUNNER_TEMP+"/"));
    assert.match(adb("install","-r",candidate).toString(),/Success/);
    const updatedInfo=shell("dumpsys","package",app);
    assert.match(updatedInfo,/versionCode=9\b/);
    assert.match(uid(beforeInfo)??"",/^\d+$/);
    assert.equal(uid(beforeInfo),uid(updatedInfo));
    assert.deepEqual(await databaseSnapshot(2),prefix);
    const oldProjection=projectStudy(catalog,prefix);
    await launch();await home(2);
    dir=new URL("../../content/candidates/gastronomy-core-0.3.0/",import.meta.url);
    pack=JSON.parse(await readFile(new URL("pack.json",dir),"utf8"));
    catalog=await makeStudyCatalog(pack,{mode:"release",readAsset:p=>readFile(new URL(p,dir))});
    const projected=projectStudy(catalog,prefix);
    for(const [id,value] of Object.entries(oldProjection.questions))assert.deepEqual(projected.questions[id],value);
    for(const [id,value] of Object.entries(oldProjection.concepts))assert.deepEqual(projected.concepts[id],value);
    await stop();assert.deepEqual(await databaseSnapshot(2),prefix);
    await launch();await start(2);await answer(true);await stop();
    const updated=await databaseSnapshot(3);
    assert.deepEqual(updated.slice(0,2),prefix);
    assert.equal(updated[2].contentVersion,"0.3.0");
    await launch();await home(3);await stop();await verifyOffline();
    console.log("PASS: direct Android upgrade 7 -> 9, same UID, exact two-event pilot history and new active answer after offline restart.");
  }else{
  await launch();
  await start(2);
  const begin = Date.now();
  for (let i = 0; i < 70; i++) {
    await answer(true);
    if (i !== 69) await button("Nästa fråga");
  }
  assert.equal((await get()).count, "70 besvarade frågor");
  assert.equal(images.size, 2);
  await button("Avsluta passet");
  await expectState(s => s.summary === "70 / 70", "70 answer voluntary summary");
  await button("Till startsidan");
  await home(72);
  await stop();
  let after = await databaseSnapshot(72);
  assert.deepEqual(after.slice(0, 2), prefix);
  assert.ok(after.slice(2).every(e => e.correct));
  console.log("PASS: 70 consecutive offline answers, both local illustrations, voluntary summary, 72 persisted events, prefix unchanged and all events replayed.");
  console.log("70-answer UI automation elapsed ms:", Date.now() - begin);

  await launch(); await home(72); await stop();
  // Reboot the actual Android guest, not merely a WebView reload.
  const previousBoot = shell("cat", "/proc/sys/kernel/random/boot_id");
  assert.match(previousBoot, /^[0-9a-f-]{36}$/);
  adb("reboot");
  await poll(() => ({
    boot: shell("cat", "/proc/sys/kernel/random/boot_id"),
    done: shell("getprop", "sys.boot_completed"),
  }), x => x.done === "1" && /^[0-9a-f-]{36}$/.test(x.boot) && x.boot !== previousBoot, "Android reboot", 180_000);
  await verifyOffline();
  shell("input", "keyevent", "82");
  await launch(); await home(72); await stop();
  assert.deepEqual(await databaseSnapshot(72), after);
  console.log("PASS: true Android guest reboot, still offline, identical committed history.");
  // The installed old version has a real, nonempty ledger. Upgrade in place;
  // no uninstall, data reset, backup/restore or content change.
  const packageInfo = () => shell("dumpsys", "package", app);
  const uid = info => info.match(/(?:userId|appId)=(\d+)/)?.[1];
  const version = info => Number(info.match(/versionCode=(\d+)/)?.[1]);
  const beforeInfo = packageInfo();
  assert.equal(version(beforeInfo), 7);
  assert.match(uid(beforeInfo) ?? "", /^\d+$/);
  const middleApk=process.env.PATATE_MIDDLE_APK;
  assert.ok(middleApk?.startsWith(process.env.RUNNER_TEMP+"/"));
  assert.match(adb("install","-r",middleApk).toString(),/Success/);
  const midInfo=packageInfo();
  assert.equal(version(midInfo),8);
  assert.equal(uid(midInfo),uid(beforeInfo));
  assert.deepEqual(await databaseSnapshot(72),after);
  await verifyOffline();
  await launch();await home(72);
  const priorProjection=projectStudy(catalog,after);
  dir=new URL("../../content/candidates/gastronomy-core-0.2.0/",import.meta.url);
  pack=JSON.parse(await readFile(new URL("pack.json",dir),"utf8"));
  catalog=await makeStudyCatalog(pack,{mode:"release",readAsset:p=>readFile(new URL(p,dir))});
  const midProjection=projectStudy(catalog,after);
  for(const [id,value] of Object.entries(priorProjection.concepts))assert.deepEqual(midProjection.concepts[id],value);
  for(const [id,value] of Object.entries(priorProjection.questions))assert.deepEqual(midProjection.questions[id],value);
  await stop();assert.deepEqual(await databaseSnapshot(72),after);
  await launch();await start(72);await answer(true);await stop();
  const mixed=await databaseSnapshot(73);
  assert.deepEqual(mixed.slice(0,72),after);
  assert.equal(mixed[72].contentVersion,"0.2.0");
  console.log("PASS: immutable 5B intermediate app saved 73rd answer with 0.2.0 after 72 pilot events.");
  after=mixed;
  const candidate=process.env.PATATE_CI_DEBUG_APK;
  assert.ok(candidate?.startsWith(process.env.RUNNER_TEMP+"/"));
  assert.match(adb("install","-r",candidate).toString(),/Success/);
  const updatedInfo=packageInfo();
  assert.equal(version(updatedInfo),9);
  assert.equal(uid(updatedInfo),uid(beforeInfo));
  assert.deepEqual(await databaseSnapshot(73),after);
  const mixedProjection=projectStudy(catalog,after);
  await verifyOffline();await launch();await home(73);
  dir=new URL("../../content/candidates/gastronomy-core-0.3.0/",import.meta.url);
  pack=JSON.parse(await readFile(new URL("pack.json",dir),"utf8"));
  catalog=await makeStudyCatalog(pack,{mode:"release",readAsset:p=>readFile(new URL(p,dir))});
  const migratedProjection=projectStudy(catalog,after);
  for(const [id,value] of Object.entries(mixedProjection.concepts))assert.deepEqual(migratedProjection.concepts[id],value);
  for(const [id,value] of Object.entries(mixedProjection.questions))assert.deepEqual(migratedProjection.questions[id],value);
  // Real installed WebView, validated bank, no injected bridge or network.
  // Read a concept and its illustration, return to the same query, and
  // prove that simply visiting the library did not append an event.
  assert.equal(await cdp.evaluate(() => {
    const b = document.querySelector("button.open-library"); if (!b || b.disabled) return false;
    b.click(); return true;
  }), true);
  await poll(() => cdp.evaluate(() => document.querySelectorAll(".concept-card").length), x=>x===76, "76 library concepts");
  await cdp.evaluate(() => document.querySelector("#library-search").focus());
  await cdp.send("Input.insertText",{text:"julienne"});
  await poll(() => cdp.evaluate(() => Array.from(document.querySelectorAll(".concept-name"),e=>e.textContent)), x=>x.length===1 && x[0]==="Julienne", "library search result");
  await cdp.evaluate(() => document.querySelector(".concept-card").click());
  await poll(() => cdp.evaluate(() => ({
    title:document.querySelector("#entry-heading")?.textContent,
    image:document.querySelector(".library-image img")?.naturalWidth,
    sources:document.querySelectorAll(".source-list li").length,
  })), x=>x.title==="Julienne" && x.image>0 && x.sources>0, "library detail with local illustration and sources");
  await cdp.evaluate(() => document.querySelector("button.library-back").click());
  await poll(() => cdp.evaluate(() => document.querySelector("#library-search")?.value), x=>x==="julienne", "preserved library query");
  await cdp.evaluate(() => {
    const input=document.querySelector("#library-search");
    const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set;
    setter.call(input,"昆布");input.dispatchEvent(new Event("input",{bubbles:true}));
  });
  await poll(()=>cdp.evaluate(()=>[...document.querySelectorAll(".concept-name")].map(e=>e.textContent)),x=>x.length===1&&x[0]==="Kombu","photographic library result");
  await cdp.evaluate(()=>document.querySelector(".concept-card").click());
  await poll(()=>cdp.evaluate(()=>({image:document.querySelector(".library-image img")?.naturalWidth,credit:document.querySelector(".library-image .image-credit")?.textContent,links:document.querySelectorAll(".library-image .image-credit a").length})),x=>x.image>0&&x.credit.includes("CC")&&x.links===2,"offline photograph and credit");
  await cdp.evaluate(()=>document.querySelector("button.library-back").click());
  await cdp.evaluate(()=>document.querySelector("button.library-back").click());
  await home(73); await stop();
  assert.deepEqual(await databaseSnapshot(73), after);
  console.log("PASS: real offline library search, local illustration and sources, return query preserved, ledger unchanged.");
  await launch(); await home(73);
  assert.equal(await cdp.evaluate(()=>{
    const b=[...document.querySelectorAll(".home-study-nav button")].find(b=>b.textContent.includes("Visa min progression"));
    if(!b || b.disabled)return false;b.click();return true;
  }),true);
  await poll(()=>cdp.evaluate(()=>document.querySelectorAll(".progress-card").length),n=>n===76,"76 concept progress cards");
  const bank = projectStudy(catalog, after), studied = Object.values(bank.concepts).filter(c=>c.introduced).length;
  const overview = await cdp.evaluate(()=>Object.fromEntries([...document.querySelectorAll(".progress-overview dl > div")].map(e=>[e.querySelector("dt").textContent,e.querySelector("dd").textContent])));
  assert.equal(overview["Besvarade frågor totalt"],"73");
  assert.equal(overview["Nya"],String(76-studied));
  assert.equal(overview["Behöver övas"],String(Object.values(bank.concepts).filter(c=>c.classification==="needs-practice").length));
  const expected = Object.values(bank.concepts).find(c=>c.introduced);
  const title = pack.concepts.find(c=>c.conceptId===expected.conceptId).title;
  assert.equal(await cdp.evaluate(title=>{
    const card=[...document.querySelectorAll(".progress-card")].find(b=>b.querySelector(".concept-name").textContent===title);
    if(!card)return false;card.click();return true;
  },title),true);
  await poll(()=>cdp.evaluate(()=>document.querySelector(".progress-detail h1")?.textContent),x=>x===title,"actual concept progress detail");
  const attempts = await cdp.evaluate(()=>[...document.querySelectorAll(".progress-detail dl > div")].find(x=>x.querySelector("dt").textContent==="Registrerade svar totalt")?.querySelector("dd").textContent);
  assert.equal(attempts,String(expected.totalAttempts));
  // Actual Android key, not a synthetic DOM click. The reading view must
  // preserve its filter/selection and not exit the app or change its ledger.
  shell("input","keyevent","4");
  await poll(()=>cdp.evaluate(()=>document.querySelectorAll(".progress-card").length),n=>n===76,"system back returns progress list");
  await poll(()=>cdp.evaluate(()=>document.activeElement?.querySelector(".concept-name")?.textContent),x=>x===title,"system back restores progress card focus");
  shell("input","keyevent","4");
  await home(73);await stop();
  assert.deepEqual(await databaseSnapshot(73),after);
  console.log("PASS: real offline progression reads exact concept/aggregate counts from verified ledger, without modifying 73 events.");
  // Use real OS settings on the isolated AVD, without injecting CSS/clock.
  // The pending choice and process must survive a font-scale and rotation
  // change; the Back key may not create an event or skip the safe summary.
  await launch(); await start(73);
  const selectedQuestion = await choose(true);
  const geometry = () => cdp.evaluate(()=>{
    const mode = document.querySelector(".session-mode");
    const range = document.createRange();
    range.selectNodeContents(mode);
    return {width:document.documentElement.clientWidth,height:innerHeight,
      glyphHeight:range.getBoundingClientRect().height,
      overflow:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)>document.documentElement.clientWidth+1};
  });
  const original = await geometry();
  const priorScale = shell("settings","get","system","font_scale");
  const priorAutoRotate = shell("settings","get","system","accelerometer_rotation");
  const priorRotation = shell("settings","get","system","user_rotation");
  try {
    shell("wm","size","880x1800");
    await poll(geometry,g=>g.width>=300&&g.width<=340,"real 320dp-ish phone viewport");
    const base=await geometry();
    shell("settings","put","system","font_scale","2.0");
    const large=await poll(geometry,g=>g.glyphHeight>base.glyphHeight*1.35,"actual Android large system text");
    assert.equal(large.overflow,false);
    assert.equal((await get()).prompt,selectedQuestion.prompt);
    assert.equal((await get()).radios.filter(r=>r.selected).length,1);
    // Relayout in landscape without destroying the question.
    shell("settings","put","system","accelerometer_rotation","0");
    shell("settings","put","system","user_rotation","1");
    const wide=await poll(geometry,g=>g.width>g.height&&g.width>base.width*1.5,"actual landscape rotation");
    assert.equal(wide.overflow,false);
    const rotated=await get();
    assert.equal(rotated.prompt,selectedQuestion.prompt);
    assert.equal(rotated.radios.filter(r=>r.selected).length,1);
    shell("input","keyevent","4");
    await poll(()=>cdp.evaluate(()=>!!document.querySelector("dialog[open]")),Boolean,"native Back opens exit confirmation");
    assert.equal(await cdp.evaluate(()=>document.querySelector("dialog[open] button")===document.activeElement),true);
    shell("input","keyevent","4");
    await poll(()=>cdp.evaluate(()=>!document.querySelector("dialog[open]")),Boolean,"native Back cancels dialog");
    assert.equal((await get()).radios.filter(r=>r.selected).length,1);
  } finally {
    const restore=(key,value)=>value==="null" ? shell("settings","delete","system",key) : shell("settings","put","system",key,value);
    restore("font_scale",priorScale);
    restore("user_rotation",priorRotation);
    restore("accelerometer_rotation",priorAutoRotate);
    shell("wm","size","1080x2340");
  }
  await poll(geometry,g=>Math.abs(g.width-original.width)<=2 && g.glyphHeight<original.glyphHeight*1.35 && g.width<g.height,"restored device configuration");
  assert.equal((await get()).prompt,selectedQuestion.prompt);
  shell("input","keyevent","4");
  await poll(()=>cdp.evaluate(()=>!!document.querySelector("dialog[open]")),Boolean,"native Back opens confirmation again");
  assert.equal(await cdp.evaluate(()=>{
    const b=[...document.querySelectorAll("dialog[open] button")].find(b=>b.textContent.trim()==="Avsluta passet");
    if(!b)return false;b.click();return true;
  }),true);
  await poll(()=>cdp.evaluate(()=>document.querySelector(".summary h1")?.textContent),x=>x==="Passet är avslutat.","confirmed exit summary");
  shell("input","keyevent","4");
  await home(73);await stop();
  assert.deepEqual(await databaseSnapshot(73),after);
  console.log("PASS: real Android system font scale 2.0, narrow viewport, landscape, native Back/dialog and selected choice survive; no unconfirmed event.");
  await launch(); await start(73);
  await answer(true);
  await button("Avsluta passet"); await button("Till startsidan");
  await home(74);
  await stop();
  const updated = await databaseSnapshot(74);
  assert.deepEqual(updated.slice(0, 73), after);
  assert.equal(updated[73].correct, true);
  assert.equal(updated[73].contentVersion,"0.3.0");
  console.log("PASS: real package updates 7 -> 8 -> 9, same UID, exact 73-event history, new 74th answer saved after update.");

  }
  }
} finally {
  detach();
}
