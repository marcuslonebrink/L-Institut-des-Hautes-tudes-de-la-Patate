# Verifiering etapp 3B – vertikal studiecykel

Datum: 2026-12-28 · utvecklingsversion 0.1.0-dev.1 (versionCode 2)

## Leverans

- Verkligt lokalt pilotpaket, releasevalidering före studieaktivering, appnära 2E-runtime och användargränssnitt i React. Fri träning utan förvald pass- eller dagskvot; frivillig fördröjd kontroll; förfall, studieaktivitet, bankstatus och faktisk evidens hålls isär.
- Längre studiepass kan fortsätta till extraövningar. Vid tillfällig pedagogisk spärr visas nästa kontrolltid och möjlighet att avsluta. Ingen dagkvot har tillkommit.
- Fyra semantiska radioalternativ och explicit bekräftelse; facit, motivering och avslöjande bildtext först efter bekräftad lagring. Bildbytes valideras, originalillustrationer visas lokalt. Vid osäker commit kan exakt samma svar kontrolleras; alternativ låses, ingen optimistisk återkoppling.
- Implementerad native Java-brygga och appprivat SQLite-fil, schema/scope, atomär jämförelse och append, unika presentation- och event-ID:n, konsistent snapshot och reducerbaserad full historikverifiering. Ingen tyst reset eller migration. Webb utan Androidbrygga får endast upplysning om plattformsbegränsning.
- Pilotbanken är oförändrad (20 koncept, 62 frågor, 16 källor, två originalillustrationer); ingen ny innehållsrevision. Föregående korrigerade GitHub CI-körning 52376935806 blev godkänd.

## Faktiskt utförda kontroller

| Kontroll | Resultat |
|---|---|
| `npm test` | 126/126 godkända (inklusive fyra nya adapter-/tidskontroller) |
| Typkontroll och Vite-produktionsbygge | Godkända; 48 moduler; JS ca 370,31 kB (gzip 109,04 kB) |
| Pilot och fixture | 0 fel, 0 varningar vardera |
| Schema- och prototyptest | Godkända (åtta ogiltiga strukturer avvisades; prototypens mock-DOM-test godkänt) |
| `npm run test:bundle` | 11/11 godkända i verklig headless Chrome med Pixel 7-profil och Europe/Stockholm |
| Mobilvy | Inspekterade startsida, fråga, feedback och bildfrågor; verkliga Android-systemfält, större systemtext och TalkBack återstår |
| Native Gradle debug- och Androidtest-APK | Bygget godkänt (100 tasks, 35 exekverade och 65 up-to-date) |
| `python3 tests/verify-android-apk.py` | Fem produktionsfiler identiska med browserbundlen, 4 045 105 bytes APK; inga fixtures, studiedatabaser eller nyckelfiler |
| `apksigner verify` / `aapt dump badging` | V2-signatur godkänd; paket-ID se.institutpatate.app, version 0.1.0-dev.1, versionCode 2, min 24 / target 36 |
| Native instrumentering | 11 Androidtestfall kompilerade (9 nya för StudyDatabase, 2 tidigare prov); ej körda – adb visar ingen enhet |
| Faktisk installation på Android | Ej körd; inte en godkänd användarrelease |

Browsern kör den verkliga produktionsbundlen med en **enbart testinjekterad** Capacitor-transport till en riktig temporär Node SQLite-databas. Testbryggan finns inte i produktionsbundlen. Testerna verifierar bland annat rätt/fel och motivering, obekräftat val utan historik, reload, dubbeltryck och långsam commit, avbrott före respektive efter commit, konkurrerande transaktion, frivilligt avslut med okänd sparstatus, 24 timmars kontrollintervall och ny variant, fel scope, korrupt illustration och **70 konsekutiva svar i ett enda fritt pass, inklusive båda bildfrågorna**. Det är inte ett test av Androids OS-SQLite eller WebView. Den första testkörningen identifierade två synkroniseringsproblem i testkoden, och den andra att bildfrågorna har identisk frågeformulering; testet väntar nu på aktiverat formulär och identifierar bildfrågor med neutral alternativtext.

## Återstående risker och avgränsningar

- 3C kör de elva native testerna, appen offline, faktiska enhets-/processavslut, omstart, störd sparning och kontroll av Androids SQLite- och WebView-kompatibilitet. Komfort, TalkBack och stora teckenstorlekar är inte godkända på enhet. Den fulla snapshotens replay och urvalets kostnad vid mycket stor historik behöver mobilmätas.
- Native lagring är ännu inte empiriskt verifierad på Android. Väntande svar finns bara i minnet; vid processavslut bevaras det som faktiskt committats. Rent extern radering av appens data mellan processstarter kan inte särskiljas från första installation. Ingen migrering, export, backup eller återställningsfunktion finns.
- Innehållet är AI-redaktionellt granskat enligt tidigare etapper, inte oberoende sakkunniggranskat. Pilotens saktexter har inte ändrats; licens- och innehållsgrind kvarstår innan distribution.
- Projektet innehåller inga användarhistoriker, privata nycklar eller nya personuppgifter. APK och lokal debugnyckel hålls utanför repo och GitHub Releases. Paket-ID och utvecklingsversion följer 3A. Ingen fungerande webblagring har påståtts.

**Grindbeslut 3B:** implementation, browserintegration och byggkedja godkända. Nästa avgränsade moment är 3C – enhetskörning och innehållsacceptans. Androidruntime, release och uppdateringsbeständighet är inte godkända ännu.
