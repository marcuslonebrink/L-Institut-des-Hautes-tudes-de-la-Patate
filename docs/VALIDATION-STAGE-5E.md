# Etapp 5E – tredje kunskapsexpansionen

2026-12-29 · separat additiv kandidat 0.4.0. Aktiv Androidbank är alltjämt 0.3.0 i 0.3.0-alpha.2 (versionCode 9).

| | Aktiv 0.3.0 | Kandidat 0.4.0 | Nya |
|---|---:|---:|---:|
| Koncept | 76 | 100 | 24 |
| Frågor | 330 | 442 | 112 |
| Faktakällor | 78 | 115 | 37 |
| Fotografier | 32 | 48 | 16 |
| Egna diagram | 2 | 2 | 0 |

## Innehåll

- Kryddor: saffran, spiskummin, korianderfrö, grön kardemumma, gurkmeja, stjärnanis, kanel och kryddnejlika.
- Övriga vegetabiliska råvaror: kapris, bordsoliver, okra, radicchio.
- Ost: feta, halloumi/hellim, paneer och ricotta.
- Regional gastronomi: kimchi/kimjang, falafel, gnocchi di patate, tortilla española och socca.
- Såser, konditori och livsmedelskemi: sabayon, crème pâtissière, temperering av choklad.

96 nya textfrågor och 16 nya bildfrågor. Fyra textvarianter för varje nytt koncept, minst tre frågetyper, förklaringar efter svar och kopplade faktakällor. Svenska med originaltermer inklusive koreanska, grekiska, hindi, franska och italienska. Källsökning och redaktionell genomgång av fakta, frågor, distraktorer och språk; särskild vikt vid skillnader mellan närliggande råvaror och tillagningsprinciper, regional variation och situationer där en bild inte ensam kan fastställa råvara eller process. Inga nya säkerhetskritiska instruktioner.

Exempel på källor: USDA och Culinary Institute of America för kryddor, universitetens extensionmaterial för växtråvaror, International Olive Council, EU:s produktspecifikationer och Canadian Dairy Commission för ost, UNESCO för koreansk matkultur, lokala officiella kulinariska beskrivningar för gnocchi, tortilla och socca, BCcampus och professionella konditorikällor. Fullständiga länkar och avgränsningar i [pack.json](../content/candidates/gastronomy-core-0.4.0/pack.json). Ingen självständig mänsklig fackgranskning har utförts.

## Bildproveniens

16 nya Wikimedia Commons-fotografier; endast CC BY, CC BY-SA eller CC0. Individuell kontroll av filsidans identitet, fotograf, licens och dess URL samt motivets faktiska utseende. Bearbetad till 1024 × 768 WebP med beskärning eller neutral marginal för att inte kapa relevant motiv; fotografens signatur i kryddnejlikebilden bevarad. CC BY-SA-bearbetningar behåller respektive licens. Varje post i [foto- och licensmanifestet](../content/candidates/gastronomy-core-0.4.0/photo-credits.json) innehåller källa, upphovsperson, version, originalfilens SHA-1, nedladdad filvariant och SHA-256, bearbetning och slutfilens SHA-256. Inga genererade fotografier. Tidigare 32 foto- och 2 diagramfiler är oförändrade, liksom de tidigare 32 licensposterna. Neutral alttext; motivförklaring, upphovsperson och länkar visas efter svar. Bildfrågor för feta, halloumi, paneer och ricotta ger relevant kulinarisk kontext istället för att påstå att ursprunget kan fastställas enbart visuellt.

## Verifiering

- Release-validator: 0 fel och 0 varningar, inklusive övergång från 0.3.0.
- Exakt additivt: gamla begrepp, frågor, ämnen, källposter, revisionsnummer, pensioneringar, bilder och fotokrediter oförändrade.
- Alla 100 koncept kan nås genom biblioteket. Alla 442 frågor har förklaringar, källor och svarsalternativ; de 112 nya svaren fördelas exakt 28/28/28/28. Ny korrekt svarstext är i genomsnitt 27,95 tecken mot distraktorernas 27,30; unikt längst i 32/112 och unikt kortast i 25/112. Detta är diagnostik, inte empirisk svårighetskalibrering.
- Syntetisk "kötta"-körning besvarar alla 442 unika frågor, 100 koncept, 50 visuella poster och ytterligare 30 svar utan daglig kvot. Tidigare projektioner från blandad 0.1.1-, 0.2.0- och 0.3.0-historik lika före/efter replay. Skadad ny bild avvisas. Fortsatt scope-spärr: 0.4.0 öppnar inte befintlig 0.3.0-lagring utan migration.
- 170/170 lokala kärntester, 25/25 webbläsarregressioner i den oförändrade aktiva 0.3.0-appen, oberoende JSON Schema och TypeScript utan fel.
- Fristående offlineförhandsvisning: 16/16 nya fotografier avkodade i quiz, facit och bildkredit först efter låst svar, 442 frågor/100 begrepp i hela katalogen, korrekt sökning på originaltermer, 320 px bredd och förstorad text, inga nätverksanrop eller JavaScript-fel. Förhandsvisningen är inte själva studiemotorn och sparar inte träningshistorik.
- Bygg förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.4.0`.

## Avgränsning och nästa steg

Endast kandidatbank och verifierings-/förhandsvisningskod; ingen ändring av aktiv Androidbank, appversion, studiealgoritm, runtimekod eller lokal databas. Ingen APK i 5E. 5F ska aktivera 0.4.0 med exakt historikbevarande scopeövergång, regression och uppgraderingsprov, och därefter bygga en privat signerad APK för fysisk acceptans. Fortsatt innehållsutveckling efter granskning av kandidaten; säkerhetskritiska ämnen kräver separat officiell källgranskning.
