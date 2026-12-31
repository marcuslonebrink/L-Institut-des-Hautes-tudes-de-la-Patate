# L'Institut des Hautes Études de la Patate

En gastronomisk läroplattform för praktisk kökskunskap, matkultur och allmänbildning.

## Syfte

Institutet kombinerar fyralternativsfrågor, förklarande återkoppling, illustrerade koncept och individanpassad repetition. Målet är att kunna använda kunskapen – inte bara memorera svar. Studera så länge du vill; ingen förvald dags- eller passkvot.

## Utvecklingsstatus

Teståterkoppling efter 5L.3: [språkbenämningar i biblioteket](docs/VALIDATION-FIX-LANGUAGE-LABELS.md). Alla 24 språktaggar i kandidatbanken får svenska visningsnamn. Källkodsfix inför en kommande APK; den redan distribuerade RC1-filen ändras inte.

Etapp 5L.1: [individuell evidensbedömning](docs/VALIDATION-STAGE-5L1.md) – samtliga 330 historiska frågor och 76 koncept jämförda med 0.9.9 över alla tre tidigare aktiva scopes. 263 ändrade frågor bedömda som ekvivalenta, 1 exakt revisionspar, 66 kräver nytt svar; 692 helt nya frågor. [Versionslåst beslutsmanifest](docs/EVIDENCE-DECISIONS-5L1.json). Ingen runtimeaktivering eller ny APK. 5L.2 har därefter implementerat den revisionsmedvetna övergången i en isolerad kandidatprofil. Se [5L.2:s valideringsprotokoll](docs/VALIDATION-STAGE-5L2.md). Standardbygget är fortfarande 0.3.0. 5L.3: [5L.3:s signerade privata releasekandidat och verifiering](docs/VALIDATION-STAGE-5L3.md), 0.9.9-rc.1/code 10, automatiserad Androidgrind godkänd. Fysisk acceptans kvarstår före standardaktivering; ingen publik APK.

Etapp 5K.9: [tvärgående slutgrind](docs/VALIDATION-STAGE-5K9.md) – kandidat 0.9.9: 186 frågepar bedömda, 20 frågor och 11 koncept ytterligare förbättrade; 513 unika frågor ändrade sedan 0.9.0. Totalt 1 022 frågor, 220 koncept, 441 faktakällposter, 228 bilder (226 CC-foton + 2 originaldiagram), 300 bildstödda frågor. [Tvärgående kontroll](docs/EDITORIAL-CROSSCHECK-5K9.json), [slutändringar](docs/EDITORIAL-AUDIT-5K9.json), [revisionsunderlag](docs/REVISION-REPORT-5K9.json). 5L måste hantera 329 förändrade fråge-/konceptrevisioner jämfört med aktiva 0.3.0 utan att ändra historiska svar eller felaktigt ge ny evidens. Ingen aktivering eller ny APK. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.9`.

Etapp 5K.8: [åttonde redaktionella slutgranskningspasset](docs/VALIDATION-STAGE-5K8.md) – ny 0.9.8-kandidat: de sista 110 frågorna inom bageri och konditori, 51 reviderade och 59 bevarade. Samtliga 1 022 frågor är nu individuellt granskade (506 reviderade, 516 bevarade). Tydligare jäsning, degteknik, franska originaltermer och 14 nya CC-fotografier. Totalt 220 koncept, 437 faktakällposter och 228 bilder (226 CC-foton + 2 originaldiagram), 300 bildstödda frågor. [Granskningslogg](docs/EDITORIAL-AUDIT-5K8.json) och [bildinventering](docs/EDITORIAL-INVENTORY-5K8.json). Ingen aktivering eller ny APK. Nästa: 5K.9 tvärgående slutgrind före 5L. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.8`.

