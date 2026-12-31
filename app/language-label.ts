/** Swedish display names for the BCP 47 tags in the terminology bank.
 * Keep the original tags in the data and in HTML's lang attribute. */
const languageNames: Readonly<Record<string, string>> = Object.freeze({
  ar: "Arabiska",
  az: "Azerbajdzjanska",
  ca: "Katalanska",
  de: "Tyska",
  el: "Grekiska",
  en: "Engelska",
  es: "Spanska",
  fa: "Persiska",
  fr: "Franska",
  he: "Hebreiska",
  hi: "Hindi",
  id: "Indonesiska",
  it: "Italienska",
  ja: "Japanska",
  "ja-Latn": "Japanska (latinsk skrift)",
  ka: "Georgiska",
  ko: "Koreanska",
  la: "Latin",
  nl: "Nederländska",
  oc: "Occitanska",
  qu: "Quechua",
  sv: "Svenska",
  ta: "Tamil",
  tr: "Turkiska",
  zh: "Kinesiska",
});

export function hasLanguageLabel(tag: string): boolean {
  return Object.hasOwn(languageNames, tag);
}

export function languageLabel(tag: string): string {
  return hasLanguageLabel(tag) ? languageNames[tag] : "Okänt språk";
}
