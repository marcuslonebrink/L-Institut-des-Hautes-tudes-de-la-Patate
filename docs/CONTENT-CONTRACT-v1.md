# Innehållskontrakt v1

Etapp 2A · 2026-12-28 · Maskinläsbart och verifierbart.

## Grundformat

[JSON Schema Draft 2020-12](../content/schema/content-pack.v1.schema.json) är det strukturella kontraktet. Ett paket är en komplett svensk ögonblicksbild (schemaVersion=1, locale=sv-SE). Schema och logisk datamodell beskriver samma kunskapsbank. Alla referenser är interna till paketet. Multipaketssammanslagning är inte en del av v1; databasen kan skalas genom att nya godkända snapshotversioner läggs till.

- **packId:** paketets stabila ID, t.ex. pack.gastronomy-core.
- **contentVersion:** ökande numerisk X.Y.Z, oberoende av schemaVersion, utan suffix.
- **purpose:** learning eller fixture. En syntetisk fixture är aldrig produktionsinnehåll.
- **publicationStatus:** draft eller approved. I releasevalidering krävs approved och publishDate.
- **topics, concepts, questions, sources, assets:** referensintegritet testas som helhet.
- **retiredIds:** pensionerade ID:n, uppdelade per entitet; tidigare pensioneringar ska bevaras i alla efterföljande versioner.

En fråga har exakt fyra distinkta alternativ, correctOptionId (inte index), rationale, conceptId, variantKind, källreferenser, granskningsstatus, vid behov bild, och markering om säkerhetskritisk. En fråga knyts till ett koncept. Samma koncept kan ha olika frågetyper och flera frågor per typ.

Se [fixturexempel](../content/fixtures/contract-v1/pack.json). Den innehåller två syntetiska koncept, fyra frågor och en syntetisk källa. Den är endast testdata, uttryckligen inte en godkänd pilotbank.

## Stabilt ID och revision

- ID börjar med entitetsprefix pack., topic., concept., question., source., asset. eller option.; resten är gemener, ASCII-siffror och bindestrecksseparerade ord. ID väljs vid skapande och ändras aldrig vid språkjustering, titelbyte eller ny formulering.
- Alternativ-ID:n är lokala till en fråga. Kombinationen questionId, question revision, optionId identifierar det faktiska alternativet i historiken.
- Samtliga refererbara poster har revision (positivt heltal). Ändrad post, även metadata, kräver högre revision vid övergång till ny innehållsversion.
- Fråge-ID får inte flyttas till annat koncept. Ändrat kunskapsmål kräver nytt ID, vilket även en redaktör måste kontrollera.
- Ny bildfil med annan SHA-256 kräver nytt assetId. Metadata kan korrigeras i högre revision.
- När aktiv post tas bort, lägg ID:t i motsvarande retiredIds. Tombstone får aldrig tas bort, och ID får inte återanvändas.
- `validatePackTransition` jämför två hela, i förväg validerade snapshots. Den tillåter inte lägre/samma paketversion, borttappade tombstones, oregistrerad pensionering, ändring utan höjd revision eller bytesbyte för befintligt bild-ID. Den utför ingen migration eller databasändring.

**Motivering:** oförändrade ID:n och versionsreferenser möjliggör att studiedata bevaras. En framtida importtransaktion måste använda validerat paket och föregående snapshot som beslutsunderlag, bevara gamla review events och hindra användning av pensionerade frågor.

## Valideringslägen

| Läge | Syfte | Blockerar |
|---|---|---|
| fixture | Syntetiska testpaket | Fel i struktur och referenser; endast purpose=fixture. |
| draft | Redigering av verkligt lärandepaket | Fel i struktur och referenser, ogiltiga märkningar. Saknad säkerhetsgranskning/bildfil kan varnas, utan att paketet får släppas. |
| release | Kontroll före utgivning | Alla strukturella/semantiska fel, obekräftat paket, saknad godkännandedatering, syntetiska testposter, saknad täckning av koncept, saknad säkerhetsgranskning, olösta rättigheter eller saknade/felaktiga bildbytes. |

