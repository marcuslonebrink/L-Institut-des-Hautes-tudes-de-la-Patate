import pack from "../content/packs/gastronomy-core/pack.json";
import { makeStudyCatalog } from "../core/study/catalog.ts";
import type { AssetReader } from "../core/content/types.ts";

// Only the release pilot and its local images are bundled. Never load a pack
// from a URL supplied by the user or expose synthetic fixtures to the app.
const urls = import.meta.glob<string>("../content/packs/gastronomy-core/assets/*.{png,jpg,jpeg,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});
const prefix = "../content/packs/gastronomy-core/";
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
export function openBundledPilot() {
  return makeStudyCatalog(pack, { mode: "release", readAsset: readBundledAsset });
}
