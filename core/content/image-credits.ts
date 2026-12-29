import type { Asset } from "./types.ts";

export type ImageCredit = Readonly<{
  attribution: string;
  sourceUrl?: string;
  licenseLabel?: string;
  licenseUrl?: string;
}>;

// Treat metadata as data. Only explicitly verified HTTPS file pages and CC
// deed URLs are linkable. The title/author/change note is always plain text.
export function imageCredit(asset: { rights: Pick<Asset["rights"], "attribution" | "licenseOrPermission">; sourceUrl?: string }): ImageCredit {
  const match = /^(CC(?:0 1\.0| BY(?:-SA)? [234]\.[05])) \((https:\/\/creativecommons\.org\/(?:licenses\/(?:by|by-sa)\/[234]\.[05]|publicdomain\/zero\/1\.0)\/)\)$/.exec(asset.rights.licenseOrPermission);
  let sourceUrl: string | undefined;
  try {
    if (asset.sourceUrl) {
      const url = new URL(asset.sourceUrl);
      if (url.protocol === "https:" && !url.username && !url.password) sourceUrl = url.href;
    }
  } catch { /* leave invalid source unlinked */ }
  return Object.freeze({
    attribution: asset.rights.attribution,
    ...(sourceUrl ? { sourceUrl } : {}),
    ...(match ? { licenseLabel: match[1], licenseUrl: match[2] } : {}),
  });
}
