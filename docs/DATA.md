# Kunskapsbank, innehåll och datamodell

Revision 0.4 · Maskinläsbart innehållskontrakt färdigt i 2A, studieprojektion implementerad i 2B. Se [CONTENT-CONTRACT-v1.md](CONTENT-CONTRACT-v1.md) för det faktiska v1-formatet, valideringslägen och ID-policy. Se [STUDY-ENGINE-v1.md](STUDY-ENGINE-v1.md) för tillstånds- och reviewkontrakt. Importlagring är fortfarande design.

## Första kursplanen

| Kunskapsområde | Exempel på lärandemål |
|---|---|
| Råvaror | Identifiera råvaror, egenskaper, säsong, användning och smakkombinationer. |
| Tekniker | Mise en place, knivgrepp, värmebehandling, emulsioner, jäsning och reducera vätska. |
| Smak | Grundsmaker, arom, syra, fett, salt, temperatur, textur och balansering. |
| Gastronomisk kemi | Förstå stärkelse, Maillardreaktioner, protein och emulsioner på användarnära nivå. |
| Redskap och arbetsflöden | Term, redskapets funktion och lämpligt val av metod. |
| Matkultur | Begrepp, regional historia, centrala kulinariska traditioner och deras sammanhang. |
| Hygien | Förvaring och livsmedelshantering utifrån aktuella auktoritativa källor. |

Ämnesetiketter och originaltermer möjliggör att användaren söker och prioriterar delar av kursplanen. Den fullständiga databasen ska omfatta både vegetabiliska och animaliska råvaror. Första pilotpaketet omfattar 20 koncept och 62 frågor; se [redaktionell metod](PILOT-CONTENT.md).

## Logisk modell

| Entitet | Fält och relationer |
|---|---|
| ContentPack | packId, schemaVersion, contentVersion, locale, purpose, publicationStatus, publishDate, topics, concepts, questions, sources, assets, retiredIds. |
| Topic | topicId, revision, svenskt namn, valfri överordnad topicId, requiresSafetyReview. |
| Concept | conceptId, revision, topicIds, title, aliases, originalTerms (text + språk), learningObjective, explanation, prerequisiteIds, sourceIds, assetIds, safetyCritical, safetyReview vid behov, reviewStatus, reviewedOn. |
| Question | questionId, revision, conceptId, variantKind, prompt, options (exakt fyra), correctOptionId, rationale, sourceIds, assetId vid behov, shuffleAllowed, safetyCritical, safetyReview vid behov, reviewStatus, reviewedOn. |
| Option | optionId, text, valfri förklaring av vanlig missuppfattning. |
| Asset | assetId, revision, path, sha256, mediaType, neutralAltText, postAnswerDescription, origin, rights (status, basis, licenseOrPermission, attribution), sourceUrl, verificationStatus, verifiedOn. |
| Source | sourceId, revision, title, publisher, editionOrDate, section, url, kind, reviewStatus, reviewedOn. |
| ReviewEvent | unikt eventId, sequence, presentationId, sessionId/sessionOrdinal, packId, contentVersion, schedulerVersion, questionId/revision, conceptId/revision, variantKind, optionOrder, selectedOptionId, correct, presentedAtMs/answeredAtMs (UTC), logicalStudyDay, previousSchedule/nextSchedule. |
| QuestionProjection / Schedule | questionId, conceptId, revisioner, status, totalAttempts, schema: phase, level, intervalMs, dueAtMs, lastAnsweredAtMs, lastOutcome, reviewCount, incorrectCount, lapses. |
| ConceptProjection | conceptId, conceptRevision, classification, reason, introduced, firstEventId, firstSessionId, senaste händelser och fel, räknare, revisionssignal och kvalificerade evidensobservationer. |
| StudySettings | questionLimit och newConceptLimit: null betyder obegränsat (förvalt); continuePractice (förvalt true i obegränsat läge). Ämnesval och språkstyrning tillkommer i appskiktet. |

Stabila externa ID:n ska vara språkoberoende. Revisionsnummer ändras vid sak- eller pedagogiska ändringar; en ny fråga med ändrat kunskapsmål behöver nytt ID. Rätt svar lagras som alternativets ID, aldrig skärmpositionen.

## Versioner, databevarande

- Importen är en transaktion: validera allt innan innehåll aktiveras; avvisa ofullständigt paket utan att ta bort aktuell bank.
- ReviewEvent är append-only och innehåller versionsreferenser; progressionscache kan räknas om med vald schedulerVersion (och migrationsbeslut).
- Deaktivera och tombstone borttaget publicerat innehåll; återanvänd aldrig ID för annat begrepp.
- Separera prestandacache från historik. Frågebank och studiedata får inte ersätta varandra.
- Exportformat ska kunna valideras och återställas. Exporten innehåller privata studiedata och ägs lokalt av användaren; den får inte committas.

## Redaktionell process

1. Definiera kunskapsmålet och relevanta förkunskapskrav.
2. Leta upp tillförlitliga källor; skriv konceptförklaring på svenska med originalterm där lämpligt.
3. Skriv minst tre frågevarianter när det är pedagogiskt motiverat; variation i scenarier och tankekrav är viktigare än omskrivningar.
4. Förklara varför rätt svar är rätt. Distraktorer ska representera plausibla fel och inte ge svar via längd, grammatik eller absoluta ord.
5. Lägg bild endast där den faktiskt ger träning (exempelvis råvaruidentifiering), inte som dekor. Alttext under fråga ska inte avslöja facit; en motsvarande icke-visuell variant ska erbjudas där namngivning skulle vara en ledtråd.
6. Faktagranska sakuppgifter, källans relevans, kulturell kontext, svarsalternativens entydighet och varje bildmotiv/rättighet. För livsmedelssäkerhet krävs aktuell auktoritativ källa.
7. Validator och separat redaktionellt godkännande. Publicera endast status 'approved'.

## Validator (implementerad i etapp 2A)

- Maskinläsbart schema, obligatoriska fält, format, unika ID:n, giltiga revisioner.
- Fyra distinkta alternativ, exakt korrekt alternativ-ID, korrekt koncept- och källrelation.
- Asset-filer och hash när relevanta; rättighetsmetadata måste finnas. Bilder måste vara bundlade i publicerat offlinepaket.
- Kontroll av saknade eller cykliska förkunskaper; dubbletter som varningssignal.
- Inga opublicerade utkast, omarkerade säkerhetsråd eller olösta rättigheter i releasepaket.
- Testfixtures för giltiga och ogiltiga paket; sanningshalt, tydlighet och bildprecision kräver mänsklig/redaktionell granskning utöver automatiken.


## Transaktionell referenslagring (2E)

Se [RUNTIME-STORAGE-v1.md](RUNTIME-STORAGE-v1.md). Beständig Node SQLite-referens med versionsbundet scope, unika presentationer och events och atomär jämförelse av logghuvud vid append. Projektion, inklusive fördröjda första svar, rekonstrueras ur samma review-eventformat. Android-/webbadapter, uppdatering av aktivt innehållsscope och export/återställning behöver separata verifierade implementationer.
