import { expect, test as base, type Page } from "@playwright/test";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openNodeSqliteStore, inspectNodeExpansion, activateNodeExpansion } from "../../core/storage/node-sqlite.ts";
import { makeStudyCatalog, planNextQuestion, submitAnswer, DAY_MS } from "../../core/study/index.ts";
import type { ReviewEvent } from "../../core/study/types.ts";
import { validateExpansionSnapshot } from "../../core/study/expansion.ts";
import type { ExpansionRequest } from "../../core/study/expansion.ts";
import type { StorageAppend, StudyScope } from "../../core/study/store.ts";
import { StudyError } from "../../core/study/types.ts";
import type { ContentPack } from "../../core/content/types.ts";

const directory = new URL("../../content/candidates/gastronomy-core-0.3.0/", import.meta.url);
const pack: ContentPack = JSON.parse(await readFile(new URL("pack.json", directory), "utf8"));
const catalog = await makeStudyCatalog(pack, { mode: "release", readAsset: path => readFile(new URL(path, directory)) });
const scope = { packId: catalog.packId, contentVersion: catalog.contentVersion };
const t0 = Date.UTC(2026, 0, 3, 10);
const startTime = new Date(t0);

type BridgeParams = Partial<StorageAppend & ExpansionRequest> & { scope: StudyScope };

class Harness {
  readonly appendInputs: StorageAppend[] = [];
  failNext: "before" | "after" | "delay" | "compete" | null = null;
  failOpen = false;
  loseExpansionAck = false;
  constructor(readonly database: string) {}
  async rows(): Promise<readonly ReviewEvent[]> {
    if (!existsSync(this.database)) return [];
    const store = openNodeSqliteStore(this.database, scope);
    try { return (await store.read()).events; } finally { store.close(); }
  }
  async call(pluginName: string, method: string, params: BridgeParams) {
    try {
      if (pluginName !== "PatateStudyStore") throw new Error("Unexpected bridge call");
      if (this.failOpen) throw new StudyError("storage-scope-mismatch","Synthetic scope error");
      if(method==="inspectExpansion")return {ok:true,value:inspectNodeExpansion(this.database)};
      if(method==="activateExpansion"){
        const value=activateNodeExpansion(this.database,params as ExpansionRequest);
        if(this.loseExpansionAck){this.loseExpansionAck=false;throw new Error("Synthetic lost migration acknowledgement");}
        return {ok:true,value};
      }
      if (params.scope.packId !== scope.packId || params.scope.contentVersion !== scope.contentVersion || this.failOpen)
        throw new StudyError("storage-scope-mismatch", "Synthetic scope error");
      if (method !== "open" && !existsSync(this.database)) throw new StudyError("invalid-storage", "Missing test database");
      const store = openNodeSqliteStore(this.database, scope);
      try {
        if (method === "open" || method === "readHead") return { ok: true, value: await store.readHead() };
        if (method === "read") return { ok: true, value: await store.read() };
        if (method !== "append" || !params.expected || !params.event) throw new Error("Unexpected bridge call");
        const input = { expected: params.expected, event: params.event };
        this.appendInputs.push(structuredClone(input));
        const fault = this.failNext; this.failNext = null;
        if (fault === "before") throw new Error("Synthetic pre-commit failure");
        if (fault === "delay") await new Promise(resolve => setTimeout(resolve, 800));
        if (fault === "compete") {
          const saved = await store.read();
          const time = input.event.presentedAtMs;
          const day = input.event.logicalStudyDay;
          const p = planNextQuestion(catalog, saved.events, { sessionId: "competing-test-session", nowMs: time, logicalStudyDay: day });
          if (p.kind !== "question") throw new Error("Expected competing question");
          const result = submitAnswer(catalog, saved.events, {
            eventId: "competing-test-event", presentation: p.presentation, selectedOptionId: catalog.questions.get(p.presentation.questionId)!.correctOptionId,
            answeredAtMs: time, logicalStudyDay: day,
          });
          await store.append({ expected: saved.head, event: result.event });
        }
        const result = await store.append(input);
        if (fault === "after") throw new Error("Synthetic lost acknowledgement after durable commit");
        return { ok: true, value: result };
      } finally { store.close(); }
    } catch (error) {
      return { ok: false, code: error instanceof StudyError ? error.code : "storage-error" };
    }
  }
}

