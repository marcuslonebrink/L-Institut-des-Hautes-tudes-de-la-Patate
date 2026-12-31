/** Build-selected 5L.2 revision candidate. The normal 0.3.0 distribution
 * still imports pilot.ts. Every candidate byte comes from this local bundle. */
import pilotUrl from "../content/packs/gastronomy-core/pack.json?url";
import middleUrl from "../content/candidates/gastronomy-core-0.2.0/pack.json?url";
import activeUrl from "../content/candidates/gastronomy-core-0.3.0/pack.json?url";
import targetUrl from "../content/candidates/gastronomy-core-0.9.9/pack.json?url";
import manifestUrl from "../docs/EVIDENCE-DECISIONS-5L1.json?url";
import {imageCredit,type ImageCredit} from "../core/content/image-credits.ts";
import {verifyRevisionBank,revisionCatalog,revisionTargetPack,type VerifiedRevisionBank} from "../core/study/revision-bank.ts";
import {openRevisionStudyRuntime} from "../core/study/runtime.ts";
import {makeKnowledgeLibrary} from "../core/library/index.ts";
import {openAndroidRevisionStudyStore} from "./android-store.ts";
import type {Asset,AssetReader} from "../core/content/types.ts";

const urls=import.meta.glob<string>("../content/candidates/gastronomy-core-0.9.9/assets/*.{png,jpg,jpeg,webp}",{eager:true,query:"?url",import:"default"});
const prefix="../content/candidates/gastronomy-core-0.9.9/";
export function bundledAssetUrl(path:string):string|undefined{
  return Object.hasOwn(urls,prefix+path)?urls[prefix+path]:undefined;
}
async function readBytes(url:string):Promise<Uint8Array>{
  const r=await fetch(url);if(!r.ok)throw Error("Bundlad kunskapsfil saknas");
  return new Uint8Array(await r.arrayBuffer());
}
export const readBundledAsset:AssetReader=async path=>{
  const url=bundledAssetUrl(path);if(!url)return null;
  try{return await readBytes(url);}catch{return null;}
};
let bankPromise:Promise<VerifiedRevisionBank>|undefined;
let assets:ReadonlyMap<string,Asset>=new Map();
function validatedBank(){
  if(!bankPromise)bankPromise=(async()=>{
    const [manifestBytes,pilot,middle,active,target]=await Promise.all([manifestUrl,pilotUrl,middleUrl,activeUrl,targetUrl].map(readBytes));
    const bank=await verifyRevisionBank({manifestBytes,snapshots:new Map([["0.1.1",pilot],["0.2.0",middle],["0.3.0",active],["0.9.9",target]]),readAsset:readBundledAsset});
    assets=new Map(revisionTargetPack(bank).assets.map(a=>[a.assetId,a]));return bank;
  })().catch(e=>{bankPromise=undefined;throw e;});
  return bankPromise;
}
export async function openBundledPilot(){return revisionCatalog(await validatedBank());}
export function bundledImage(assetId:string):{url:string;alt:string;description:string;credit:ImageCredit}|undefined{
  const a=assets.get(assetId);if(!a)return undefined;const url=bundledAssetUrl(a.path);
  return url?{url,alt:a.neutralAltText,description:a.postAnswerDescription,credit:imageCredit(a)}:undefined;
}
export async function openBundledStudy(){
  const bank=await validatedBank(),pack=revisionTargetPack(bank);
  const library=await makeKnowledgeLibrary(pack,readBundledAsset);
  const store=await openAndroidRevisionStudyStore(bank);
  const runtime=await openRevisionStudyRuntime(bank,store);
  return {runtime,library,concepts:library.entries.length,questions:pack.questions.length,contentVersion:library.contentVersion};
}
