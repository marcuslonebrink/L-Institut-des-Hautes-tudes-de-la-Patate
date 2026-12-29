import type { ImageCredit } from "../core/content/image-credits.ts";

export function PictureCredit({credit}: {credit: ImageCredit}) {
  return <span className="image-credit">
    {credit.attribution}
    {credit.sourceUrl && <> · <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer">Originalbild</a></>}
    {credit.licenseUrl && <> · <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer">{credit.licenseLabel}</a></>}
  </span>;
}