// The production bundle itself is unchanged: Playwright stands in for
// Capacitor's Android native bridge using the real Node SQLite reference on
// disk. No fake bridge, data endpoint or web fallback is bundled.
const test = base.extend<{ native: Harness }>({
  native: async ({ page }, use) => {
    const dir = await mkdtemp(join(tmpdir(), "patate-browser-"));
    const harness = new Harness(join(dir, "synthetic.db"));
    await page.exposeFunction("patateTestNativeCall", (plugin: string, method: string, params: BridgeParams) => harness.call(plugin, method, params));
    await page.addInitScript(() => {
      const w = window as unknown as {
        androidBridge: object;
        Capacitor: object;
        patateTestBack: () => number;
        patateTestBackgrounds: number;
        patateTestNativeCall: (plugin: string, method: string, params: unknown) =>
          Promise<{ ok: boolean; value?: unknown; code?: string }>;
      };
      w.androidBridge = {};
      let seq=0;
      const listeners=new Map<string,()=>void>();
      w.patateTestBackgrounds=0;
      w.patateTestBack=()=>{ for(const callback of [...listeners.values()])callback();return listeners.size; };
      w.Capacitor = {
        PluginHeaders: [{ name: "PatateStudyStore",
          methods: ["open", "readHead", "read", "append", "inspectExpansion", "activateExpansion"].map(name => ({ name, rtype: "promise" })) },
          {name:"PatateNavigation",methods:[{name:"addListener",rtype:"callback"},{name:"removeListener",rtype:"promise"},{name:"background",rtype:"promise"}]}],
        nativeCallback: (plugin:string,method:string,params:{eventName:string},callback:()=>void)=>{
          if(plugin!=="PatateNavigation"||method!=="addListener"||params.eventName!=="backButton")throw Error("Unexpected native callback");
          const id=String(++seq);listeners.set(id,callback);return id;
        },
        nativePromise: async (pluginName: string, method: string, params: unknown) => {
          if(pluginName==="PatateNavigation"){
            if(method==="removeListener"){listeners.delete((params as {callbackId:string}).callbackId);return;}
            if(method==="background"){w.patateTestBackgrounds++;return;}
            throw Error("Unexpected navigation call");
          }
          const response = await w.patateTestNativeCall(pluginName, method, params);
          if (!response.ok) throw Object.assign(new Error("Synthetic bridge failure"), { code: response.code });
          return response.value;
        },
      };
    });
    await page.clock.setFixedTime(startTime);
    try { await use(harness); } finally { await page.close(); await rm(dir, { recursive: true, force: true }); }
  },
});

function historyCount(page: Page) {
  return page.locator("dl.study-stats > div").filter({ has: page.getByText("Besvarade frågor", { exact: true }) }).locator("dd");
}
async function home(page: Page, count: number) {
  await page.goto("/");
  await expect(historyCount(page)).toHaveText(String(count));
}
async function start(page: Page) {
  await page.getByRole("button", { name: /^(Börja|Fortsätt) träna$/ }).click();
  await expect(page.locator("form").getByRole("radio")).toHaveCount(4);
  await expect(page.locator("form").getByRole("radio").first()).toBeEnabled();
}
async function currentQuestion(page: Page) {
  await expect(page.locator("form").getByRole("radio").first()).toBeEnabled();
  const title = await page.locator("h2.question-title").innerText();
  const image = page.locator(".question-image img");
  const alt = await image.count() ? await image.getAttribute("alt") : null;
  const question = pack.questions.find(q => q.prompt === title && (q.assetId
    ? pack.assets.find(a => a.assetId === q.assetId)?.neutralAltText === alt : alt === null));
  if (!question) throw Error("Real pilot question not found");
  return question;
}
async function choose(page: Page, correct: boolean) {
  const question = await currentQuestion(page);
  const option = question.options.find(o => (o.optionId === question.correctOptionId) === correct)!;
  await page.locator("form").getByRole("radio", { name: option.text, exact: true }).check();
  await expect(page.getByRole("button", { name: "Bekräfta svar" })).toBeEnabled();
  return { question, option };
}
async function answer(page: Page, correct = true) {
  const result = await choose(page, correct);
  await page.getByRole("button", { name: "Bekräfta svar" }).click();
  await expect(page.getByRole("heading", { name: correct ? "Rätt svar." : "Inte riktigt.", exact: true })).toBeVisible();
  await expect(page.getByText("Svaret är sparat.", { exact: true })).toBeVisible();
  await expect(page.getByText(result.question.rationale, { exact: true })).toBeVisible();
  return result;
}

test("complete cycle, explicit correct/wrong feedback, voluntary exit and persisted history after page restart", async ({ page, native }, testInfo) => {
  await home(page, 0);
  await page.screenshot({path: testInfo.outputPath("home.png")});
  await start(page);
  await page.screenshot({path: testInfo.outputPath("question.png")});
  await expect(page.getByRole("button", { name: "Bekräfta svar" })).toBeDisabled();
  await expect(page.getByText("Rätt alternativ", { exact: true })).toHaveCount(0);
  await answer(page, true);
  await page.screenshot({path: testInfo.outputPath("feedback.png")});
  await page.getByRole("button", { name: "Nästa fråga" }).click();
  await expect(page.locator("form").getByRole("radio")).toHaveCount(4);
  await expect(page.locator("form").getByRole("radio").first()).toBeEnabled();
  await answer(page, false);
  await page.getByRole("button", { name: "Avsluta passet" }).click();
  await expect(page.getByRole("heading", { name: "Passet är avslutat." })).toBeVisible();
  await expect(page.locator(".summary-score")).toHaveText("1 / 2");
  await page.getByRole("button", { name: "Till startsidan" }).click();
  await expect(historyCount(page)).toHaveText("2");
  await home(page, 2);
  const rows = await native.rows();
  expect(rows.map(event => event.correct)).toEqual([true, false]);
  await start(page);
  await choose(page, true); // selection is not confirmation
  await page.reload();
  await expect(historyCount(page)).toHaveText("2");
  expect(await native.rows()).toEqual(rows);
});

test("double submit while bridge is slow saves one event, no feedback before acknowledgement", async ({ page, native }) => {
  await home(page, 0);
  await start(page);
  await choose(page, true);
  native.failNext = "delay";
  await page.locator("form").evaluate(node => {
    (node as HTMLFormElement).requestSubmit(); (node as HTMLFormElement).requestSubmit();
  });
  await expect(page.getByText("Sparar svaret…")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Rätt svar." })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Rätt svar." })).toBeVisible();
  expect((await native.rows()).length).toBe(1);
  expect(native.appendInputs.length).toBe(1);
});

