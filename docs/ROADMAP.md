# Projektfärdplan

L'Institut des Hautes Études de la Patate · revision 1.3 · 2026-12-30

Målet är en seriös utbildning i praktisk gastronomi och matkultur, med en återhållsamt humoristisk akademiidentitet. Android först, webb på sikt. Appen och innehållet är på svenska med gastronomiska originaltermer.

| Etapp | Leverans | Godkännandekriterium |
|---|---|---|
| 0 – Plan | Avgränsning, produktvision, kvalitetskrav | Godkänd produktidé |
| 1 – Förstudie | Krav, tekniska och pedagogiska beslut, datamodell, designprototyp | Dokumenten täcker ett helt studieflöde; plattform och språk fastlagda |
| 2 – Kunskaps- och repetitionsprototyp | Fristående testbar studie-/minnesmotor, innehållsvalidering, pilotbank (arbetsmål 20 koncept och 60–80 frågor) | Deterministiska tester, sakgranskning och fungerande simulering av flera studiemönster |
| 3 – Android 0.1 | Installerbar APK med komplett vertikal studiecykel och beständig lokal historik | Verifierat bygge, offlinepass och bevarad historik efter omstart |
| 4 – Alfa 0.2 | Bibliotek, sökning, progression och sammanhållet gränssnitt | Användartest av centrala flöden, tillgänglighetskontroll |
| 5 – Innehåll 0.3 | Successiva kunskapspaket och bildbank | Varje paket validerat, källbelagt, granskat och rättighetskontrollerat |
| 6 – Beta 0.9 | Datamigrering, export/återställning, prestanda- och enhetstest | Ingen känd blockerande bugg, testad databevaring och acceptabel användbarhet |
| 7 – Version 1.0 | Stabil Androidrelease; dokumenterad vidareutveckling | Godkänt användartest och reproducerbart bygge |
| 8 – Webb | Återanvänd kärna och kunskapsbank; webblagring, offlineinstallation, webbspecifika tester | Webbflöden testade separat; tydliga dataöverföringsalternativ |

Arbetet utförs i mindre verifierbara moment. Vid varje övergång ska resultat, teststatus, beslut, återstående risker och nästa avgränsade moment anges. Innehåll kan produceras parallellt först efter att kunskapsformatet och validatorn stabiliserats.

## Etapp 2: delmoment

- **2A – Datakontrakt (genomfört):** maskinläsbart schema, ID-policy, exempeldata, validator och felhantering; se [verifiering](VALIDATION-STAGE-2A.md).
- **2B – Studie-/repetitionsmotor (genomfört):** rena funktioner, lagringsoberoende API, deterministiska tester inklusive missade dagar och fellärda koncept; se [verifiering](VALIDATION-STAGE-2B.md).
- **2C – Pilotinnehåll (genomfört på prototypnivå):** 20 koncept, 62 frågor, 16 källor och två originalillustrationer. Obegränsat studiepass och kontroll av pilotpaketet; [verifiering](VALIDATION-STAGE-2C.md). AI-redaktionell granskning, oberoende sakkunniggranskning kvarstår.
- **2D – Simulering (genomfört):** 13 syntetiska profiler, 49 682 svar per omgång, två omgångar. Återinlärningsslinga korrigerad; evidensgränser, förfallskö och prestanda kartlagda. Se [2D-verifiering](VALIDATION-STAGE-2D.md).
- **2E – Beslutspunkt (genomfört på prototypnivå):** frivillig fördröjd kontroll, separat status och kontrollnämnare, säker appnära runtime och transaktionskontrakt med Node SQLite-referens. Samlad [2E-verifiering](VALIDATION-STAGE-2E.md). Fri träning är oförändrad. Kvarstående externa godkännanden nedan.

## Etapp 3: Android 0.1

