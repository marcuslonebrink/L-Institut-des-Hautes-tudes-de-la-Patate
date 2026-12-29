/** Browser smoke test of the standalone preview, separate from app tests. */
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const file=process.argv[2];if(!file)throw Error("Usage: node tests/expansion-preview-check.mjs path.html");
const browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:393,height:873},locale:"sv-SE",offline:true});
const page=await context.newPage();
const errors=[],requests=[];
page.on("pageerror",e=>errors.push(String(e)));
page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
try{
  await page.goto(pathToFileURL(resolve(file)).href);
  await page.locator("#question-prompt").waitFor();
  assert.ok(await page.locator("#question-prompt").innerText());
  assert.equal(await page.locator("#available").innerText(),"156 frågor i urvalet");
  assert.ok(await page.locator("#question-image").isVisible());
  assert.equal(await page.locator("#caption").isVisible(),false);
  assert.equal(await page.locator("#feedback").isVisible(),false);
  assert.equal(await page.getByRole("radio").count(),4);
  assert.equal(await page.locator("#submit").isEnabled(),false);
  // Examine every new illustration via actual display, with no correct option,
  // caption or explanation rendered until confirmation.
  await page.locator("#pictures-only").check();
  assert.equal(await page.locator("#available").innerText(),"16 frågor i urvalet");
  const seen=new Set();
  for(let i=0;i<16;i++){
    const prompt=await page.locator("#question-prompt").innerText();
    seen.add(prompt);
    await page.locator("#question-img").evaluate(img=>img.decode());
    assert.ok(await page.locator("#question-img").evaluate(img=>img.complete&&img.naturalWidth===1024));
    assert.ok(await page.locator("#question-img").getAttribute("alt"));
    assert.equal(await page.locator("#caption").isVisible(),false);
    assert.equal(await page.locator("#caption .image-credit").count(),0);
    assert.equal(await page.locator("#feedback").isVisible(),false);
    assert.equal(await page.getByRole("radio").count(),4);
    await page.getByRole("radio").first().check();
    await page.locator("#submit").click();
    assert.equal(await page.locator("#feedback").isVisible(),true);
    assert.equal(await page.locator("#caption").isVisible(),true);
    assert.match(await page.locator("#caption .image-credit").innerText(),/Foto:.*CC/);
    assert.equal(await page.locator("#caption .image-credit a").count(),2);
    assert.match(await page.locator("#caption .image-credit a").first().getAttribute("href"),/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    assert.match(await page.locator("#caption .image-credit a").last().getAttribute("href"),/^https:\/\/creativecommons\.org\//);
    assert.ok(await page.locator("#rationale").innerText());
    assert.equal(await page.locator(".option.right").count(),1);
    await page.locator("#next").click();
  }
  assert.equal(seen.size,16);
  assert.match(await page.locator("#answered").innerText(),/^16 besvarade/);
  await page.locator("#scope").selectOption("all");
  assert.equal(await page.locator("#available").innerText(),"18 frågor i urvalet");
  await page.locator("#pictures-only").uncheck();
  assert.equal(await page.locator("#available").innerText(),"218 frågor i urvalet");
  await page.locator("#library-tab").click();
  assert.equal(await page.locator("#library-count").innerText(),"52 begrepp");
  await page.locator("#query").fill("大根");
  assert.equal(await page.locator("#library-count").innerText(),"1 begrepp");
  await page.locator("#concept-list button").click();
  assert.equal(await page.locator("#concept-heading").innerText(),"Daikon");
  await page.locator("#library-pictures img").evaluate(img=>img.decode());
  assert.ok(await page.locator("#concept-sources a").count());
  assert.equal(await page.locator("#library-pictures .image-credit a").count(),2);
  await page.locator("#library-back").click();
  assert.equal(await page.locator("#query").inputValue(),"大根");
  await page.locator("#query").fill("طحينة");
  assert.equal(await page.locator("#library-count").innerText(),"1 begrepp");
  await page.locator("#query").fill("");
  await page.locator("#library-topic").selectOption("topic.baking");
  assert.equal(await page.locator("#library-count").innerText(),"4 begrepp");
  // Responsive width and DOM font stress, not native Android.
  await page.setViewportSize({width:320,height:640});
  await page.evaluate(()=>document.documentElement.style.fontSize="150%");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  await page.locator("#quiz-tab").click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests,[]);
  console.log("PASS: standalone offline preview; all 16 licensed photos decoded in context; answers/captions/credits after submit, 218 questions, 52 concepts, Swedish/Japanese/Arabic search, large text, narrow layout, no HTTP requests.");
  // Internal visual inspection; optional screenshot path.
  if(process.env.PATATE_PREVIEW_SCREENSHOT){
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>document.documentElement.style.fontSize="100%");
    await page.locator("#pictures-only").check();
    await page.locator("#scope").selectOption("new");
    await page.screenshot({path:process.env.PATATE_PREVIEW_SCREENSHOT,fullPage:true});
  }
}finally{await browser.close()}