for (const stage of ["before", "after"] as const) {
  test(`uncertain save ${stage} commit preserves the exact retry and cannot double-register`, async ({ page, native }) => {
    await home(page, 0);
    await start(page);
    await choose(page, true);
    native.failNext = stage;
    await page.getByRole("button", { name: "Bekräfta svar" }).click();
    await expect(page.getByRole("alert")).toContainText("Sparstatus är inte bekräftad");
    await expect(page.getByRole("heading", { name: "Rätt svar." })).toHaveCount(0);
    await expect(page.getByRole("radio").first()).toBeDisabled();
    expect((await native.rows()).length).toBe(stage === "before" ? 0 : 1);
    await page.getByRole("button", { name: "Kontrollera sparningen igen" }).click();
    await expect(page.getByRole("heading", { name: "Rätt svar." })).toBeVisible();
    expect((await native.rows()).length).toBe(1);
    expect(native.appendInputs.length).toBe(stage === "before" ? 2 : 1);
    if (stage === "before") expect(native.appendInputs[1]).toEqual(native.appendInputs[0]);
    await page.getByRole("button", { name: "Avsluta passet" }).click();
    await expect(page.locator(".summary-score")).toHaveText("1 / 1");
  });
}

test("concurrent valid writer conflicts; stale offer is not retried as a new answer", async ({ page, native }) => {
  await home(page, 0);
  await start(page);
  await choose(page, true);
  native.failNext = "compete";
  await page.getByRole("button", { name: "Bekräfta svar" }).click();
  await expect(page.getByRole("alert")).toContainText("Historiken ändrades");
  await page.getByRole("button", { name: "Kontrollera sparningen igen" }).click();
  await expect(page.getByRole("alert")).toContainText("Frågan är inte längre aktuell");
  expect((await native.rows()).map(row => row.eventId)).toEqual(["competing-test-event"]);
  await page.getByRole("button", { name: "Hämta ny fråga" }).click();
  await expect(page.locator("form").getByRole("radio")).toHaveCount(4);
  await expect(page.locator("form").getByRole("radio").first()).toBeEnabled();
  await answer(page, true);
  expect((await native.rows()).length).toBe(2);
});

test("unknown acknowledgement may be abandoned without falsely counting it; reopening recovers committed history", async ({ page, native }) => {
  await home(page, 0);
  await start(page);
  await choose(page, true);
  native.failNext = "after";
  await page.getByRole("button", { name: "Bekräfta svar" }).click();
  await expect(page.getByRole("alert")).toContainText("Sparstatus är inte bekräftad");
  await page.getByRole("button", { name: "Avsluta passet" }).click();
  await expect(page.getByText("Inga bekräftade svar i passet.")).toBeVisible();
  await expect(page.getByText(/Det senaste svarets sparstatus kunde inte bekräftas/)).toBeVisible();
  await page.getByRole("button", { name: "Till startsidan" }).click();
  await expect(historyCount(page)).toHaveText("1");
  expect((await native.rows()).length).toBe(1);
});

test("voluntary delayed control requires elapsed time, selects an unanswered variant and reports only actual evidence", async ({ page, native }) => {
  await home(page, 0);
  await page.getByRole("button", { name: "Starta kunskapskontroll" }).click();
  await expect(page.getByRole("heading", { name: "Inga kontrollfrågor just nu" })).toBeVisible();
  await page.getByRole("button", { name: "Avsluta passet" }).click();
  await page.getByRole("button", { name: "Till startsidan" }).click();
  await start(page);
  const first = await answer(page);
  await page.getByRole("button", { name: "Avsluta passet" }).click();
  await page.getByRole("button", { name: "Till startsidan" }).click();
  await expect(historyCount(page)).toHaveText("1");
  await page.getByRole("button", { name: "Starta kunskapskontroll" }).click();
  await expect(page.getByRole("heading", { name: "Inga kontrollfrågor just nu" })).toBeVisible();
  await page.getByRole("button", { name: "Avsluta passet" }).click();
  await page.getByRole("button", { name: "Till startsidan" }).click();
  await page.clock.setFixedTime(new Date(t0 + DAY_MS + 1000));
  await home(page, 1);
  await expect(page.getByText("1 koncept kan kontrolleras nu.")).toBeVisible();
  await page.getByRole("button", { name: "Starta kunskapskontroll" }).click();
  const second = await answer(page);
  expect(second.question.conceptId).toBe(first.question.conceptId);
  expect(second.question.questionId).not.toBe(first.question.questionId);
  await page.getByRole("button", { name: "Nästa fråga" }).click();
  await expect(page.getByRole("heading", { name: "Inga kontrollfrågor just nu" })).toBeVisible();
  await page.getByRole("button", { name: "Avsluta passet" }).click();
  await page.getByRole("button", { name: "Till startsidan" }).click();
  await expect(page.locator("dl.study-stats > div").filter({ hasText: "Första fördröjda svar" }).locator("dd")).toHaveText("1 av 1 rätt");
  expect((await native.rows()).length).toBe(2);
});