Etapp 5K.7: [sjunde redaktionella slutgranskningspasset](docs/VALIDATION-STAGE-5K7.md) – ny 0.9.7-kandidat: 124 frågor inom smak och matkultur (panzanella till mapo tofu), 58 reviderade och 66 bevarade. Samtliga 245 kulturfrågor är nu individuellt granskade. Korrigerad skillnad mellan masarepa och masa harina, fler originaltermer, konkreta tillagningsfrågor och nio nya CC-fotografier. Totalt 912/1 022 slutgranskade frågor, 220 koncept, 421 faktakällposter och 214 bilder (212 CC-foton + 2 originaldiagram), 282 bildstödda frågor. [Granskningslogg](docs/EDITORIAL-AUDIT-5K7.json) och [bildinventering](docs/EDITORIAL-INVENTORY-5K7.json). Ingen aktivering eller ny APK. Nästa: 5K.8 bageri och konditori (110 frågor). Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.7`.

Etapp 5K.6: [sjätte redaktionella slutgranskningspasset](docs/VALIDATION-STAGE-5K6.md) – ny 0.9.6-kandidat: 121 frågor inom smak och matkultur (umami till caponata) individuellt granskade (63 reviderade, 58 bevarade). Tydligare praktisk metod, originaltermer, regional variation och korrigerat ofullständigt gnocchifacit; tio nya CC-fotografier. Totalt 788/1 022 slutgranskade frågor, 220 koncept, 410 faktakällposter, 205 bilder (203 CC-fotografier + 2 originaldiagram), 276 bildstödda frågor. [Granskningslogg](docs/EDITORIAL-AUDIT-5K6.json) och [bildinventering](docs/EDITORIAL-INVENTORY-5K6.json). Ingen aktivering eller ny APK. Nästa: 5K.7 smak och matkultur del 2 (124 frågor). Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.6`.

Etapp 5K.5: [femte redaktionella slutgranskningspasset](docs/VALIDATION-STAGE-5K5.md) – ny 0.9.5-kandidat: 154 frågor inom råvarukunskap (del 2) individuellt granskade (67 reviderade, 87 bevarade). Hela råvaruområdet (309 frågor) är nu individuellt granskat. Bättre växtanatomi, praktisk råvaruhantering, översättning av originaltermer och nio nya CC-foton. Totalt 667/1 022 slutgranskade frågor, 220 koncept, 393 faktakällposter, 195 bilder (193 CC-fotografier + 2 originaldiagram), 259 bildstödda frågor. [Granskningslogg](docs/EDITORIAL-AUDIT-5K5.json) och [bildinventering](docs/EDITORIAL-INVENTORY-5K5.json). Ingen aktivering eller ny APK. Nästa: 5K.6 smak och matkultur del 1. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.5`.

Etapp 5K.4: [fjärde redaktionella slutgranskningspasset](docs/VALIDATION-STAGE-5K4.md) – ny 0.9.4-kandidat: 155 frågor inom råvarukunskap (del 1) individuellt granskade (66 reviderade, 89 bevarade). Tydligare växtanatomi, potatisens kokegenskaper, praktisk råvaruhantering och rättat ofullständigt tofu-facit; sju nya CC-foton. Totalt 513/1 022 slutgranskade frågor, 220 koncept, 381 faktakällposter, 186 bilder (184 CC-fotografier + 2 originaldiagram), 242 bildstödda frågor. [Granskningslogg](docs/EDITORIAL-AUDIT-5K4.json) och [bildinventering](docs/EDITORIAL-INVENTORY-5K4.json). Ingen aktivering eller ny APK. Nästa: 5K.5 råvarukunskap del 2, 154 frågor. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.4`.

Etapp 5K.3: [tredje redaktionella slutgranskningspasset](docs/VALIDATION-STAGE-5K3.md) – ny 0.9.3-kandidat: 103 frågor inom matens kemi individuellt granskade (71 reviderade, 32 bevarade). Förtydligat facit om äggkräm, fönsterprov och chilins fröbärande vävnad; nya tillämpningar och åtta nya CC-foton. Totalt 358/1 022 slutgranskade frågor, 220 koncept, 374 faktakällposter, 179 bilder (177 CC-fotografier + 2 originaldiagram), 229 bildstödda frågor. [Granskningslogg](docs/EDITORIAL-AUDIT-5K3.json) och [bildinventering](docs/EDITORIAL-INVENTORY-5K3.json). Ingen aktivering eller ny APK. Nästa: 5K.4 råvarukunskap del 1, 155 frågor. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.3`.

Etapp 5K.2: [andra redaktionella slutgranskningspasset](docs/VALIDATION-STAGE-5K2.md) – ny 0.9.2-kandidat: 118 frågor inom fonder och såser individuellt granskade (72 reviderade, 46 bevarade). Ett tidigare ofullständigt facit i hollandaise korrigerat, en mirepoixvariant bytt till praktisk snittfråga; ingen ändring av facit-ID eller historik. Totalt 255/1 022 slutgranskade frågor, 220 koncept, 368 faktakällposter, 171 bilder (169 CC-fotografier + 2 originaldiagram), 216 bildstödda frågor. [Granskningslogg](docs/EDITORIAL-AUDIT-5K2.json) och [bildinventering](docs/EDITORIAL-INVENTORY-5K2.json). Ingen aktivering eller ny APK. Nästa: 5K.3 matens kemi, 103 frågor. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.2`.

