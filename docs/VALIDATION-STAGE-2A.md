# Etapp 2A – verifiering · 2026-12-28

## Leverans

- Versionsmärkt JSON Schema Draft 2020-12 och TypeScript-typer för innehåll v1.
- Strukturell validator, semantiska kontroller för referenser, facit, granskningsstatus, säkerhetsmetadata och bildbytes; versionsövergångstest med revisions- och tombstone-policy.
- Separat Node-CLI med tre lägen (fixture/draft/release), valfri föregående snapshot, lokala begränsade filuppslag och diagnostik i JSON.
- Syntetisk fixture: två koncept, fyra frågor, en syntetisk källa; inte publicerbara studiefrågor.
- Testkod och dokumenterade kommandon. Inga externa npm-runtimeberoenden.

## Faktiskt genomförda tester

| Test | Resultat |
|---|---|
| npm test (Node 24.24.0) | 48 av 48 lyckades. |
| npm run test:schema (Python jsonschema) | Meta-schema, giltig fixture och åtta ogiltiga strukturella varianter verifierade oberoende. |
| npm run validate:fixture | 0 fel, 0 varningar. |
| Releaseläge för syntetisk fixture | Avvisad; exitkod 1. |
| CLI med tillfällig riktig bildfil, korrupt fil och symbolisk länk utanför paket | Godkänd korrekt fil; avvisade korrupt fil och extern länk i test. |
| Tidigare designprototyps mock-DOM-test | Godkänt; fortfarande inte en riktig webbläsarkontroll. |

## Begränsningar och avvikelser

- Den interna strukturvalidatorn är en medvetet avgränsad implementation av just v1:s JSON Schema-del, inte en komplett generell schemaengine. Full TypeScript-typkontroll med tsc och produktionsbundle har ännu inte körts (Node har kört de erasable TypeScript-filerna).
- Automatik granskar metadata och referenser, inte riktigheten i gastronomiska påståenden, källans faktiska auktoritet/aktualitet, semantisk tvetydighet, bildinnehåll, full bildavkodning eller giltigheten i uppgivna rättigheter.
- Test för versionsövergång kontrollerar ID/revisions/tombstone-regler på två validerade snapshots. Ingen SQLite-import, persistent repetitionshistorik, export/återställning eller migrering har implementerats ännu.
- De artificiella testpaketen får inte uppfattas som en faktagranskad frågebank. Frågor i 2C måste sak- och källgranskas.
- Ingen APK, Androidintegration eller fullständig inlärningsmotor i denna etapp.

## Beslutspunkt

2A är färdig på kontrakts- och testnivå. Fortsätt med 2B: lagringsoberoende repetitionsmotor (review events, schematillstånd, konceptstatus och deterministiska tester).
