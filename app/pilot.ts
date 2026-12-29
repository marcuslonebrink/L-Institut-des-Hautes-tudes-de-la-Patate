import previous from "../content/packs/gastronomy-core/pack.json";
import intermediate from "../content/candidates/gastronomy-core-0.2.0/pack.json";
import pack from "../content/candidates/gastronomy-core-0.3.0/pack.json";
import { assertAdditiveExpansion } from "../core/study/expansion.ts";
import type { ContentPack } from "../core/content/types.ts";
import { makeKnowledgeLibrary } from "../core/library/index.ts";
import { makeStudyCatalog } from "../core/study/catalog.ts";
import { openStudyRuntime } from "../core/study/runtime.ts";
import { openAndroidStudyStore } from "./android-store.ts";
import { imageCredit, type ImageCredit } from "../core/content/image-credits.ts";
import type { AssetReader } from "../core/content/types.ts";

// Only the release expansion and its local images are bundled. Never load a pack
// from a URL supplied by the user or expose synthetic fixtures to the app.
const urls = import.meta.glob<string>("../content/candidates/gastronomy-core-0.3.0/assets/*.{png,jpg,jpeg,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});
const prefix = "../content/candidates/gastronomy-core-0.3.0/";
export function bundledAssetUrl(path: string): string | undefined {
  return Object.hasOwn(urls, prefix + path) ? urls[prefix + path] : undefined;
}
export const readBundledAsset: AssetReader = async (path) => {
  const url = bundledAssetUrl(path);
  if (!url) return null;
  const response = await fetch(url);
  if (!response.ok) return null;
  return new Uint8Array(await response.arrayBuffer());
};
async function validatedCatalogs(){
  const [old,middle,next]=await Promise.all([previous,intermediate,pack].map(p=>makeStudyCatalog(p,{mode:"release",readAsset:readBundledAsset})));
  assertAdditiveExpansion(previous as ContentPack,intermediate as ContentPack);
  assertAdditiveExpansion(intermediate as ContentPack,pack as ContentPack);
  assertAdditiveExpansion(previous as ContentPack,pack as ContentPack);
  return {old,middle,next};
}
export async function openBundledPilot() { return (await validatedCatalogs()).next; }

export function bundledImage(assetId: string): { url: string; alt: string; description: string; credit: ImageCredit } | undefined {
  const item = pack.assets.find(asset => asset.assetId === assetId);
  if (!item) return undefined;
  const url = bundledAssetUrl(item.path);
  return url ? { url, alt: item.neutralAltText, description: item.postAnswerDescription, credit: imageCredit(item) } : undefined;
}


/** Validate the actual bundled images before opening a persistent ledger.
 * Runtime validates again and privately owns the catalog. No web fallback. */
export async function openBundledStudy() {
  const expansion = await validatedCatalogs();
  const library = await makeKnowledgeLibrary(pack, readBundledAsset);
  const store = await openAndroidStudyStore({ packId: library.packId, contentVersion: library.contentVersion }, expansion);
  const runtime = await openStudyRuntime(pack, { store, readAsset: readBundledAsset });
  return { runtime, library, concepts: library.entries.length, questions: pack.questions.length, contentVersion: library.contentVersion };
}