test("unlimited 350-answer pass includes all thirty-four image questions with neutral alt text", async ({ page, native }, testInfo) => {
  test.setTimeout(360_000);
  await home(page, 0);
  await start(page);
  const seenImages = new Set<string>();
  for (let i = 0; i < 350; i++) {
    await expect(page.locator("form").getByRole("radio")).toHaveCount(4);
    await expect(page.locator("form").getByRole("radio").first()).toBeEnabled();
    const question = await currentQuestion(page);
    if (question.assetId) {
      const asset = pack.assets.find(a => a.assetId === question.assetId)!;
      await expect(page.getByRole("img", { name: asset.neutralAltText, exact: true })).toBeVisible();
      await expect(page.getByText(asset.postAnswerDescription, { exact: true })).toHaveCount(0);
      await expect(page.locator(".question-image .image-credit")).toHaveCount(0);
      await expect.poll(() => page.locator(".question-image img").evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
      if (!seenImages.has(asset.assetId)) await page.screenshot({path: testInfo.outputPath(`image-${seenImages.size}.png`), fullPage: true});
      seenImages.add(asset.assetId);
      await answer(page);
      await expect(page.getByText(asset.postAnswerDescription, { exact: true })).toBeVisible();
      await expect(page.locator(".question-image .image-credit")).toContainText(asset.rights.attribution);
    } else await answer(page);
    if (i !== 349) await page.getByRole("button", { name: "Nästa fråga" }).click();
  }
  expect(seenImages.size).toBe(34);
  await expect(page.locator(".session-count")).toHaveText("350 besvarade frågor");
  await page.getByRole("button", { name: "Avsluta passet" }).click();
  await expect(page.locator(".summary-score")).toHaveText("350 / 350");
  expect((await native.rows()).length).toBe(350);
});

test("scope failure fails closed, no synthetic empty ledger or start action", async ({ page, native }) => {
  await home(page, 0);
  await start(page); await answer(page);
  native.failOpen = true;
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("Studiehistoriken tillhör en annan innehållsversion");
  await expect(page.getByRole("button", { name: /^(Börja|Fortsätt) träna$/ })).toHaveCount(0);
  expect((await native.rows()).length).toBe(1);
});

test("keyboard and narrow viewport: four semantic options, text enlarged 200%, no horizontal clipping", async ({ page, native }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await home(page, 0);
  // DOM text-size stress, not an actual Android accessibility setting.
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const noOverflow = async () => {
    await expect.poll(() => page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) <= document.documentElement.clientWidth + 1)).toBe(true);
  };
  await noOverflow();
  await start(page);
  await noOverflow();
  await expect(page.locator("h2.question-title")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("form").getByRole("radio").first()).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.locator("form").getByRole("radio").first()).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("form").getByRole("radio").nth(1)).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Bekräfta svar" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Svaret är sparat.", { exact: true })).toBeVisible();
  await expect(page.locator(".feedback h3")).toBeFocused();
  await noOverflow();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Nästa fråga" })).toBeFocused();
  expect((await native.rows()).length).toBe(1);
  await page.getByRole("button", { name: "Avsluta passet" }).click();
  await expect(page.getByRole("heading", { name: "Passet är avslutat." })).toBeVisible();
  await noOverflow();
});