- **3A – Bygggrund (genomfört på byggnivå):** låst React/Vite/TypeScript/Capacitor, strikt typkontroll, verkligt webbläsartest och lyckad lokal Android debugkompilering inklusive Androidtest-APK. Egen native SQLite-brygga vald, diagnostiskt minnesprov kompilerat (ej kört på Android). Se [3A-verifiering](VALIDATION-STAGE-3A.md) och [byggguide](BUILD-ANDROID.md). Ingen distribuerad APK eller verifierad Androidruntime.
- **3B – Vertikal studiecykel (genomfört på implementations- och byggnivå):** riktig pilotbank, validerad runtime och appprivat Android-SQLite; först sparning, sedan feedback; fri träning, frivillig kontroll, förfall och passresultat. Native adapter och instrumenterade tester kompilerade. Se [3B-verifieringen](VALIDATION-STAGE-3B.md).
- **3C – Enhet och innehåll (automatiserad grind godkänd):** verklig API 35-emulator, [11/11 native testfall och installerat offline-/omstartstest godkända](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52384016670). 70 följdfrågor offline, 72 events bevarade efter force-stop och verklig Android-omstart. Redaktionell omgranskning av alla 62 frågor, pilot 0.1.1; [3C-verifiering](VALIDATION-STAGE-3C.md), [innehållsrevision](PILOT-EDITORIAL-AUDIT-3C.md) och [enhetsacceptans](ANDROID-ACCEPTANCE.md). Fysisk Android/TalkBack, oberoende sakgranskning och licens kvarstår.
- **3D – Verifierad första test-APK (automatiserad grind godkänd):** version 0.1.0-alpha.1, privat icke-debuggbart bygge levererat, oförändrad pilot 0.1.1, [riktig 3C → 3D-uppdatering och non-debug releaseprov godkända](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52465965298). 72 tidigare events identiska, slutligen 74 svar efter båda uppdateringsstegen. [3D-verifiering](VALIDATION-STAGE-3D.md). Fysisk acceptans krävs; migration vid nytt innehåll kräver separat verifiering.

Testaren har rapporterat att den privata 3D-test-APK:n fungerar bra på fysisk telefon (ingen detaljerad enhets-/TalkBack-rapport). Vi går vidare med etapp 4.

## Etapp 4: Alfa 0.2

- **4A – Bibliotek och sökning (automatiserad verifiering godkänd):** releasevaliderad, oföränderlig läsmodell, sökning på titel/originalterm/synonym, ämnesfilter, begreppsartiklar med bilder, källor och förkunskaper. Ingen ändring av studiehistorik eller innehållsscope. [Verifiering](VALIDATION-STAGE-4A.md).
- **4B – Progression (automatiserad verifiering godkänd):** en egen, transparent översikt över konceptstatus, förfall och faktisk fördröjd evidens. Inga påhittade kompetensprocent. [Verifiering](VALIDATION-STAGE-4B.md).
- **4C – Gränssnitt och enhetsacceptans (automatiserad verifiering godkänd):** systemtillbaka, fokusförflyttning, säker passdialog, responsiva vyer, native textskala och uppdateringsprov. Privat 0.2.0-alpha.1 levererad; [CI godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52478369673); fysisk 4C/TalkBack återstår. [Verifiering](VALIDATION-STAGE-4C.md).

## Etapp 5: Kunskapsbanken

