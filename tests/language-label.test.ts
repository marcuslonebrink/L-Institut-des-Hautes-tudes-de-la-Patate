import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { hasLanguageLabel, languageLabel } from "../app/language-label.ts";
import type { ContentPack } from "../core/content/types.ts";

test("terminology labels distinguish Georgian from Azerbaijani and preserve script names", () => {
  assert.equal(languageLabel("ka"), "Georgiska");
  assert.equal(languageLabel("az"), "Azerbajdzjanska");
  assert.equal(languageLabel("en"), "Engelska");
  assert.equal(languageLabel("ja-Latn"), "Japanska (latinsk skrift)");
  for (const tag of ["zz", "", "__proto__", "constructor"]) {
    assert.equal(hasLanguageLabel(tag), false);
    assert.equal(languageLabel(tag), "Okänt språk");
  }
});

test("every original-term language in the published and candidate banks has a Swedish label", async () => {
  const candidates = new URL("../content/candidates/", import.meta.url);
  const packs = [new URL("../content/packs/gastronomy-core/pack.json", import.meta.url)];
  for (const entry of await readdir(candidates, {withFileTypes: true})) {
    if (entry.isDirectory() && entry.name.startsWith("gastronomy-core-")) {
      packs.push(new URL(`${entry.name}/pack.json`, candidates));
    }
  }
  for (const path of packs) {
    const pack: ContentPack = JSON.parse(await readFile(path, "utf8"));
    for (const concept of pack.concepts) for (const term of concept.originalTerms) {
      assert.ok(hasLanguageLabel(term.language), `${pack.contentVersion}: ${concept.conceptId} saknar språkbenämning för ${term.language}`);
      assert.notEqual(languageLabel(term.language), term.language);
      assert.notEqual(languageLabel(term.language), "Okänt språk");
    }
  }
});