Etapp 5K.1: [första redaktionella slutgranskningspasset](docs/VALIDATION-STAGE-5K1.md) – ny 0.9.1-kandidat: 137 individuellt granskade frågor inom mise en place/knivteknik och tillagningsmetoder (58 reviderade, 79 bevarade). Hela banken kvar på 1 022 frågor, 220 koncept, 364 faktakällposter och 159 bilder (157 CC-fotografier + 2 originaldiagram), 203 bildstödda frågor. [Granskningslogg](docs/EDITORIAL-AUDIT-5K1.json), [bildinventering](docs/EDITORIAL-INVENTORY-5K1.json) och [plan för 5K](docs/EDITORIAL-PLAN-5K.md). Ingen aktivering eller ny APK. Nästa: 5K.2 fonder och såser. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.1`.

Etapp 5J: [åttonde kunskapsexpansionen](docs/VALIDATION-STAGE-5J.md) – ny 0.9.0-kandidat: 220 koncept, 1 022 frågor, 363 faktakällposter och 150 unika bilder (148 CC-fotografier + 2 originaldiagram). 117 nya frågor, 24 koncept, 21 fotografier och 34 nya bildstödda frågor. Totalt 190 bildstödda frågor. Målet om minst 1 000 frågor uppnått. Exakt additivt från 0.8.0; 214 lokala kärntester och offlineförhandsvisning godkända. Ingen aktivering eller ny APK. Nästa: 5K samlad slutgranskning. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.9.0`.

Etapp 5I: [sjunde kunskapsexpansionen](docs/VALIDATION-STAGE-5I.md) – ny 0.8.0-kandidat: 196 koncept, 905 frågor, 312 faktakällor och 129 unika bilder (127 CC-fotografier + 2 originaldiagram). 117 nya frågor, 24 koncept, 21 fotografier och 36 nya bildstödda frågor. Totalt 156 bildstödda frågor. Exakt additivt från 0.7.0; 206 lokala kärntester och offlineförhandsvisning godkända. Ingen aktivering eller ny APK. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.8.0`.

Etapp 5H: [sjätte kunskapsexpansionen](docs/VALIDATION-STAGE-5H.md) – ny 0.7.0-kandidat: 172 koncept, 788 frågor, 260 faktakällor och 108 unika bilder (106 CC-fotografier + 2 originaldiagram). 117 nya frågor, 24 koncept, 21 fotografier och 28 nya bildstödda frågor. Totalt 120 bildstödda frågor. Exakt additivt från 0.6.0; 198 lokala kärntester och offlineförhandsvisning godkända. Ingen aktivering eller ny APK. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.7.0`.

Etapp 5G: [femte kunskapsexpansionen](docs/VALIDATION-STAGE-5G.md) – ny 0.6.0-kandidat: 148 koncept, 671 frågor, 206 faktakällor och 87 unika bilder (85 CC-fotografier + 2 originaldiagram). 117 nya frågor, 24 koncept, 21 fotografier och 25 nya bildstödda frågor. 92 bildstödda frågor totalt. Exakt additivt från 0.5.2; ambition om ändamålsenligt bildstöd till varje fråga dokumenterad. Ingen aktivering eller ny APK. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.6.0`.

Etapp 5F.2: [konkret frågereferens och pedagogiskt bildstöd](docs/VALIDATION-STAGE-5F2.md) – ny 0.5.2-kandidat: en förtydligad kålrabbifråga med befintligt CC-foto, 554 frågor och 66 unika bilder (67 bildstödda frågor). Utökad [redaktionell standard](docs/EDITORIAL-STANDARD.md) gäller inför 5G. Ingen aktivering eller ny APK. Förhandsvisning (startar med den reviderade frågan): `node scripts/build-bank-preview.mjs output.html 0.5.2`.

Etapp 5F.1: [språk- och frågegranskning](docs/VALIDATION-STAGE-5F1.md) – ny 0.5.1-kandidat med alla 554 frågor individuellt granskade (540 reviderade, 14 bevarade), 124 koncept, 164 källor och identiska 66 bilder. [Redaktionell standard](docs/EDITORIAL-STANDARD.md) gäller all fortsatt expansion. Fråge-ID och facit-ID är bevarade; samlad aktivering 5L kräver revisionsmedveten historikmigration, inte enbart tidigare strikt additiv migrering. Ingen ny APK. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.5.1`.

