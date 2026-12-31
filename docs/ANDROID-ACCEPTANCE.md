# Enhetsacceptans för privat testversion

Första privata alfa och uppdaterad 4A-version rapporterades fungera bra på en fysisk telefon, även uppfälld med stor skärm (4A); specifika prov och enhetsinformation är inte dokumenterade. Kör endast med en separat testprofil eller emulator. Använd aldrig en faktisk befintlig användares studieloggar, tidszoner eller nätverksinställningar i automatiska destruktiva tester. Inga användarhistoriker, skärmdumpar med personuppgifter eller testnycklar i repo.

| Test | Förväntat resultat / kriterium | Status |
|---|---|---|
| API 35 emulator: native SQLite-instrumentering | 11 testfall godkända; fil bevaras vid korruption, konkurrens och rollback | [Godkänd 11/11, pilot 0.1.1](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52384016670) |
| API 35 emulator: installerad app | Fullt offlineflöde, 70 svar, omstart, exakt 72 events och samma historik efter omboot | [Godkänd, pilot 0.1.1](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52384016670) |
| Fysisk telefon: start i flygplansläge | Appen öppnas utan nät; båda bilder och frågor visas; inga nätkrav | Ej körd |
| Fysisk telefon: vanlig appväxling och force-stop | Bekräftat svar finns kvar; obekräftat radioval ger inget event | Ej körd |
| Fysisk telefon: avbrott precis före/under/efter svar | Vid okänt sparbesked ingen optimistisk rätt/fel; samma event kan inte dubblas | Browserfelinsprutning verifierad; verkligt avbrott ej körd |
| Långt pass | Träna frivilligt utan dagkvot; korrekt kontrollräknare; avslut när användaren väljer | Browser verifierad; fysisk acceptans ej körd |
| TalkBack | Startknappar, offerheading, bildens neutrala alt-text, fyralternativsgrupp, vald status, bekräftelse, facit och nästa fråga läses i logisk ordning. Facit får ej läsas innan svar. | Semantisk browserkontroll; TalkBack ej körd |
| Stora systemtexter / liten skärm | 200 % systemtext, liten telefon, stående och liggande; ingen horisontell scroll, knappar och innehåll nåbara via vertikal scroll | [Godkänd i 4C-emulator: riktig Android 200 % systemtext och rotation](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52478369673); fysisk enhet återstår |
| Statusfält / navigation | Ingen överlappning med systemfält; tryckytor, tillbaka/hem och handhavande stämmer | Native Back och dialog verifierade i 4C-emulator; fysisk systemfältskontroll återstår |
| Lång historik | Mät p50/p95 plan/sparning och kallstart med syntetiska 100/1 000/10 000 events, ingen förlust, rimlig väntan | Mobilmätning kvarstår |
| Uppdatering av app med samma scope | Installera verifierat bygge med samma signerare över tidigare test-APK, exakt identisk och fortsatt användbar historik | [Godkänd i CI: versionCode 3 → 4, samma UID, exakt 72 tidigare events och nytt 73:e event](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52465965298); fysisk privat signerare ej testad |
| Icke-debuggbart releasebygge i emulator | Samma certifikat, appprivat historik, verklig native tillgänglighets- och tryckautomation, offline | [Godkänd: 73 före och 74 efter nytt svar och force-stop](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52465965298); fysisk enhet ej testad |
| 4A API 35 emulator: uppgradering och bibliotek | Bibliotekssökning, lokala bilder/källor, återställt sökord, exakt samma studiehistorik (72), fortsatt svar och offline-release (74) | [Godkänd 4 → 5, 11/11 native](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52469770740); fysisk privat uppgradering och TalkBack återstår |
| 4B API 35 emulator: uppgradering och progression | 72 events oförändrade, per-koncept och aggregat från riktig ledger, offline bibliotek/progression, 73 efter nytt svar, 74 efter release med native tryck och omstart | [Godkänd 5 → 6, 11/11 native](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52474892930); fysisk 4B-uppgradering och TalkBack återstår |
| Ny innehållsscope | Vägras utan modifiering till dess att explicit migration godkänts | [5B Android-CI godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52527067520): explicit 0.1.1 → 0.2.0, exakt 72 oförändrade eventrader, nytt 73:e och 74:e svar. Fysisk acceptans återstår. |

En debug-APK är inte en release. Första testdistributionen ska använda ett medvetet valt uppdaterings-/signeringsförfarande. Ingen automatisk nollställning vid förlust eller inkompatibilitet.

4C-kandidaten utökar Androidprovet med systemtillbaka från läsvyer och aktivt pass, riktig textskala 2.0, smalare visningsyta, rotation samt kontrollerad avslutsdialog och exakt bevarad ledger. [Android CI godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52478369673): 6 → 7 med exakt 72 bevarade events, riktig systemtext 200 %, liten emulerad telefon, landskap, native systemtillbaka och dialog, 11/11 native, 74 svar efter non-debug release och force-stop. Fysisk 4C/TalkBack-acceptans återstår. Se [4C-checklista](VALIDATION-STAGE-4C.md).

## 5L.3 – Revisionskandidat

[Automatisk CI godkänd (16/16 native)](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52878058756): verklig sekventiell uppgradering 7→8→9→10 med exakt bevarade 75 historiska eventrader, svar 76 i 0.9.9 och svar 77 i icke-debuggbar release efter byte och omstart offline. Privat 0.9.9-rc.1 levererad, fysisk acceptans kvar enligt [5L.3:s kontrollista](VALIDATION-STAGE-5L3.md).
