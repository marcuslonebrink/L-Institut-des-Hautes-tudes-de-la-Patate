import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
const pack=JSON.parse(await readFile(new URL("../content/candidates/gastronomy-core-0.5.1/pack.json",import.meta.url),"utf8"));
const browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:393,height:873},locale:"sv-SE",offline:true});
const page=await context.newPage();
const errors=[],requests=[];
page.on("pageerror",e=>errors.push(String(e)));
page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
try {
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  assert.match(await page.locator("#scope option").first().innerText(),/Reviderade frågor \(540\)/);
  assert.equal(await page.locator("#available").innerText(),"540 frågor i urvalet");
  assert.ok(await page.locator("#question-image").isVisible());
  assert.equal(await page.locator("#feedback").isVisible(),false);
  await page.locator("#question-img").evaluate(img=>img.decode());
  await page.getByRole("radio").first().check();
  await page.locator("#submit").click();
  assert.ok(await page.locator("#caption .image-credit").isVisible());
  assert.ok(await page.locator("#rationale").innerText());
  // Review the actual text of a translation through the public quiz interface.
  const target=pack.questions.find(q=>q.conceptId==="concept.beurre-blanc"&&q.rationale.includes("vitt smör"));
  const c=pack.concepts.find(c=>c.conceptId===target.conceptId);
  await page.locator("#topic").selectOption(c.topicIds[0]);
  const count=Number.parseInt(await page.locator("#available").innerText(),10);
  let found=false;
  for(let i=0;i<count;i++){
    if(await page.locator("#question-prompt").innerText()===target.prompt){
      assert.equal(await page.locator("#feedback").isVisible(),false);
      const optionId=target.options.find(o=>o.optionId!==target.correctOptionId).optionId;
      await page.locator(`input[value="${optionId}"]`).check();
      await page.locator("#submit").click();
      assert.equal(await page.locator("#feedback-heading").innerText(),"Inte riktigt.");
      assert.equal(await page.locator("#rationale").innerText(),target.rationale);
      assert.match(await page.locator("#rationale").innerText(),/vitt smör/);
      assert.equal(await page.locator(".option.right").count(),1);
      found=true;break;
    }
    await page.locator("#skip").click();
  }
  assert.ok(found,"beurre blanc reached in the revised scope");
  await page.locator("#topic").selectOption("");
  await page.locator("#scope").selectOption("all");
  assert.equal(await page.locator("#available").innerText(),"554 frågor i urvalet");
  await page.locator("#pictures-only").check();
  assert.equal(await page.locator("#available").innerText(),"66 frågor i urvalet");
  await page.locator("#library-tab").click();
  assert.equal(await page.locator("#library-count").innerText(),"124 begrepp");
  await page.locator("#query").fill("大根");
  assert.equal(await page.locator("#library-count").innerText(),"1 begrepp");
  await page.setViewportSize({width:320,height:640});
  await page.evaluate(()=>document.documentElement.style.fontSize="150%");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log("PASS: revised scope, image credits, wrong-answer translation, all-question scope, library and narrow offline browser");
} finally {await browser.close();}
