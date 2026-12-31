/** Test the actual candidate web bundle with a synthetic Capacitor bridge
 * backed by real Node SQLite. This is supplementary, not Android validation. */
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {chromium,expect} from "@playwright/test";
import {preview} from "vite";
import {readEvidenceInputs,snapshotDir} from "../scripts/verify-evidence-manifest.ts";
import {verifyRevisionBank,revisionCatalog,revisionSourceCatalog,revisionTargetPack} from "../core/study/revision-bank.ts";
import {openNodeSqliteStore,inspectNodeExpansion,activateNodeExpansion,inspectNodeRevision,activateNodeRevision} from "../core/storage/node-sqlite.ts";
import {validateExpansionSnapshot} from "../core/study/expansion.ts";
import {REVISION_SCOPE,LEGACY_VERSIONS} from "../core/study/revision-scope.ts";
import {planNextQuestion,submitAnswer,projectStudy} from "../core/study/index.ts";

const {manifestBytes,bytes}=await readEvidenceInputs();
const bank=await verifyRevisionBank({manifestBytes,snapshots:bytes,readAsset:p=>readFile(new URL(p,snapshotDir("0.9.9")))});
const target=revisionCatalog(bank),pack=revisionTargetPack(bank),cats=LEGACY_VERSIONS.map(v=>revisionSourceCatalog(bank,v));
const t0=Date.UTC(2026,0,1);
const server=await preview({preview:{port:4178,host:"127.0.0.1",strictPort:true}});
let browser;
function raw(path){
  const db=new DatabaseSync(path,{readOnly:true});
  try{return db.prepare("SELECT sequence,event_id,presentation_id,body FROM study_event ORDER BY sequence").all();}
  finally{db.close();}
}
async function seed(path,chain){
  let events=[];
  for(const [index,cat] of chain.entries()){
    if(index){
      const old=chain[index-1],s=inspectNodeExpansion(path);
      activateNodeExpansion(path,validateExpansionSnapshot(old,cat,s,cats[0]));
    }
    const store=openNodeSqliteStore(path,cat);
    try{
      for(let i=0;i<5;i++){
        const now=t0+(index*5+i)*86400000;
        const day=new Date(now).toISOString().slice(0,10);
        const plan=planNextQuestion(cat,events,{sessionId:"candidate-history-"+index+"-"+i,nowMs:now,logicalStudyDay:day});
        assert.equal(plan.kind,"question");
        const q=cat.questions.get(plan.presentation.questionId);
        const selectedOptionId=i%2?q.correctOptionId:q.options.find(o=>o.optionId!==q.correctOptionId).optionId;
        const result=submitAnswer(cat,events,{presentation:plan.presentation,eventId:"candidate-history-"+index+"-"+i,selectedOptionId,answeredAtMs:now,logicalStudyDay:day});
        await store.append({expected:await store.readHead(),event:result.event});events=result.events;
      }
    }finally{store.close();}
  }
  return events;
}
async function scenario(chain,loseAck){
  const dir=await mkdtemp(join(tmpdir(),"patate-revision-browser-"));
  const path=join(dir,"study.db"),prefix=await seed(path,chain),before=chain.length?raw(path):[],expectedActivations=chain.length?1:0;
  const page=await browser.newPage({locale:"sv-SE",timezoneId:"Europe/Stockholm",viewport:{width:393,height:873}});
  let activationCount=0,unexpected=[];
  try{
    await page.route("**/*",route=>{if(route.request().url().startsWith("http://127.0.0.1:4178/"))return route.continue();unexpected.push(route.request().url());return route.abort();});
    await page.clock.setFixedTime(new Date(t0+30*86400000));
    await page.exposeFunction("patateTestNativeCall",async(plugin,method,params)=>{
      try{
        assert.equal(plugin,"PatateStudyStore");
        if(method==="inspectRevision")return {ok:true,value:inspectNodeRevision(path)};
        if(method==="activateRevision"){
          const value=activateNodeRevision(path,params);activationCount++;
          if(loseAck){loseAck=false;throw Error("synthetic acknowledgement lost");}
          return {ok:true,value};
        }
        assert.deepEqual(params.scope,REVISION_SCOPE);
        const store=openNodeSqliteStore(path,params.scope);
        try{
          if(method==="open"||method==="readHead")return {ok:true,value:await store.readHead()};
          if(method==="read")return {ok:true,value:await store.read()};
          assert.equal(method,"append");
          return {ok:true,value:await store.append({expected:params.expected,event:params.event})};
        }finally{store.close();}
      }catch(e){return {ok:false,code:e.code??"storage-error"};}
    });
    await page.addInitScript(()=>{
      window.androidBridge={};
      window.Capacitor={
        PluginHeaders:[
          {name:"PatateStudyStore",methods:["open","readHead","read","append","inspectRevision","activateRevision"].map(name=>({name,rtype:"promise"}))},
          {name:"PatateNavigation",methods:[{name:"addListener",rtype:"callback"},{name:"removeListener",rtype:"promise"},{name:"background",rtype:"promise"}]}
        ],
        nativeCallback:()=> "1",
        nativePromise:async(plugin,method,params)=>{
          if(plugin==="PatateNavigation")return;
          const response=await window.patateTestNativeCall(plugin,method,params);
          if(!response.ok)throw Object.assign(Error("Synthetic bridge failure"),{code:response.code});
          return response.value;
        },
      };
    });
    const lost=loseAck;
    await page.goto("http://127.0.0.1:4178/");
    const history=()=>page.locator("dl.study-stats > div").filter({has:page.getByText("Besvarade frågor",{exact:true})}).locator("dd");
    if(lost){
      await expect(page.getByRole("alert")).toBeVisible({timeout:60000});
      assert.deepEqual(raw(path),before);
      await page.getByRole("button",{name:"Försök igen"}).click();
    }
    await expect(history()).toHaveText(String(prefix.length),{timeout:60000});
    assert.equal(activationCount,expectedActivations);
    assert.deepEqual(raw(path),before);
    await page.getByRole("button",{name:"Bibliotek",exact:true}).click();
    await expect(page.getByText("220 begrepp",{exact:true})).toBeVisible();
    if(lost){
      await page.getByRole("searchbox",{name:"Sök begrepp"}).fill("harissa");
      await page.locator(".concept-card").filter({hasText:"Harissa"}).first().click();
      await expect(page.getByRole("heading",{name:"Harissa",exact:true})).toBeVisible();
      await expect(page.locator(".library-image .image-credit").first()).toContainText("CC");
      await expect.poll(()=>page.locator(".library-image img").first().evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
      for(const size of [{width:320,height:780},{width:850,height:800}]){
        await page.setViewportSize(size);
        await expect.poll(()=>page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)<=innerWidth+1)).toBe(true);
        await expect(page.getByRole("heading",{name:"Harissa",exact:true})).toBeVisible();
      }
      await page.setViewportSize({width:393,height:873});
      await page.getByRole("button",{name:"Till träfflistan"}).click();
      await page.getByRole("searchbox",{name:"Sök begrepp"}).fill("Adzjarisk khachapuri");
      await page.locator(".concept-card").filter({hasText:"Adzjarisk khachapuri"}).click();
      await expect(page.getByRole("heading",{name:"Adzjarisk khachapuri",exact:true})).toBeVisible();
      await expect(page.locator(".term-list dt")).toHaveText(["Georgiska","Engelska"]);
      await expect(page.locator('.term-list dd span[lang="ka"]')).toHaveText("აჭარული ხაჭაპური");
      for(const size of [{width:320,height:780},{width:850,height:800}]){
        await page.setViewportSize(size);
        await expect.poll(()=>page.evaluate(()=>Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)<=innerWidth+1)).toBe(true);
      }
      await page.setViewportSize({width:393,height:873});
      await page.getByRole("button",{name:"Till träfflistan"}).click();
      assert.deepEqual(raw(path),before);
    }
    await page.getByRole("button",{name:"Till startsidan"}).click();
    await page.getByRole("button",{name:prefix.length?"Fortsätt träna":"Börja träna",exact:true}).click();
    const question=page.locator("h2.question-title");
    await expect(question).toBeVisible();
    const prompt=await question.innerText();
    const img=page.locator(".question-image img");
    const alt=await img.count()?await img.getAttribute("alt"):null;
    const q=pack.questions.find(q=>q.prompt===prompt&&(q.assetId?pack.assets.find(a=>a.assetId===q.assetId).neutralAltText===alt:alt===null));
    assert.ok(q);
    const correct=q.options.find(o=>o.optionId===q.correctOptionId);
    await page.getByRole("radio",{name:correct.text,exact:true}).check();
    await page.getByRole("button",{name:"Bekräfta svar"}).click();
    await expect(page.getByText("Svaret är sparat.",{exact:true})).toBeVisible();
    await expect(page.getByText(q.rationale,{exact:true})).toBeVisible();
    await page.getByRole("button",{name:"Avsluta passet"}).click();
    await page.getByRole("button",{name:"Till startsidan"}).click();
    await expect(history()).toHaveText(String(prefix.length+1));
    await page.reload();
    await expect(history()).toHaveText(String(prefix.length+1),{timeout:60000});
    assert.equal(activationCount,expectedActivations);
    const rows=raw(path);
    assert.deepEqual(rows.slice(0,before.length),before);
    const events=rows.map(r=>JSON.parse(r.body));
    assert.equal(events.at(-1).contentVersion,"0.9.9");
    assert.equal(events.at(-1).correct,true);
    projectStudy(target,events);
    assert.deepEqual(unexpected,[]);
    console.log("PASS: "+(chain.length?chain.map(c=>c.contentVersion).join(" → ")+" → 0.9.9":"fresh 0.9.9")+", "+prefix.length+" exact raw rows, real UI answer, restart"+(lost?", lost commit acknowledgement recovered":""));
  }finally{await page.close();await rm(dir,{recursive:true,force:true});}
}
try{
  browser=await chromium.launch();
  await scenario([],false);
  for(const cat of cats)await scenario([cat],false);
  await scenario(cats,true);
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