Etapp 5F: [fjärde kunskapsexpansionen](docs/VALIDATION-STAGE-5F.md) – ny separat 0.5.0-kandidat med 124 koncept, 554 frågor, 158 faktakällor och 66 bilder (64 CC-fotografier + två originaldiagram). 24 nya koncept, 112 nya frågor och 16 nya licensierade fotografier. Exakt additivt relativt 0.4.0; 178 lokala kärntester, schemagrind och offlineförhandsvisning. Ingen aktivering, migration eller ny APK. Arbetsmål minst 1 000 frågor genom 5J, samlad granskning i 5K och aktivering i 5L. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.5.0`.

Etapp 5E: [tredje stora kunskapsexpansionen](docs/VALIDATION-STAGE-5E.md) – ny separat 0.4.0-kandidat med 100 koncept, 442 frågor, 115 faktakällor och 50 bilder (48 fotografier + två originaldiagram). 24 nya koncept, 112 nya frågor och 16 nya licensierade fotografier. Exakt additivt; 170 lokala kärntester, 25 webbläsarregressioner, schemagrind och offlineförhandsvisning godkända. Aktiva Androidversionen och studiehistoriken förblir oförändrade; enligt reviderad plan sker samlad aktivering i 5L. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.4.0`.

Etapp 5D: [säker aktivering av kunskapsbank 0.3.0](docs/VALIDATION-STAGE-5D.md), Android 0.3.0-alpha.2 (versionCode 9). 76 koncept, 330 frågor, 34 bilder. Direkt 0.1.1 → 0.3.0 eller 0.2.0 → 0.3.0 med exakt bevarad blandhistorik, helkatalog- och prefixreplay, atomär scope-CAS och inga ändringar i frågebanken. [CI godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52578262704): 162 kärntester, 25 webbläsartester och 15/15 native; ren installation, direkt och sekventiell uppgradering, exakt 73 tidigare eventrader och 75 svar efter non-debug release och omstart offline. Privat 0.3.0-alpha.2 signerad och verifierad. Fysisk acceptans återstår.

