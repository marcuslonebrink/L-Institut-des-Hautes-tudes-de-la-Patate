# Kunskapsbank, innehåll och datamodell

Revision 0.1 · Kontraktsförslag; maskinläsbart schema i etapp 2A.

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

Ämnesetiketter och originaltermer möjliggör att användaren söker och prioriterar delar av kursplanen. Den fullständiga databasen ska omfatta både vegetabiliska och animaliska råvaror.

## Logisk modell

| Entitet | Fält och relationer |
|---|---|
| ContentPack | packId, schemaVersion, contentVersion, locale, publishDate, concepts, questions, sources, assets. |
| Topic | topicId, svenskt namn, valfri överordnad topicId. |
| Concept | conceptId, revision, topicIds, title, aliases, originalTerms (text + språk), learningObjective, explanation, prerequisiteIds, sourceIds, assetIds, reviewStatus. |
| Question | questionId, revision, conceptId, variantKind, prompt, exactlyFourOptions, correctOptionId, rationale, sourceIds, optionalAssetId, shuffleAllowed, reviewStatus. |
| Option | optionId, text, valfri förklaring av vanlig missuppfattning. |
| Asset | assetId, relativ sökväg/content hash, mediaType, neutralAltText, detaljbeskrivning efter svar, origin, rights/license, source URL, attribution, verificationStatus. |
| Source | sourceId, bibliografisk identitet/URL, ansvarig utgivare, utgåva eller datum, granskningsdatum, relevanta avsnitt. |
| ReviewEvent | unikt eventId, questionId/revision, conceptId/revision, optionId, korrekthet, timestampUTC, sessionId, logicalStudyDay, contentVersion, schedulerVersion samt föregående/nästa schemastatus. |
| QuestionStudyState | questionId, conceptId, schedulerVersion, phase, lastReviewUtc, dueUtc, interval, reviewCount, lapses. |
| ConceptStudyState | conceptId, classification, computedAt, statusReason, evidence-referenser till ReviewEvent, schedulerVersion. |
| StudySettings | lokala inställningar: sessionsstorlek, nya koncept, ämnesval, aktuellt språk. |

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

## Validator (etapp 2A)

- Maskinläsbart schema, obligatoriska fält, format, unika ID:n, giltiga revisioner.
- Fyra distinkta alternativ, exakt korrekt alternativ-ID, korrekt koncept- och källrelation.
- Asset-filer och hash när relevanta; rättighetsmetadata måste finnas. Bilder måste vara bundlade i publicerat offlinepaket.
- Kontroll av saknade eller cykliska förkunskaper; dubbletter som varningssignal.
- Inga opublicerade utkast, omarkerade säkerhetsråd eller olösta rättigheter i releasepaket.
- Testfixtures för giltiga och ogiltiga paket; sanningshalt, tydlighet och bildprecision kräver mänsklig/redaktionell granskning utöver automatiken.
