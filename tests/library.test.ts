import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import type { ContentPack } from "../core/content/types.ts";
import { makeKnowledgeLibrary, normalizeLibrarySearch } from "../core/library/index.ts";

const directory = new URL("../content/packs/gastronomy-core/",import.meta.url);
const pack: ContentPack = JSON.parse(await readFile(new URL("pack.json",directory),"utf8"));
const readAsset = (path:string) => readFile(new URL(path,directory));
const library = await makeKnowledgeLibrary(pack,readAsset);
const names = (query:string,topic:string|null=null) => library.search(query,topic).map(c=>c.title);

test("library projects every approved concept exactly once and all topics, without question or history handles",()=>{
  assert.equal(library.entries.length,20);
  assert.equal(library.topics.length,6);
  assert.equal(new Set(library.entries.map(e=>e.id)).size,20);
  assert.equal(library.topics.reduce((n,t)=>n+t.count,0),20);
  assert.equal(library.contentVersion,"0.1.1");
  assert.ok(!("questions" in library) && !("runtime" in library));
  for (const e of library.entries) {
    const original = pack.concepts.find(c=>c.conceptId===e.id)!;
    assert.equal(e.explanation,original.explanation);
    assert.deepEqual(e.sources.map(s=>s.id),original.sourceIds);
    assert.deepEqual(e.prerequisites.map(p=>p.id),original.prerequisiteIds);
    assert.deepEqual(e.images.map(i=>i.id),original.assetIds);
    assert.equal(library.get(e.id),e);
    assert.ok(!("correctOptionId" in e) && !("questionIds" in e));
  }
  assert.equal(library.get("missing"),undefined);
});
test("accent, case, punctuation, synonyms, French and Japanese original term search",()=>{
  assert.equal(normalizeLibrarySearch("  SAUTÉ — réDUCTION!  "),"saute reduction");
  assert.equal(normalizeLibrarySearch("だし"),"だし");
  assert.equal(normalizeLibrarySearch("うま味"),"うま味");
  assert.deepEqual(names("saute"),["Sautering"]);
  assert.deepEqual(names("FORVALLNING"),["Blanchering"]);
  assert.deepEqual(names("reduction"),["Reduktion"]);
  assert.deepEqual(names("だし"),["Dashi"]);
  assert.deepEqual(names("うま味"),["Umami"]);
  assert.deepEqual(names("starkelsens svallning"),["Stärkelsegelatinisering"]);
  assert.deepEqual(names("waxY POTATO"),["Fast och mjölig potatis"]);
});
test("search is AND across tokens, subject filters intersect, empty and unknown filters fail closed",()=>{
  assert.equal(names("fond såser")[0],"Fond");
  assert.deepEqual(names("fonD","topic.heat"),[]);
  assert.equal(names("","topic.science").length,5);
  assert.equal(names("tillagningsmetoder").length,5);
  assert.equal(names("").length,20);
  assert.equal(names("   — ").length,20);
  assert.deepEqual(names("zz__okänt"),[]);
  assert.deepEqual(names("","unknown-topic"),[]);
  assert.deepEqual(names("roux juli"),[]);
});
test("exact title ranks first, Swedish alphabetic default and repeated searches deterministic",()=>{
  assert.equal(names("fond")[0],"Fond");
  assert.deepEqual(names(""),[...names("")].sort(new Intl.Collator("sv-SE",{sensitivity:"base"}).compare));
  assert.deepEqual(names("mat"),names("mat"));
});
test("detail image and source metadata resolve, link only HTTPS after release validation",()=>{
  const entry = library.get("concept.julienne")!;
  assert.equal(entry.images.length,1);
  assert.match(entry.images[0].caption,/Julienne/);
  assert.ok(entry.images[0].alt);
  assert.ok(entry.images[0].attribution);
  assert.deepEqual(entry.prerequisites.map(p=>p.title),["Mise en place"]);
  for (const e of library.entries) for (const source of e.sources) {
    if(source.url) assert.equal(new URL(source.url).protocol,"https:");
    assert.ok(source.publisher && source.section && source.editionOrDate);
  }
});
test("read-only entries, terms, source/asset metadata and search arrays cannot be mutated",()=>{
  const e=library.get("concept.julienne")!;
  assert.ok(Object.isFrozen(library) && Object.isFrozen(library.entries) && Object.isFrozen(e));
  for(const a of [e.aliases,e.terms,e.topics,e.prerequisites,e.sources,e.images,library.topics,library.search("julienne")])
    assert.ok(Object.isFrozen(a));
  for(const o of [...e.terms,...e.topics,...e.prerequisites,...e.sources,...e.images]) assert.ok(Object.isFrozen(o));
  assert.throws(()=>Object.assign(e,{title:"Changed"}),TypeError);
  assert.equal(library.get("concept.julienne")!.title,"Julienne");
});
test("library rejects unapproved concepts, missing references, fixtures and damaged or missing illustrations",async()=>{
  for (const mutate of [
    (p:ContentPack)=>{p.concepts[0].reviewStatus="draft";},
    (p:ContentPack)=>{p.concepts[0].sourceIds=["source.nonexistent"];},
    (p:ContentPack)=>{p.purpose="fixture";},
  ]) {
    const broken=structuredClone(pack);mutate(broken);
    await assert.rejects(makeKnowledgeLibrary(broken,readAsset),{code:"invalid-catalog"});
  }
  await assert.rejects(makeKnowledgeLibrary(pack,async()=>null),{code:"invalid-catalog"});
  await assert.rejects(makeKnowledgeLibrary(pack,async path=>{const b=await readAsset(path);b[0]^=1;return b;}),{code:"invalid-catalog"});
});
