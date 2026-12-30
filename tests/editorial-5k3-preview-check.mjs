import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
const pack=JSON.parse(await readFile(new URL("../content/candidates/gastronomy-core-0.9.3/pack.json",import.meta.url),"utf8"));
const old=JSON.parse(await readFile(new URL("../content/candidates/gastronomy-core-0.9.2/pack.json",import.meta.url),"utf8"));
const prior=new Map(old.questions.map(q=>[q.questionId,q]));
const revised=pack.questions.filter(q=>q.revision!==prior.get(q.questionId).revision);
const browser=await chromium.launch();
const context=await browser.newContext({viewport:{width:393,height:873},locale:"sv-SE",offline:true});
const page=await context.newPage(),errors=[],requests=[];
page.on("pageerror",e=>errors.push(String(e)));
page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
try{
  await page.goto(pathToFileURL(resolve(process.argv[2])).href);
  assert.match(await page.locator("#scope option").first().innerText(),/Reviderade frågor \(71\)/);
  assert.equal(await page.locator("#available").innerText(),"71 frågor i urvalet");
  const seen=new Set(),pictures=new Set();
  for(let i=0;i<revised.length;i++){
    const prompt=await page.locator("#question-prompt").innerText();
    const q=revised.find(q=>q.prompt===prompt);
    assert.ok(q&&!seen.has(q.questionId),prompt);seen.add(q.questionId);
    assert.equal(await page.locator("#feedback").isVisible(),false);
    assert.equal(await page.locator("#caption").isVisible(),false);
    assert.equal(await page.getByRole("radio").count(),4);
    assert.equal(await page.locator("#submit").isEnabled(),false);
    if(q.assetId){
      const a=pack.assets.find(a=>a.assetId===q.assetId);pictures.add(q.questionId);
      assert.equal(await page.locator("#question-image").isVisible(),true);
      await page.locator("#question-img").evaluate(img=>img.decode());
      assert.ok(await page.locator("#question-img").evaluate(img=>img.complete&&img.naturalWidth>0));
      assert.equal(await page.locator("#question-img").getAttribute("alt"),a.neutralAltText);
    }else assert.equal(await page.locator("#question-image").isVisible(),false);
    const correct=i%2===0;
    const chosen=correct?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId).optionId;
    await page.locator(`input[value="${chosen}"]`).check();
    await page.locator("#submit").click();
    assert.equal(await page.locator("#feedback").isVisible(),true);
    assert.equal(await page.locator("#rationale").innerText(),q.rationale);
    assert.equal(await page.locator(".option.right input").getAttribute("value"),q.correctOptionId);
    if(q.assetId){
      const a=pack.assets.find(a=>a.assetId===q.assetId);
      assert.equal(await page.locator("#caption").isVisible(),true);
      assert.ok((await page.locator("#caption").innerText()).includes(a.postAnswerDescription));
      assert.ok((await page.locator("#caption .image-credit").innerText()).includes(a.rights.attribution));
      if(a.origin==="third-party"){
        assert.equal(await page.locator("#caption .image-credit a").count(),2);
        assert.match(await page.locator("#caption .image-credit a").first().getAttribute("href"),/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
        assert.match(await page.locator("#caption .image-credit a").last().getAttribute("href"),/^https:\/\/creativecommons\.org\//);
      }else assert.equal(await page.locator("#caption .image-credit a").count(),0);
    }
    await page.locator("#next").click();
  }
  assert.equal(seen.size,71);assert.equal(pictures.size,20);
  await page.locator("#scope").selectOption("all");
  assert.equal(await page.locator("#available").innerText(),"1022 frågor i urvalet");
  await page.locator("#pictures-only").check();
  assert.equal(await page.locator("#available").innerText(),"229 frågor i urvalet");
  await page.locator("#topic").selectOption("topic.science");
  assert.equal(await page.locator("#available").innerText(),"22 frågor i urvalet");
  await page.locator("#pictures-only").uncheck();
  assert.equal(await page.locator("#available").innerText(),"103 frågor i urvalet");
  await page.locator("#library-tab").click();
  assert.equal(await page.locator("#library-count").innerText(),"220 begrepp");
  await page.locator("#query").fill("beurre blanc");
  assert.ok(Number.parseInt(await page.locator("#library-count").innerText(),10)>=1);
  await page.locator("#query").fill("Temperering av choklad");
  await page.locator("#concept-list button").filter({hasText:"Temperering av choklad"}).first().click();
  assert.equal(await page.locator("#concept-heading").innerText(),"Temperering av choklad");
  assert.equal(await page.locator("#library-pictures img").count(),2);
  for(const img of await page.locator("#library-pictures img").all())await img.evaluate(i=>i.decode());
  await page.setViewportSize({width:320,height:640});
  await page.evaluate(()=>document.documentElement.style.fontSize="150%");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log("PASS: 71 revised questions answered in offline browser; 20 image-bearing revisions decoded; feedback and credits after submit; full bank, original terms, topic filters, library, 320px/150% text, zero HTTP requests.");
}finally{await browser.close();}