- **5A – Första större innehållsexpansionen (redaktionell pilot- och lokal verifieringsnivå):** additiv 0.2.0-kandidat med 52 koncept, 218 frågor, 49 källor, 18 illustrationer. 32 nya koncept, över 150 nya frågor, 16 nya originalgenererade fotolika undervisningsbilder och ny Bageri/konditori-kategori; varje gammalt koncept får ny frågevariant. Samtliga pilotposter exakt oförändrade. [Verifiering](VALIDATION-STAGE-5A.md). Fristående offlineförhandsvisning; ingen ny APK eller aktivering av nytt scope.
- **5A.1 – Fotografisk bildbank och permanent bildpolicy (genomfört på kandidatnivå):** 16 AI-bilder ersatta med 15 CC-fotografier och en CC-fotografisk tvåbildsjämförelse. Frångår AI-bilder för sakillustrationer. Alla licenser individuellt dokumenterade, bildkrediter efter svar och i bibliotek, 218 frågor kvar och oförändrad pilot. [Verifiering](VALIDATION-STAGE-5A1.md).
- **5B – Bevarad historik och innehållsaktivering (automatiserat verifierad, privat APK levererad):** atomär, explicit scopeövergång från 0.1.1 till 0.2.0; oförändrade historiska events, försvarbar återspelning, rollback och verklig Androiduppdatering. [Androidgrinden godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52527067520); fysisk acceptans återstår. [Verifiering](VALIDATION-STAGE-5B.md).
- **5C – Andra kunskapsexpansionen (lokalt verifierad kandidat):** 0.3.0 med 76 koncept, 330 frågor, 78 faktakällor och 34 bilder. 24 nya koncept, 112 nya frågor och 16 licensierade fotografier, exakt additivt relativt aktiva 0.2.0. Fristående offlineförhandsvisning och syntetisk replay; ingen aktivering eller ny APK. [Verifiering](VALIDATION-STAGE-5C.md).
- **5D – Aktivering av 0.3.0 (automatiserat verifierad, privat APK):** direkt och sekventiell scopeövergång med bevarande av 0.1.1- och 0.2.0-events, rollback, uppgraderingsprov från verkliga 4C/5B-baslinjer, offlinepass och verifierad 0.3.0-alpha.2 privat APK. [CI godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52578262704); fysisk acceptans återstår. [Verifiering](VALIDATION-STAGE-5D.md).
- **5E – Tredje kunskapsexpansionen (lokalt verifierad kandidat):** 0.4.0 når 100 koncept, 442 frågor, 115 faktakällor och 50 bilder (48 fotografier + 2 originaldiagram). 24 koncept, 112 frågor och 16 CC-fotografier nya. Exakt additivt, fristående offlineförhandsvisning, ingen aktivering. [Verifiering](VALIDATION-STAGE-5E.md).
- **5F – Fjärde kunskapsexpansionen (lokalt verifierad kandidat):** 0.5.0 når 124 koncept, 554 frågor, 158 faktakällor och 66 bilder (64 fotografier + 2 originaldiagram). 24 koncept, 112 frågor och 16 CC-fotografier nya. Exakt additivt, fristående offlineförhandsvisning, ingen aktivering. [Verifiering](VALIDATION-STAGE-5F.md).
- **5F.1 – Språk- och frågegranskning (lokalt verifierad kandidat):** 0.5.1; samtliga 554 frågor individuellt lästa, 540 reviderade och 14 bevarade. 124 koncept, 164 källor, alla 66 bilder och alla facit-ID bevarade. [Redaktionell standard](EDITORIAL-STANDARD.md), [revisionslogg](EDITORIAL-AUDIT-5F1.json), [verifiering](VALIDATION-STAGE-5F1.md). Ingen aktivering.
- **5F.2 – Konkret fråga och pedagogiskt bildstöd (lokalt verifierad kandidat):** 0.5.2; kålrabbifrågan om växtdel omformulerad, med befintligt licensierat foto som visuell referens. 554 frågor och 66 unika bilder; 67 frågor har bildstöd. [Förtydligad redaktionell standard](EDITORIAL-STANDARD.md) och [verifiering](VALIDATION-STAGE-5F2.md). Ingen aktivering.
- **5G – Femte kunskapsexpansionen (lokalt verifierad kandidat):** 0.6.0; 148 koncept, 671 frågor, 206 källor och 87 unika bilder (85 CC-foton + 2 originaldiagram). 117 nya frågor, 24 nya koncept, 21 nya fotografier och 25 nya bildstödda frågor. Exakt additivt relativt 0.5.2; ingen aktivering. [Verifiering](VALIDATION-STAGE-5G.md).
- **5H – Sjätte kunskapsexpansionen (lokalt verifierad kandidat):** 0.7.0; 172 koncept, 788 frågor, 260 källor och 108 unika bilder (106 CC-foton + 2 originaldiagram). 117 nya frågor, 24 nya koncept, 21 nya fotografier och 28 nya bildstödda frågor. Exakt additivt relativt 0.6.0; ingen aktivering. [Verifiering](VALIDATION-STAGE-5H.md).
- **5I – Sjunde kunskapsexpansionen (lokalt verifierad kandidat):** 0.8.0; 196 koncept, 905 frågor, 312 källor och 129 unika bilder (127 CC-foton + 2 originaldiagram). 117 nya frågor, 24 koncept, 21 fotografier och 36 nya bildstödda frågor. Exakt additivt relativt 0.7.0; ingen aktivering. [Verifiering](VALIDATION-STAGE-5I.md).
- **5J – Åttonde kunskapsexpansionen (lokalt verifierad kandidat):** 0.9.0; 220 koncept, 1 022 frågor, 363 källposter och 150 unika bilder (148 CC-foton + 2 originaldiagram). 117 nya frågor, 24 koncept, 21 fotografier och 34 nya bildstödda frågor. Exakt additivt relativt 0.8.0; arbetsmålet minst 1 000 frågor är uppnått. Ingen aktivering. [Verifiering](VALIDATION-STAGE-5J.md).
- **5K – Samlad redaktionell slutgranskning (pågår):** hela banken, 1 022 frågor. [Plan för ämnesvisa granskningspass och slutgrind](EDITORIAL-PLAN-5K.md).
  - **5K.1 – Mise en place/knivteknik och tillagningsmetoder (lokalt verifierad kandidat):** 0.9.1, 137 individuellt granskade; 58 reviderade, 79 bevarade; nio nya CC-foton, 203 bildstödda frågor totalt; 364 faktakällposter. [Verifiering](VALIDATION-STAGE-5K1.md).
  - **5K.2 – Fonder och såser (lokalt verifierad kandidat):** 0.9.2, 118 individuellt granskade; 72 reviderade, 46 bevarade; tolv nya CC-foton, 216 bildstödda frågor totalt; 368 faktakällposter. [Verifiering](VALIDATION-STAGE-5K2.md).
  - **5K.3 – Matens kemi (lokalt verifierad kandidat):** 0.9.3, 103 individuellt granskade; 71 reviderade, 32 bevarade; åtta nya CC-foton, 229 bildstödda frågor totalt; 374 faktakällposter. [Verifiering](VALIDATION-STAGE-5K3.md).
  - **5K.4 – Råvarukunskap del 1 (lokalt verifierad kandidat):** 0.9.4, 155 individuellt granskade t.o.m. paneer; 66 reviderade, 89 bevarade; sju nya CC-foton, 242 bildstödda frågor totalt; 381 faktakällposter. [Verifiering](VALIDATION-STAGE-5K4.md).
  - **5K.5 – Råvarukunskap del 2 (lokalt verifierad kandidat):** 0.9.5, 154 individuellt granskade från ricotta; 67 reviderade, 87 bevarade; nio nya CC-foton, 259 bildstödda frågor totalt; 393 faktakällposter. Hela råvaruområdets 309 frågor är individuellt granskade. [Verifiering](VALIDATION-STAGE-5K5.md).
  - **5K.6 – Smak och matkultur del 1 (lokalt verifierad kandidat):** 0.9.6, 121 individuellt granskade t.o.m. caponata; 63 reviderade, 58 bevarade; tio nya CC-foton, 276 bildstödda frågor totalt; 410 faktakällposter. [Verifiering](VALIDATION-STAGE-5K6.md).
  - **5K.7 – Smak och matkultur del 2 (lokalt verifierad kandidat):** 0.9.7, 124 individuellt granskade från panzanella till mapo tofu; 58 reviderade, 66 bevarade; nio nya CC-foton, 282 bildstödda frågor totalt; 421 faktakällposter. Hela kulturfältets 245 frågor individuellt granskade. [Verifiering](VALIDATION-STAGE-5K7.md).
  - **5K.8 – Bageri och konditori (lokalt verifierad kandidat):** 0.9.8, de sista 110 frågorna individuellt granskade; 51 reviderade, 59 bevarade; 14 nya CC-foton, 300 bildstödda frågor totalt; 437 faktakällposter. Samtliga 1 022 frågor har nu individuella beslut. [Verifiering](VALIDATION-STAGE-5K8.md).
  - **5K.9 – Tvärgående slutkontroll (nästa):** helbankens överlapp, käll- och bildgrind, transitions och revisionssammanställning inför 5L.
  - **Kommande kunskapsuppdateringar efter slutgranskning och aktivering:** stärk särskilt tillagningsmetoder, matens kemi samt fonder och såser. Praktiska problem och förståelse framför symmetrisk procentkvot.
- **5L – Samlad aktivering:** en historikbevarande, revisionsmedveten scopeövergång från aktiva 0.3.0 till den slutgranskade banken. 5F.1 förändrade 322 av de aktiva frågornas revisioner; explicit och auditerad semantisk ekvivalens där den är försvarbar, konservativ repetition annars. Historiska events får aldrig omrättas eller skrivas om. Se [5F.1:s migrationskrav](VALIDATION-STAGE-5F1.md). Krav: direkt/sekventiell uppgraderingsverifiering, rollback, privat signerad APK och fysisk acceptans. Tidigare fristående 0.4.0/0.5.0-kandidater behöver inte installeras.


Licens, signerbackup och framtida migrations-/exportprov krävs innan allmän distribution. Ingen publicerad användarrelease.