En varning (exempelvis dubblerad frågetext eller bara en variant) kräver genomgång; blockerande fel ger ok=false och ett resultat utan validerat paket. Att releasevalideringen blir grön är en **nödvändig men inte tillräcklig** förutsättning för publicering: faktagranskning och publiceringsgodkännande är redaktionella beslut.

## Säkerhetskritiska kunskaper

- Ämnen har requiresSafetyReview; den gäller även underämnen. Koncept i sådana ämnen måste markeras safetyCritical. Frågor i säkerhetskritiska koncept och variantKind=safety måste också markeras.
- I releaseläge krävs safetyReview med granskningsdatum, anteckning (utan personuppgifter) samt postens egna käll-ID:n. Minst en sådan källa måste vara märkt official, godkänd och granskad senast på granskningsdatumet.
- Programmet bedömer **inte** om källan faktiskt är auktoritativ eller aktuell, om en fråga har säkerhetsimplikationer utanför de märkta ämnena eller om rådet är korrekt. Det är en obligatorisk redaktionell kontroll.

## Bildfiler

Relativ sökväg under assets/, PNG, JPEG eller WebP; begränsning 10 MiB per fil. Fysisk fil, filändelse, deklarerad MIME-typ, inledande filsignatur och SHA-256 måste stämma i releaseläge. Tredjepartsbilder måste ha källadress; varje releasebild måste ha dokumenterad klarerad rättighet och godkänd bildverifiering. Kliniskt eller pedagogiskt rätt motiv, fullständigt avkodningsbar bild, alttext utan facit och giltig licens bedöms inte av denna signaturkontroll.

CLI tillåter inte filuppslag utanför paketkatalogen, även via symbolisk länk, och har en begränsning av paketfilens storlek (64 MiB). Den läser enbart lokala filer; inga externa källadresser hämtas. Kärnan får en injicerad filläsare och använder WebCrypto för SHA-256; den är inte beroende av Node-filåtkomst. En release med bilder kräver att denna läsare är ansluten. Senare appimport måste bevara de faktiska bytes som verifierades och inte ersätta data mellan kontroll och import.

Bildidentifiering kräver bildreferens; ett koncept med visuell identifiering behöver också minst en icke-visuell fråga i release. Validatorn kan inte avgöra om den faktiskt mäter samma aspekt av kunskapen eller om alttexten avslöjar facit.

## Kommandon

Node.js 24+; inga externa npm-beroenden krävs för 2A.

```bash
npm test
npm run validate:fixture
node core/content/validate-cli.ts --mode draft path/to/pack.json
node core/content/validate-cli.ts --mode release --previous path/to/old/pack.json path/to/new/pack.json
```

Helt utan första version anger man inte --previous. Båda snapshotpaketen valideras i valt läge innan övergångstestet. Bildfiler läses relativt till respektive pack.json. Resultat är JSON med diagnostik, felkod och JSON Pointer-plats. Exitkod 0: kontroll godkänd (eventuellt varningar), 1: valideringsfel, 2: oläsbar fil/JSON eller felaktiga argument.

En oberoende kontroll av JSON-schema och fixture kan köras med `npm run test:schema` om Python-paketet jsonschema är installerat. Det är ett testverktyg, inte ett krav på appens runtime.

Koden i [schema-validator.ts](../core/content/schema-validator.ts) hanterar en avgränsad delmängd av JSON Schema-nyckelorden som används i just vårt v1-kontrakt; okända schemanyckelord orsakar ett fel vid laddning. Den är inte en generell JSON Schema-motor. Den fristående kontrollen med Draft202012Validator testar att kontraktet även är ett giltigt standardiserat JSON Schema och avvisar de valda ogiltiga strukturella varianterna. Det har inte genomförts en fullständig jämförelse av alla tänkbara JSON Schema-indata.

## Nästa etapp

2B har byggt en fristående [repetitionsmotor](STUDY-ENGINE-v1.md) mot detta kontrakt. ReviewEvent, Schedule och härledda QuestionProjection / ConceptProjection är separata från kunskapsbanken och implementerade i core/study; faktisk SQLite-import och persistent historik återstår. Sakgranskad produktionsbank, bildrättigheter och källverifiering tillkommer i etapp 2C och senare.