test("library searches approved terms offline, intersects categories, resets empty results", async ({page,native},testInfo) => {
  await home(page,0);
  const external: string[] = [];
  await page.route("**/*",route => {
    const u = new URL(route.request().url());
    if (u.protocol.startsWith("http") && u.hostname !== "127.0.0.1") {
      external.push(u.hostname); return route.abort();
    }
    return route.continue();
  });
  await page.getByRole("button",{name:"Bibliotek",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Bibliotek",exact:true})).toBeFocused();
  await expect(page.getByRole("list",{name:"Begrepp"}).getByRole("button")).toHaveCount(76);
  const query=page.getByRole("searchbox",{name:"Sök begrepp"});
  const topic=page.getByLabel("Kunskapsområde");
  await query.fill("SAUTE");
  await expect(page.locator(".concept-name")).toHaveText("Sautering");
  await topic.selectOption("topic.preparation");
  await expect(page.getByRole("heading",{name:"Inga träffar"})).toBeVisible();
  await page.getByRole("button",{name:"Visa alla begrepp"}).click();
  await expect(query).toBeFocused();
  await expect(page.locator(".concept-name")).toHaveCount(76);
  await query.fill("だし");
  await expect(page.locator(".concept-name")).toHaveText("Dashi");
  await query.fill("förvallning");
  await expect(page.locator(".concept-name")).toHaveText("Blanchering");
  await page.getByRole("button",{name:"Rensa",exact:true}).click();
  await topic.selectOption("topic.science");
  await expect(page.locator(".concept-name")).toHaveCount(pack.concepts.filter(c=>c.topicIds.includes("topic.science")).length);
  await page.screenshot({path:testInfo.outputPath("library-filter.png")});
  expect(external).toEqual([]);
  expect(native.appendInputs).toHaveLength(0);
  expect(await native.rows()).toHaveLength(0);
});

test("library concept detail, local image, references and prerequisite navigation retain search and study history", async ({page,native},testInfo)=>{
  await home(page,0);
  await start(page);await answer(page,true);
  await page.getByRole("button",{name:"Avsluta passet"}).click();
  await page.getByRole("button",{name:"Till startsidan"}).click();
  await expect(historyCount(page)).toHaveText("1");
  const prefix=await native.rows();
  await page.getByRole("button",{name:"Bibliotek",exact:true}).click();
  await page.getByRole("searchbox",{name:"Sök begrepp"}).fill("julienne");
  await page.getByRole("button",{name:/^Julienne/}).click();
  const entry=pack.concepts.find(c=>c.title==="Julienne")!;
  await expect(page.getByRole("heading",{name:"Julienne",exact:true})).toBeFocused();
  await expect(page.locator(".entry-explanation")).toHaveText(entry.explanation);
  await expect(page.locator(".library-image img")).toBeVisible();
  await expect.poll(()=>page.locator(".library-image img").evaluate((img:HTMLImageElement)=>img.complete && img.naturalWidth>0)).toBe(true);
  await expect(page.locator(".source-list li")).toHaveCount(entry.sourceIds.length);
  const link=page.getByRole("link",{name:"Öppna källa (internet krävs)"}).first();
  await expect(link).toHaveAttribute("href",/^https:\/\//);
  await page.screenshot({path:testInfo.outputPath("library-detail.png"),fullPage:true});
  await page.getByRole("button",{name:/^Mise en place/}).click();
  await expect(page.getByRole("heading",{name:"Mise en place",exact:true})).toBeFocused();
  await page.getByRole("button",{name:"Till träfflistan"}).click();
  await expect(page.getByRole("searchbox",{name:"Sök begrepp"})).toHaveValue("julienne");
  await expect(page.getByRole("button",{name:/^Julienne/})).toBeFocused();
  await page.getByRole("button",{name:"Till startsidan"}).click();
  await expect(historyCount(page)).toHaveText("1");
  await expect(page.getByRole("button",{name:"Bibliotek",exact:true})).toBeFocused();
  expect(await native.rows()).toEqual(prefix);
  await start(page);
  await expect(page.getByRole("button",{name:"Bibliotek",exact:true})).toHaveCount(0);
  await choose(page,false);
  await expect(page.getByRole("button",{name:"Bibliotek",exact:true})).toHaveCount(0);
  expect(await native.rows()).toEqual(prefix);
});

test("library works by keyboard at 320px and 200% text with no horizontal overflow", async ({page,native})=>{
  test.setTimeout(120_000);
  await page.setViewportSize({width:320,height:640});
  await home(page,0);
  await page.evaluate(()=>{document.documentElement.style.fontSize="200%";});
  const noOverflow=async()=>await expect.poll(()=>page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)<=document.documentElement.clientWidth+1)).toBe(true);
  await page.getByRole("button",{name:"Bibliotek",exact:true}).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading",{name:"Bibliotek",exact:true})).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("searchbox",{name:"Sök begrepp"})).toBeFocused();
  await page.keyboard.type("julienne");
  await noOverflow();
  await page.getByRole("button",{name:/^Julienne/}).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading",{name:"Julienne",exact:true})).toBeFocused();
  await noOverflow();
  await page.getByRole("button",{name:"Till träfflistan"}).click();
  await noOverflow();
  expect(await native.rows()).toHaveLength(0);
});

test("every concept article is reachable at 320px and 200% text, with no clipping or stored answers", async ({page,native})=>{
  test.setTimeout(120_000);
  await page.setViewportSize({width:320,height:640});
  await home(page,0);
  await page.evaluate(()=>{document.documentElement.style.fontSize="200%";});
  await page.getByRole("button",{name:"Bibliotek",exact:true}).click();
  const search=page.getByRole("searchbox",{name:"Sök begrepp"});
  for(const concept of pack.concepts) {
    await search.fill(concept.title);
    const card=page.locator(".concept-card").filter({has:page.locator(".concept-name",{hasText:new RegExp("^"+concept.title.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"$")})});
    await expect(card).toHaveCount(1);
    await card.click();
    await expect(page.getByRole("heading",{name:concept.title,exact:true})).toBeFocused();
    await expect(page.locator(".source-list li")).toHaveCount(concept.sourceIds.length);
    await expect.poll(()=>page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)<=document.documentElement.clientWidth+1),{message:concept.title}).toBe(true);
    await page.getByRole("button",{name:"Till träfflistan"}).click();
    await expect(search).toHaveValue(concept.title);
  }
  expect(await native.rows()).toHaveLength(0);
});

async function openProgress(page:Page) {
  await page.getByRole("button",{name:"Visa min progression"}).click();
  await expect(page.getByRole("heading",{name:"Mina studier",exact:true})).toBeFocused();
  await expect(page.locator(".progress-overview")).toBeVisible();
}
const progressValue=(page:Page,label:string)=>page.locator(".progress-overview dl > div").filter({has:page.getByText(label,{exact:true})}).locator("dd");
const currentDayCount=(page:Page)=>page.locator(".progress-hero > div").filter({hasText:"Svar idag"}).locator("strong");
function progressCard(page:Page,title:string){return page.locator(".progress-card").filter({has:page.getByText(title,{exact:true})});}

