# Enhetsacceptans för privat testversion

Kör endast med en separat testprofil eller emulator. Använd aldrig en faktisk befintlig användares studieloggar, tidszoner eller nätverksinställningar i automatiska destruktiva tester. Inga användarhistoriker, skärmdumpar med personuppgifter eller testnycklar i repo.

| Test | Förväntat resultat / kriterium | Status |
|---|---|---|
| API 35 emulator: native SQLite-instrumentering | 11 testfall godkända; fil bevaras vid korruption, konkurrens och rollback | [Godkänd 11/11, pilot 0.1.1](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52384016670) |
| API 35 emulator: installerad app | Fullt offlineflöde, 70 svar, omstart, exakt 72 events och samma historik efter omboot | [Godkänd, pilot 0.1.1](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52384016670) |
| Fysisk telefon: start i flygplansläge | Appen öppnas utan nät; båda bilder och frågor visas; inga nätkrav | Ej körd |
| Fysisk telefon: vanlig appväxling och force-stop | Bekräftat svar finns kvar; obekräftat radioval ger inget event | Ej körd |
| Fysisk telefon: avbrott precis före/under/efter svar | Vid okänt sparbesked ingen optimistisk rätt/fel; samma event kan inte dubblas | Browserfelinsprutning verifierad; verkligt avbrott ej körd |
| Långt pass | Träna frivilligt utan dagkvot; korrekt kontrollräknare; avslut när användaren väljer | Browser verifierad; fysisk acceptans ej körd |
| TalkBack | Startknappar, offerheading, bildens neutrala alt-text, fyralternativsgrupp, vald status, bekräftelse, facit och nästa fråga läses i logisk ordning. Facit får ej läsas innan svar. | Semantisk browserkontroll; TalkBack ej körd |
| Stora systemtexter / liten skärm | 200 % systemtext, liten telefon, stående och liggande; ingen horisontell scroll, knappar och innehåll nåbara via vertikal scroll | 320 CSS-px + 200 % DOM-text stress godkänd; Androidinställning ej körd |
| Statusfält / navigation | Ingen överlappning med systemfält; tryckytor, tillbaka/hem och handhavande stämmer | Ej körd |
| Lång historik | Mät p50/p95 plan/sparning och kallstart med syntetiska 100/1 000/10 000 events, ingen förlust, rimlig väntan | Mobilmätning kvarstår |
| Uppdatering av app med samma scope | Installera verifierat bygge med samma signerare över tidigare test-APK, exakt identisk och fortsatt användbar historik | 3D CI-grind implementerad, resultat återstår |
| Ny innehållsscope | Vägras utan modifiering till dess att explicit migration godkänts | Native scopekonflikttest godkänt; migration saknas |

En debug-APK är inte en release. Första testdistributionen ska använda ett medvetet valt uppdaterings-/signeringsförfarande. Ingen automatisk nollställning vid förlust eller inkompatibilitet.
