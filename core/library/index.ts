import { validateContentPack } from "../content/validator.ts";
import type { AssetReader, ContentPack } from "../content/types.ts";
import { imageCredit, type ImageCredit } from "../content/image-credits.ts";
import { StudyError } from "../study/types.ts";

export type LibraryTopic = Readonly<{ id: string; title: string; count: number }>;
export type LibraryTerm = Readonly<{ text: string; language: string }>;
export type LibrarySource = Readonly<{
  id: string; title: string; publisher: string; editionOrDate: string; section: string; url?: string;
}>;
export type LibraryImage = Readonly<{ id: string; path: string; alt: string; caption: string; attribution: string; credit: ImageCredit }>;
export type LibraryLink = Readonly<{ id: string; title: string }>;
export type LibraryEntry = Readonly<{
  id: string; title: string; aliases: readonly string[]; terms: readonly LibraryTerm[];
  topicIds: readonly string[]; topics: readonly LibraryLink[];
  objective: string; explanation: string; prerequisites: readonly LibraryLink[];
  sources: readonly LibrarySource[]; images: readonly LibraryImage[];
}>;

const collator = new Intl.Collator("sv-SE", { sensitivity: "base" });
const compareEntries = (a: LibraryEntry, b: LibraryEntry) => collator.compare(a.title, b.title) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Accent/case insensitive for Latin text, preserving Japanese and other script marks.
 * Punctuation and whitespace are word delimiters; no arbitrary regex or fuzzy matches. */
export function normalizeLibrarySearch(text: string): string {
  return text.toLocaleLowerCase("sv-SE").normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

function externalHttps(url?: string) {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && !parsed.username && !parsed.password ? url : undefined;
  } catch { return undefined; }
}

const frozen = <T>(values: T[]): readonly T[] => Object.freeze(values);
function buildLibrary(pack: ContentPack) {
  const topics = new Map(pack.topics.map(t => [t.topicId, t]));
  const concepts = new Map(pack.concepts.map(c => [c.conceptId, c]));
  const sources = new Map(pack.sources.map(s => [s.sourceId, s]));
  const assets = new Map(pack.assets.map(a => [a.assetId, a]));
  const entries = frozen(pack.concepts.map((concept): LibraryEntry => {
    const topicIds = new Set<string>();
    for (const id of concept.topicIds) {
      let current: string | undefined = id;
      while (current && !topicIds.has(current)) {
        topicIds.add(current);
        current = topics.get(current)?.parentTopicId;
      }
    }
    return Object.freeze({
      id: concept.conceptId, title: concept.title, aliases: frozen([...concept.aliases]),
      terms: frozen(concept.originalTerms.map(t => Object.freeze({...t}))),
      topicIds: frozen([...topicIds]),
      topics: frozen(concept.topicIds.map(id => Object.freeze({id, title: topics.get(id)!.title}))),
      objective: concept.learningObjective, explanation: concept.explanation,
      prerequisites: frozen(concept.prerequisiteIds.map(id => Object.freeze({id, title: concepts.get(id)!.title}))),
      sources: frozen(concept.sourceIds.map(id => {
        const s = sources.get(id)!;
        return Object.freeze({id, title:s.title, publisher:s.publisher, editionOrDate:s.editionOrDate, section:s.section, url: externalHttps(s.url)});
      })),
      images: frozen(concept.assetIds.map(id => {
        const a = assets.get(id)!;
        return Object.freeze({id, path:a.path, alt:a.neutralAltText, caption:a.postAnswerDescription, attribution:a.rights.attribution,credit:imageCredit(a)});
      })),
    });
  }).sort(compareEntries));
  const byId = new Map(entries.map(e => [e.id, e]));
  const groups = frozen(pack.topics.map(t => Object.freeze({id:t.topicId, title:t.title,
    count:entries.filter(e => e.topicIds.includes(t.topicId)).length})));
  const index = entries.map(e => {
    const title = normalizeLibrarySearch(e.title);
    const terms = [title, ...e.aliases.map(normalizeLibrarySearch), ...e.terms.map(t => normalizeLibrarySearch(t.text))];
    const topic = e.topicIds.map(id => normalizeLibrarySearch(topics.get(id)!.title));
    return {entry:e,title,terms,topic};
  });
  const match = (fields: readonly string[], token: string) => fields.some(f => f.includes(token));
  /** All query tokens must occur in titles, aliases, original terms or subjects.
   * Exact concepts/terms rank above partial and subject-only matches. */
  function search(query = "", topicId: string | null = null): readonly LibraryEntry[] {
    const q = normalizeLibrarySearch(query);
    const tokens = q ? [...new Set(q.split(" "))] : [];
    const ranked = index.flatMap(item => {
      if (topicId && !item.entry.topicIds.includes(topicId)) return [];
      if (tokens.some(t => !match(item.terms,t) && !match(item.topic,t))) return [];
      let score = 0;
      if (q) {
        if(item.title === q) score += 100;
        else if(item.terms.includes(q)) score += 80;
        else if(item.title.startsWith(q)) score += 40;
        for(const token of tokens) score += match([item.title],token) ? 8 : match(item.terms,token) ? 4 : 1;
      }
      return [{entry:item.entry,score}];
    });
    return frozen(ranked.sort((a,b) => b.score - a.score || compareEntries(a.entry,b.entry)).map(x => x.entry));
  }
  return Object.freeze({packId:pack.packId, contentVersion:pack.contentVersion, entries, topics:groups,
    get:(id:string) => byId.get(id), search});
}
export type KnowledgeLibrary = ReturnType<typeof buildLibrary>;

/** Only a fully validated, release-approved package may enter the library.
 * No questions, answer keys, runtime handles or study history are projected. */
export async function makeKnowledgeLibrary(input: unknown, readAsset?: AssetReader): Promise<KnowledgeLibrary> {
  const result = await validateContentPack(input, {mode:"release", readAsset});
  if (!result.ok || !result.pack) {
    throw new StudyError("invalid-catalog", "Kunskapsbiblioteket kunde inte verifieras.");
  }
  return buildLibrary(result.pack);
}