Etapp 5C: [andra stora kunskapsexpansionen](docs/VALIDATION-STAGE-5C.md) – separat 0.3.0-kandidat med 76 koncept, 330 frågor, 78 faktakällor och 34 bilder (32 fotografiska, två originaldiagram). 24 nya koncept, 112 nya frågor, 16 nya individuellt käll- och licenskontrollerade fotografier. Tidigare koncept, frågor, källor och bildfiler oförändrade. 158 kärntester, 24 browsertester, fristående offlineförhandsvisning och lokal schemagrind. Historisk kandidatnivå inför 5D; vid 5C var aktiva Androidbanken fortfarande 0.2.0. Förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.3.0`.

Etapp 5B: [utökad bank och historikbevarande scopeövergång](docs/VALIDATION-STAGE-5B.md) verifierad i [Android-CI](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52527067520) och privat 0.3.0-alpha.1 (versionCode 8) levererad. 52 koncept, 218 frågor och samtliga 18 bilder lokalt; gamla eventrader bevaras, endast versionsmetadata byts efter dubbel replay och atomär SHA-CAS. 150 kärn-, 24 browsertester, 13/13 native; exakt 72 tidigare events, 73 efter uppgradering, 74 efter release/omstart. Fysisk acceptans återstår.

Etapp 5A.1: [fotografisk bildbank och permanent bildpolicy](docs/VALIDATION-STAGE-5A1.md) – samtliga 16 AI-bilder ersatta med licensierade fotografiska motiv. 52 koncept, 218 frågor, 49 faktakällor och 18 bilder (16 fotografiska och två oförändrade knivdiagram); komplett bildproveniens, bildkrediter och ändringsnotis. Historisk kandidatnivå inför aktiveringen i 5B.

Etapp 5A (historisk första kandidat): [första större innehållsexpansionen](docs/VALIDATION-STAGE-5A.md) färdig på redaktionell pilotnivå och tekniskt validerad som separat 0.2.0-kandidat: 52 koncept, 218 frågor, 49 källor och 18 illustrationer. 156 nya frågor, 32 nya koncept, 16 nya AI-genererade undervisningsillustrationer. Samtliga pilotposter oförändrade; aktiva Androidbanken är fortsatt 0.1.1. Ingen ny APK innan en uttrycklig 0.1.1 → 0.2.0 scopeövergång har genomgått enhetsprov. En fristående offlineförhandsvisning kan byggas med `node scripts/build-bank-preview.mjs output.html`.

Etapp 4C: [automatiserad verifiering godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52478369673), privat 0.2.0-alpha.1 levererad. 140 kärn-, 23 browsertester, 11/11 native; samma 72 historiska events bevarade genom riktig uppgradering, 73 efter nytt svar, 74 efter non-debug release och omstart offline. Systemtillbaka, fokus, större skärmar, textskala och bekräftat passavslut; oförändrad pilot och studiehistorik. [4C-verifiering](docs/VALIDATION-STAGE-4C.md). Fysisk 4C- och TalkBack-acceptans kvarstår.

Etapp 4B: [automatiserad verifiering godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52474892930), privat 0.2.0-dev.2 levererad; konceptprogression, dagens svar, separat förfall och faktisk fördröjd evidens i en läsvy utan ändrad studiehistorik, mot samma pilot 0.1.1. [4B-verifiering](docs/VALIDATION-STAGE-4B.md). 4A rapporterades fungera bra på fysisk telefon, även med uppfälld stor skärm.

Etapp 4A: [automatiserad verifiering godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52469770740); privat test-APK 0.2.0-dev.1 levererad. Bibliotek och sökning med alla 20 begrepp, sex ämnesområden, originaltermer, lokala bilder och källor; oförändrad pilot 0.1.1. Se [4A-verifiering](docs/VALIDATION-STAGE-4A.md). Första privata alfa rapporterades fungera bra på fysisk telefon. Detaljerad fysisk acceptans kvarstår.

Etapp 3D: [automatiserad uppgraderings- och releasegrind godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52465965298); privat, icke-debuggbar första testversion 0.1.0-alpha.1 byggd och verifierad. Fysisk enhetsacceptans kvarstår. Etapp 3C:s automatiserade Android- och innehållsverifiering är godkänd. Den reviderade pilotbanken 0.1.1 har 20 koncept, 62 frågor, 19 källor och två originalillustrationer. Fråge- och källgranskning skärpte distraktorer och minskade längdbias; 127 kärntester och 12 webbläsartester godkända lokalt. Fri obegränsad träning, frivillig kunskapskontroll och appprivat native SQLite. [Installerat Android-test](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52384016670) godkänt: 11/11 native testfall, 70 följdfrågor offline, 72 exakt bevarade events efter force-stop och verklig Android-omstart. 3D bevarade exakt 72 events genom en riktig versionsuppdatering och sparade därefter ett 73:e. Icke-debuggbart releaseprov gav 74 sparade svar efter appomstart offline. Fysisk enhets-/TalkBack-acceptans, oberoende sakgranskning, innehållsmigration och licens kvarstår. Privat test-APK levererad, ingen offentlig APK eller signeringsnyckel publicerad.

## Dokumentation

- [Projektfärdplan](docs/ROADMAP.md)
- [Produkt- och kravspecifikation](docs/REQUIREMENTS.md)
- [Pedagogik och repetitionsmodell](docs/LEARNING.md)
- [Datamodell och innehåll](docs/DATA.md)
- [Innehållskontrakt v1](docs/CONTENT-CONTRACT-v1.md)
- [Verifiering av etapp 2A](docs/VALIDATION-STAGE-2A.md)
- [Repetitionsmotorn v1](docs/STUDY-ENGINE-v1.md)
- [Verifiering av etapp 2B](docs/VALIDATION-STAGE-2B.md)
- [Pilotbank och redaktionell metod](docs/PILOT-CONTENT.md)
- [Verifiering av etapp 2C](docs/VALIDATION-STAGE-2C.md)
- [Verifiering av etapp 2D](docs/VALIDATION-STAGE-2D.md)
- [Verifiering av etapp 2E](docs/VALIDATION-STAGE-2E.md)
- [Runtime och transaktionskontrakt](docs/RUNTIME-STORAGE-v1.md)
- [Androidbygggrund och reproduktion](docs/BUILD-ANDROID.md)
- [Verifiering av etapp 3A](docs/VALIDATION-STAGE-3A.md)
- [Verifiering av etapp 3B](docs/VALIDATION-STAGE-3B.md)
- [Verifiering av etapp 3C](docs/VALIDATION-STAGE-3C.md)
- [Verifiering av etapp 3D](docs/VALIDATION-STAGE-3D.md)
- [Verifiering av etapp 4A](docs/VALIDATION-STAGE-4A.md)
- [Verifiering av etapp 4B](docs/VALIDATION-STAGE-4B.md)
- [Verifiering av etapp 4C](docs/VALIDATION-STAGE-4C.md)
- [Kunskapsbank och verifiering av etapp 5A](docs/VALIDATION-STAGE-5A.md)
- [Fotografisk bildbank och bildpolicy 5A.1](docs/VALIDATION-STAGE-5A1.md)
- [Innehållsaktivering och migrering 5B](docs/VALIDATION-STAGE-5B.md)
- [Andra kunskapsexpansionen 5C](docs/VALIDATION-STAGE-5C.md)
- [Aktivering och migrering 5D](docs/VALIDATION-STAGE-5D.md)
- [Kunskapsexpansion 5E](docs/VALIDATION-STAGE-5E.md)
- [Kunskapsexpansion 5F](docs/VALIDATION-STAGE-5F.md)
- [Redaktionell standard](docs/EDITORIAL-STANDARD.md) och [5F.1-verifiering](docs/VALIDATION-STAGE-5F1.md)
- [Redaktionell kvalitetsgrind 3C](docs/PILOT-EDITORIAL-AUDIT-3C.md)
- [Enhetsacceptans](docs/ANDROID-ACCEPTANCE.md)
- [Reproducerbara syntetiska simuleringsresultat](docs/simulation/README.md)
- [Designsystem](docs/DESIGN.md)
- [Tekniska beslut](docs/DECISIONS.md)
- [Verifiering av etapp 1](docs/VALIDATION-STAGE-1.md)
- [Visuell studieprototyp](design/study-prototype.html) (öppnas lokalt i webbläsare)

## Utveckling

Node.js 24 och npm 11 krävs för den versionslåsta verktygskedjan. Se [Androidbyggguiden](docs/BUILD-ANDROID.md) för JDK, SDK, browser- och Androidkommandon.

```bash
npm ci
npm test
npm run typecheck
npm run build
npm run validate:fixture
npm run validate:pilot
npm run validate:expansion
npm run validate:stage5c
npm run test:schema
npm run study:demo
npm run study:benchmark
npm run study:simulate -- --out simulation-result.json
npm run study:api-benchmark
npm run study:runtime-benchmark
node core/content/validate-cli.ts --mode release path/to/pack.json
```

Fixturepaketet är syntetiskt och får aldrig ingå i produktionsinnehåll. Motorn är en ren deterministisk baslinje; det faktiska [pilotpaketet](content/packs/gastronomy-core/pack.json) är separat. Simuleringen och den appnära runtimen använder samma reducer. En Node SQLite-referensadapter verifierar beständig lagring; Androidadaptern har körts i native instrumentering på API 35; hela installerade appflödet är verifierat i API 35-emulator, fysisk enhetsverifiering återstår. Webb behöver en separat kompatibel adapter.

## Integritet och rättigheter

Repositoryt är offentligt. Publicera aldrig studiedata, personuppgifter, åtkomstnycklar, privata nycklar eller bilder/material utan lämpliga rättigheter. Licensval är inte ännu fastställt; tillgänglig källkod innebär inte i sig att en öppen källkodslicens beviljats.
