/** Check actual production-mode web bundle, served locally with external network blocked. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile,readdir} from "node:fs/promises";
import {chromium} from "@playwright/test";
import {preview} from "vite";
import {readEvidenceInputs} from "../scripts/verify-evidence-manifest.ts";
const {manifestBytes,bytes}=await readEvidenceInputs();
const hash=b=>createHash("sha256").update(b).digest("hex");
const assets=await readdir(new URL("../dist/assets/",import.meta.url));
const packed=await Promise.all(assets.filter(n=>n.endsWith(".json")).map(n=>readFile(new URL("../dist/assets/"+n,import.meta.url))));
for(const b of [manifestBytes,...bytes.values()])assert.ok(packed.some(p=>hash(p)===hash(b)),"Missing unmodified reviewed bundle bytes");
const server=await preview({preview:{port:4177,host:"127.0.0.1",strictPort:true}});
let browser;
try{
  browser=await chromium.launch();
  const page=await browser.newPage();
  const external=[],errors=[];
  await page.route("**/*",route=>{if(route.request().url().startsWith("http://127.0.0.1:4177/"))return route.continue();external.push(route.request().url());return route.abort();});
  page.on("pageerror",error=>errors.push(String(error)));
  await page.goto("http://127.0.0.1:4177/");
  await page.getByText("Det lokala kunskapspaketet är tekniskt validerat.").waitFor({timeout:60000});
  for(const value of ["1022","220","0.9.9"])await page.getByText(value,{exact:true}).waitFor();
  await page.getByText("Institut de la Patate · Testversion 0.9.9-rc.1",{exact:true}).waitFor();
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  console.log("PASS: exact manifest and four snapshots, actual bundle validates 1022 questions / 220 concepts with no external requests.");
}finally{await browser?.close();await new Promise(r=>server.httpServer.close(r));}