test("concept overview reflects a new day, then a delayed correct answer; viewing is read-only",async({page,native},testInfo)=>{
  await home(page,0);await openProgress(page);
  await expect(progressValue(page,"Nya")).toHaveText("76");
  await expect(currentDayCount(page)).toHaveText("0");
  await expect(page.getByRole("list",{name:"Konceptprogression"}).getByRole("button")).toHaveCount(76);
  await page.getByLabel("Kunskapsläge").selectOption("mastered");
  await expect(page.getByRole("heading",{name:"Inga begrepp i urvalet"})).toBeVisible();
  await page.getByRole("button",{name:"Visa alla begrepp"}).click();
  await page.getByLabel("Kunskapsområde").selectOption("topic.science");
  await expect(page.locator(".progress-card")).toHaveCount(pack.concepts.filter(c=>c.topicIds.includes("topic.science")).length);
  await page.getByRole("button",{name:"Till startsidan"}).click();
  await expect(page.getByRole("button",{name:"Visa min progression"})).toBeFocused();
  await start(page);const a=await answer(page,true);
  await expect(page.getByRole("button",{name:"Visa min progression"})).toHaveCount(0);
  await page.getByRole("button",{name:"Avsluta passet"}).click();await page.getByRole("button",{name:"Till startsidan"}).click();
  await expect(historyCount(page)).toHaveText("1");
  const title=pack.concepts.find(c=>c.conceptId===a.question.conceptId)!.title,first=await native.rows();
  await openProgress(page);
  await expect(currentDayCount(page)).toHaveText("1");
  await expect(progressValue(page,"Under inlärning")).toHaveText("1");
  await page.getByLabel("Kunskapsläge").selectOption("learning");
  await progressCard(page,title).click();
  await expect(page.getByRole("heading",{name:title,exact:true})).toBeFocused();
  await expect(page.getByText(/Tidigast .*Ny studiedag krävs/)).toBeVisible();
  await expect(page.getByText("Inga observationer ännu.")).toBeVisible();
  await page.getByRole("button",{name:"Till konceptöversikten"}).click();
  await expect(page.getByLabel("Kunskapsläge")).toHaveValue("learning");
  await expect(progressCard(page,title)).toBeFocused();
  expect(await native.rows()).toEqual(first);
  await page.clock.setFixedTime(new Date(t0+DAY_MS+1000));
  await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await expect(currentDayCount(page)).toHaveText("0");
  await expect(progressValue(page,"Begrepp möjliga att kontrollera nu")).toHaveText("1");
  await expect(progressCard(page,title)).toContainText("Kontroll möjlig");
  await page.getByRole("button",{name:"Till startsidan"}).click();
  await page.getByRole("button",{name:"Starta kunskapskontroll"}).click();
  const b=await answer(page,true);expect(b.question.conceptId).toBe(a.question.conceptId);
  await page.getByRole("button",{name:"Avsluta passet"}).click();await page.getByRole("button",{name:"Till startsidan"}).click();
  await expect(historyCount(page)).toHaveText("2");
  const prefix=await native.rows();
  await openProgress(page);
  await expect(currentDayCount(page)).toHaveText("1");
  await expect(progressValue(page,"Befästa i frågebanken")).toHaveText("1");
  await expect(progressValue(page,"Första fördröjda svar")).toHaveText("1 av 1 rätt");
  await page.screenshot({path:testInfo.outputPath("progress-overview.png"),fullPage:true});
  await page.getByLabel("Kunskapsläge").selectOption("mastered");
  await progressCard(page,title).click();
  await expect(page.getByText("Befäst i frågebanken",{exact:true})).toBeVisible();
  await expect(page.getByText("1 av 1 rätt",{exact:true})).toBeVisible();
  await page.screenshot({path:testInfo.outputPath("progress-detail.png"),fullPage:true});
  expect(await native.rows()).toEqual(prefix);
  expect(native.appendInputs).toHaveLength(2);
});

test("wrong delayed observation is not mastery; progress fails closed on clock rollback and recovers",async({page,native})=>{
  await home(page,0);await start(page);const a=await answer(page,true);
  await page.getByRole("button",{name:"Avsluta passet"}).click();await page.getByRole("button",{name:"Till startsidan"}).click();
  await page.clock.setFixedTime(new Date(t0+DAY_MS+1000));await home(page,1);
  await page.getByRole("button",{name:"Starta kunskapskontroll"}).click();await answer(page,false);
  await page.getByRole("button",{name:"Avsluta passet"}).click();await page.getByRole("button",{name:"Till startsidan"}).click();
  await expect(historyCount(page)).toHaveText("2");
  const prefix=await native.rows();
  await openProgress(page);
  await expect(progressValue(page,"Behöver övas")).toHaveText("1");
  await expect(progressValue(page,"Första fördröjda svar")).toHaveText("0 av 1 rätt");
  await progressCard(page,pack.concepts.find(c=>c.conceptId===a.question.conceptId)!.title).click();
  await expect(page.getByText("Behöver övas",{exact:true})).toBeVisible();
  await expect(page.getByText("0 av 1 rätt",{exact:true})).toBeVisible();
  await page.clock.setFixedTime(new Date(t0));await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByRole("alert")).toContainText("Kontrollera telefonens datum");
  await expect(page.getByText("0 av 1 rätt",{exact:true})).toHaveCount(0);
  await page.clock.setFixedTime(new Date(t0+DAY_MS+1000));
  await page.getByRole("button",{name:"Försök igen"}).click();
  await expect(page.getByText("0 av 1 rätt",{exact:true})).toBeVisible();
  expect(await native.rows()).toEqual(prefix);
});

