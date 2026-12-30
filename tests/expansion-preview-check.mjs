/** Browser smoke test of the standalone preview, separate from app tests. */
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const version=process.argv[3]??"0.2.0";
const expected={"0.2.0":{added:156,newPhotos:16,images:18,questions:218,concepts:52,baking:4},"0.3.0":{added:112,newPhotos:16,images:34,questions:330,concepts:76,baking:9},"0.4.0":{added:112,newPhotos:16,images:50,questions:442,concepts:100,baking:10},"0.5.0":{added:112,newPhotos:16,images:66,questions:554,concepts:124,baking:12},"0.6.0":{added:117,newPhotos:25,images:92,questions:671,concepts:148,baking:13},"0.7.0":{added:117,newPhotos:28,images:120,questions:788,concepts:172,baking:17},"0.8.0":{added:117,newPhotos:36,images:156,questions:905,concepts:196,baking:21},"0.9.0":{added:117,newPhotos:34,images:190,questions:1022,concepts:220,baking:24}}[version];
if(!expected)throw Error("Unknown candidate version");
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
  assert.equal(await page.locator("#available").innerText(),expected.added+" frågor i urvalet");
  assert.ok(await page.locator("#question-image").isVisible());
  assert.equal(await page.locator("#caption").isVisible(),false);
  assert.equal(await page.locator("#feedback").isVisible(),false);
  assert.equal(await page.getByRole("radio").count(),4);
  assert.equal(await page.locator("#submit").isEnabled(),false);
  // Examine every new illustration via actual display, with no correct option,
  // caption or explanation rendered until confirmation.
  await page.locator("#pictures-only").check();
  assert.equal(await page.locator("#available").innerText(),expected.newPhotos+" frågor i urvalet");
  const seen=new Set();
  for(let i=0;i<expected.newPhotos;i++){
    const prompt=await page.locator("#question-prompt").innerText();
    seen.add(prompt+"|"+await page.locator("#question-img").getAttribute("src"));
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
  assert.equal(seen.size,expected.newPhotos);
  assert.match(await page.locator("#answered").innerText(),new RegExp("^"+expected.newPhotos+" besvarade"));
  await page.locator("#scope").selectOption("all");
  assert.equal(await page.locator("#available").innerText(),expected.images+" frågor i urvalet");
  await page.locator("#pictures-only").uncheck();
  assert.equal(await page.locator("#available").innerText(),expected.questions+" frågor i urvalet");
  await page.locator("#library-tab").click();
  assert.equal(await page.locator("#library-count").innerText(),expected.concepts+" begrepp");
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
  if(["0.3.0","0.4.0","0.5.0"].includes(version)){
    for(const term of ["고추장","湯種","昆布","هريسة"]){
      await page.locator("#query").fill(term);
      assert.equal(await page.locator("#library-count").innerText(),"1 begrepp",term);
    }
  }
  if(["0.4.0","0.5.0"].includes(version)){
    for(const term of ["Χαλλούμι","김치","पनीर","azafrán"]){
      await page.locator("#query").fill(term);
      assert.equal(await page.locator("#library-count").innerText(),"1 begrepp",term);
    }
  }
  if(version==="0.5.0"){
    for(const term of ["枝豆","小白菜","chicon","비빔밥","おにぎり","இட்லி","தோசை"]){
      await page.locator("#query").fill(term);
      assert.equal(await page.locator("#library-count").innerText(),"1 begrepp",term);
    }
  }
  await page.locator("#query").fill("");
  await page.locator("#library-topic").selectOption("topic.baking");
  assert.equal(await page.locator("#library-count").innerText(),expected.baking+" begrepp");
  // Responsive width and DOM font stress, not native Android.
  await page.setViewportSize({width:320,height:640});
  await page.evaluate(()=>document.documentElement.style.fontSize="150%");
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  await page.locator("#quiz-tab").click();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests,[]);
  console.log(`PASS: offline preview ${version}; all ${expected.newPhotos} new illustrated questions decoded in context; feedback/credits after submit; ${expected.questions} questions, ${expected.concepts} concepts; original terms, large text, narrow layout, no HTTP requests.`);
  // Internal visual inspection; optional screenshot path.
  if(process.env.PATATE_PREVIEW_SCREENSHOT){
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>document.documentElement.style.fontSize="100%");
    await page.locator("#pictures-only").check();
    await page.locator("#scope").selectOption("new");
    await page.screenshot({path:process.env.PATATE_PREVIEW_SCREENSHOT,fullPage:true});
  }
}finally{await browser.close()}