test("all progression cards and details fit 320px at 200% and an unfolded-size viewport",async({page,native})=>{
  await page.setViewportSize({width:320,height:640});await home(page,0);
  await page.evaluate(()=>{document.documentElement.style.fontSize="200%";});
  await openProgress(page);
  // Deliberately use a wider fallback font in this stress test as well as
  // varying viewport size. Diagnose the actual overflowing nodes if a CI
  // system's font metrics differ again.
  await page.addStyleTag({content:"main, main button, main select, main p, main dt, main dd { font-family: Verdana, Arial, sans-serif !important; }"});
  const noOverflow=async(label:string)=>await expect.poll(()=>page.evaluate(()=>{
    const width=document.documentElement.clientWidth;
    const total=Math.max(document.documentElement.scrollWidth,document.body.scrollWidth);
    return total<=width+1 ? [] : [...document.querySelectorAll("main *")].filter(e=>{
      const r=e.getBoundingClientRect();return r.right>width+1 || r.left < -1;
    }).slice(0,8).map(e=>({tag:e.tagName,cls:e.className,text:e.textContent?.slice(0,100),right:Math.round(e.getBoundingClientRect().right),width,total})).concat({tag:"viewport",cls:"",text:"",right:total,width,total});
  }),{message:label}).toEqual([]);
  await noOverflow("overview");
  for(const entry of pack.concepts){
    const card=progressCard(page,entry.title);await card.focus();await page.keyboard.press("Enter");
    await expect(page.getByRole("heading",{name:entry.title,exact:true})).toBeFocused();
    await expect(page.getByText("Inga observationer ännu.")).toBeVisible();await noOverflow(entry.title);
    await page.getByRole("button",{name:"Till konceptöversikten"}).click();await expect(card).toBeFocused();
  }
  await page.setViewportSize({width:840,height:720});
  await noOverflow("unfolded overview");await progressCard(page,pack.concepts[0].title).click();await noOverflow("unfolded detail");
  expect(await native.rows()).toEqual([]);
});

async function systemBack(page:Page) {
  // Synthetic native callback, with the same production navigation listener.
  expect(await page.evaluate(()=> (window as unknown as {patateTestBack:()=>number}).patateTestBack())).toBe(1);
}

test("system back follows reading navigation, preserves filters and restores focus; home backgrounds",async({page,native})=>{
  await home(page,0);
  await page.getByRole("button",{name:"Bibliotek",exact:true}).click();
  await page.getByRole("searchbox",{name:"Sök begrepp"}).fill("julienne");
  await page.getByRole("button",{name:/^Julienne/}).click();
  await expect(page.getByRole("heading",{name:"Julienne",exact:true})).toBeFocused();
  await systemBack(page);
  await expect(page.getByRole("searchbox",{name:"Sök begrepp"})).toHaveValue("julienne");
  await expect(page.getByRole("button",{name:/^Julienne/})).toBeFocused();
  await systemBack(page);
  await expect(page.getByRole("button",{name:"Bibliotek",exact:true})).toBeFocused();
  await expect(historyCount(page)).toHaveText("0");
  await openProgress(page);
  await page.getByLabel("Kunskapsområde").selectOption("topic.science");
  const card=page.locator(".progress-card").first();
  await card.click();
  await expect(page.locator(".progress-detail h1")).toBeFocused();
  await systemBack(page);
  await expect(page.getByLabel("Kunskapsområde")).toHaveValue("topic.science");
  await expect(card).toBeFocused();
  await systemBack(page);
  await expect(page.getByRole("button",{name:"Visa min progression"})).toBeFocused();
  await systemBack(page);
  await expect.poll(()=>page.evaluate(()=>(window as unknown as {patateTestBackgrounds:number}).patateTestBackgrounds)).toBe(1);
  expect(await native.rows()).toEqual([]);
});

test("back confirmation cancels or ends an unconfirmed question; confirmed answer and summary survive",async({page,native})=>{
  await home(page,0);await start(page);
  const a=await answer(page,true);await page.getByRole("button",{name:"Nästa fråga"}).click();
  const next=await choose(page,false);
  const before=await native.rows();
  await systemBack(page);
  const dialog=page.getByRole("dialog",{name:"Avsluta passet?"});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button",{name:"Fortsätt passet"})).toBeFocused();
  // Back while the dialog is open closes it rather than exiting the task.
  await systemBack(page);
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("radio",{name:next.option.text,exact:true})).toBeChecked();
  await systemBack(page);await dialog.getByRole("button",{name:"Avsluta passet"}).click();
  await expect(page.getByRole("heading",{name:"Passet är avslutat."})).toBeFocused();
  await expect(page.locator(".summary-score")).toHaveText("1 / 1");
  await systemBack(page);await expect(historyCount(page)).toHaveText("1");
  expect(await native.rows()).toEqual(before);
  expect(before[0].questionId).toBe(a.question.questionId);
});

test("system back cannot interrupt an in-flight save; uncertain save exit uses existing warning",async({page,native})=>{
  await home(page,0);await start(page);await choose(page,true);
  native.failNext="delay";
  await page.getByRole("button",{name:"Bekräfta svar"}).click();
  await expect(page.getByText("Sparar svaret…")).toBeVisible();
  await systemBack(page);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Svaret är sparat.")).toBeVisible();
  await page.getByRole("button",{name:"Nästa fråga"}).click();
  await choose(page,false);native.failNext="after";
  await page.getByRole("button",{name:"Bekräfta svar"}).click();
  await expect(page.getByRole("alert")).toContainText("Sparstatus är inte bekräftad");
  await systemBack(page);
  const dialog=page.getByRole("dialog",{name:"Avsluta passet?"});
  await expect(dialog).toContainText("sparstatus är osäker");
  await dialog.getByRole("button",{name:"Avsluta passet"}).click();
  await expect(page.getByText(/Det senaste svarets sparstatus kunde inte bekräftas/)).toBeVisible();
  await systemBack(page);await expect(historyCount(page)).toHaveText("2");
  expect(await native.rows()).toHaveLength(2);
  expect(native.appendInputs).toHaveLength(2);
});

test("wide layouts browse in columns; narrow landscape, large type and modal remain scrollable",async({page,native},testInfo)=>{
  await page.setViewportSize({width:840,height:720});await home(page,0);
  const cols=()=>page.locator(".concept-list").evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length);
  await page.getByRole("button",{name:"Bibliotek",exact:true}).click();
  await expect.poll(cols).toBeGreaterThan(1);
  await page.screenshot({path:testInfo.outputPath("wide-library.png")});
  await systemBack(page);await expect(historyCount(page)).toHaveText("0");
  await openProgress(page);await expect.poll(cols).toBeGreaterThan(1);
  await systemBack(page);await expect(historyCount(page)).toHaveText("0");
  await page.setViewportSize({width:320,height:480});
  await page.evaluate(()=>document.documentElement.style.fontSize="200%");
  await start(page);await choose(page,true);await systemBack(page);
  const dialog=page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const noOverflow=async()=>await expect.poll(()=>page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)<=document.documentElement.clientWidth+1)).toBe(true);
  await noOverflow();
  await page.setViewportSize({width:640,height:320});
  await noOverflow();
  await expect(dialog.getByRole("button",{name:"Fortsätt passet"})).toBeFocused();
  await dialog.getByRole("button",{name:"Fortsätt passet"}).click();
  await expect(page.locator('input:checked')).toHaveCount(1);
  await noOverflow();
  expect(await native.rows()).toEqual([]);
});


test("real expanded bundle migrates an existing pilot ledger and continues", async({page,native})=>{
  const oldDir=new URL("../../content/packs/gastronomy-core/",import.meta.url);
  const old=await makeStudyCatalog(JSON.parse(await readFile(new URL("pack.json",oldDir),"utf8")),{mode:"release",readAsset:p=>readFile(new URL(p,oldDir))});
  const oldStore=openNodeSqliteStore(native.database,old);
  const prefix:ReviewEvent[]=[];
  try {
    for(let i=0;i<4;i++){
      const p=planNextQuestion(old,prefix,{sessionId:"pilot-before-expansion",nowMs:t0,logicalStudyDay:"2026-01-03"});
      if(p.kind!=="question")throw Error("No pilot question");
      const q=old.questions.get(p.presentation.questionId)!;
      const e=submitAnswer(old,prefix,{presentation:p.presentation,eventId:"pilot-"+i,selectedOptionId:i%2?q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId:q.correctOptionId,answeredAtMs:t0,logicalStudyDay:"2026-01-03"}).event;
      await oldStore.append({expected:await oldStore.readHead(),event:e});prefix.push(e);
    }
  }finally{oldStore.close();}
  await home(page,4);
  expect(await native.rows()).toEqual(prefix);
  await start(page);await answer(page,true);
  await page.getByRole("button",{name:"Avsluta passet"}).click();
  await page.getByRole("button",{name:"Till startsidan"}).click();
  await home(page,5);
  const rows=await native.rows();
  expect(rows.slice(0,4)).toEqual(prefix);
  expect(rows[4].contentVersion).toBe("0.3.0");
});

test("5D mixed 5B history, lost migration acknowledgement, retry, new photo and new answer",async({page,native})=>{
  const load=async(dir:URL)=>makeStudyCatalog(JSON.parse(await readFile(new URL("pack.json",dir),"utf8")),{mode:"release",readAsset:p=>readFile(new URL(p,dir))});
  const old=await load(new URL("../../content/packs/gastronomy-core/",import.meta.url));
  const middle=await load(new URL("../../content/candidates/gastronomy-core-0.2.0/",import.meta.url));
  let prefix:readonly ReviewEvent[]=[];
  for(const [cat,offset] of [[old,0],[middle,4]] as const){
    const store=openNodeSqliteStore(native.database,cat);
    try{
      for(let i=0;i<4;i++){
        const plan=planNextQuestion(cat,prefix,{sessionId:"5d-before-"+offset,nowMs:t0,logicalStudyDay:"2026-01-03"});
        if(plan.kind!=="question")throw Error();
        const q=cat.questions.get(plan.presentation.questionId)!;
        const result=submitAnswer(cat,prefix,{presentation:plan.presentation,eventId:"5d-event-"+(offset+i),selectedOptionId:i%2?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId)!.optionId,answeredAtMs:t0,logicalStudyDay:"2026-01-03"});
        await store.append({expected:await store.readHead(),event:result.event});prefix=result.events;
      }
    }finally{store.close();}
    if(cat===old)activateNodeExpansion(native.database,validateExpansionSnapshot(old,middle,inspectNodeExpansion(native.database)));
  }
  native.loseExpansionAck=true;
  await page.goto("/");
  await expect(page.getByRole("alert")).toBeVisible();
  expect(await native.rows()).toEqual(prefix);
  await home(page,8);
  await page.getByRole("button",{name:"Bibliotek",exact:true}).click();
  await page.getByRole("searchbox",{name:"Sök begrepp"}).fill("昆布");
  await page.locator(".concept-card").click();
  await expect(page.getByRole("heading",{name:"Kombu",exact:true})).toBeVisible();
  await expect(page.locator(".library-image .image-credit")).toContainText("CC");
  await expect.poll(()=>page.locator(".library-image img").evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth===1024)).toBe(true);
  await page.getByRole("button",{name:"Till träfflistan"}).click();
  await page.getByRole("button",{name:"Till startsidan"}).click();
  expect(await native.rows()).toEqual(prefix);
  await start(page);await answer(page,true);
  await page.getByRole("button",{name:"Avsluta passet"}).click();
  await page.getByRole("button",{name:"Till startsidan"}).click();
  await home(page,9);
  expect((await native.rows()).slice(0,8)).toEqual(prefix);
  expect((await native.rows())[8].contentVersion).toBe("0.3.0");
});
