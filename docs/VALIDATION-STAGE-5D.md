# Etapp 5D – säker aktivering av den andra kunskapsexpansionen

2026-12-29 · Android 0.3.0-alpha.2 (versionCode 9). Samma paket-ID och privat signerare som 5B; aktivt innehåll i källkoden 0.3.0 med 76 koncept, 330 frågor, 78 faktakällor och 34 lokala bilder (32 fotografiska, två diagram). **Ingen ändring av 5C:s innehåll eller bildfiler.** Inga dagliga eller sessionsbaserade kvoter.

## Migreringskontrakt

- Exakt avgränsade enkelriktade övergångar: 0.1.1 → 0.3.0 direkt eller 0.2.0 → 0.3.0. En befintlig 0.2.0-logg kan innehålla både 0.1.1- och 0.2.0-events. Ingen ommärkning av gamla events; nya svar bär 0.3.0. Ingen nedgradering, godtycklig versionsövergång, reset eller import.
- Tre oförändrade kataloger valideras med faktiska lokala bildbytes från senaste banken. Additiv identitet verifieras för båda stegen och för direktvägen; alla tidigare fråge-, koncept-, ämnes-, käll- och bildposter samt pensionerade ID:n måste matcha.
- Endast om ordinarie öppning rapporterar scopekonflikt inspekteras en tillåten föregångare. Fingeravtryck över sekvensordnade, längdprefixade råa event bodies, aktiv scope och logghuvud används som atomär CAS. Native målscope är fast 0.3.0; Node-referensen stöder även 5B-övergång för syntetiska tester.
- Föregångarens eventversioner måste vara explicit kända. Blandhistorikens 0.1.1-prefix återspelas mot just pilotkatalogen så att framtida fråge-ID:n inte accepteras på ett gammalt event. Hela historiken återspelas mot aktiv tidigare och ny katalog. Alla tidigare projektioner, antal och tider måste matcha; nya poster ska vara orörda.
- Native skrivtransaktion läser om den kontrollerade snapshoten med full synkronisering, uppdaterar endast study_scope.content_version, aldrig study_event. Stale head, ändrad body, ogiltig målversion, okända scopes eller SQL-fel stoppar övergången utan reset. Efter commit öppnas den nya scopet igen; huvud och eventlista jämförs. Vid förlorad bekräftelse kan redan committad logg återöppnas utan upprepad migration.
- Appen använder samma befintliga SQLite-databasnamn och ingen ny datalagring. Vid fel blockeras studiestart; ingen tom alternativ logg skapas. Säkerhetskritiska fakta och pedagogisk metod ändras inte.

## Testgrind

- Node-referensen: 162 kärntester, inklusive fyra nya testfall för blandad historik, råa eventrader, båda migrationsvägarna, tom/färsk föregångare, felaktiga scope/event-ID:n, SHA-CAS, konkurrerande append, rollback och ny logg efter commit.
- Produktionswebben: 25 browserfall, inklusive 350 svar utan kvot och alla 34 bildfrågor, bibliotek/progression på 76 begrepp, originaltermssökning, direktuppgradering och blandhistorik med förlorad migrationsbekräftelse. Lokal webbläsarkontroll av den inbyggda appen via testbrygga; ingen sådan brygga i faktisk Android.
- Lokal Androidkompilering: debug, instrumentation och unsigned non-debug release. Verifiering av 37 byte-identiska bundelfiler samt två pixel-identiska ikonlager i båda app-APK:erna. Vite rapporterar en större JS-chunk (tre kataloger i samma bundle); starttider på fysisk enhet behöver fortfarande mätas.
- Android CI: tre oberoende syntetiska fall på en avgränsad API 35-emulator, färsk 9-installation, 7 → 9 direkt, 7 → 8 → 9 med faktiska byggda 4C- och 5B-föregångare ur pinnade verifierade commits. Ingen radering inom en uppgraderingskedja. Bara den nyss skapade CI-testappen tas bort mellan separata syntetiska scenarier.
- Sekventiell kedja: 72 pilotsvar, verklig reboot offline, 73:e svaret med 5B-innehåll, 73 oförändrade råa eventrader efter 9, 74:e med 0.3.0. Läsning av ny bild med kredit, progression, systemfontskala 2.0, rotation och native Back, 15 instrumenteringsfall och non-debug release med 75:e svaret efter omstart. CI använder en separat tillfällig signerare, aldrig den privata nyckeln.
- Privat APK levereras först när båda CI-jobben är godkända och lokal signatur, zipalign, versionsidentitet och paketinnehåll verifierats.

## Kända avgränsningar

Fysisk Android-acceptans och TalkBack, mätning på äldre telefoner, strömavbrott under själva commit, export/återställning, oberoende fack- och rättighetsgranskning och licens för källkod återstår. Ingen offentlig APK eller studiedata i repositoryt.

## Verifieringsresultat och privat leverans

[CI-körning 52578262704](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52578262704) för exakt källcommit `a61b233407f4d9b94cb01e2e9e8f55be0dd28467`: båda jobben godkända. 162/162 kärn- och 25/25 webbläsartester, båda offlineförhandsvisningarna, samtliga releasevalideringar med noll fel/varningar. Footer hämtar nu appens faktiska paketversion och verifieras i produktionsbundletest.

Android API 35: ren installation av 9 sparade två events och återöppnade identisk logg offline. Direkt 7 → 9 bevarade exakt de två pilotraderna, samma UID, lade till ett 0.3.0-svar och återöppnade offline. Sekventiell 7 → 8 → 9: 70 följdfrågor, exakt 72 pilotsvar efter riktig guest-reboot; 73:e svaret med 0.2.0; exakt 73 tidigare råa eventrader och tidigare projektion bevarade vid 9, samma UID. Lokal bild med kredit i biblioteket, progression, fontskala 2.0, rotation och native Back fungerade; 74:e svaret i 0.3.0. Native 15/15. Non-debug release: bibliotek och progression offline utan skrivning, 75:e svaret sparat och kvar efter force-stop och omstart. 37 byte-identiska bundelfiler samt två pixelidentiska ikonlager i båda byggtyperna. CI använde en separat temporär signerare och syntetisk historik.

Privat signerad APK: `Institut-de-la-Patate-0.3.0-alpha.2.apk`, 6 636 504 bytes, SHA-256 `da4742776c114b5fc385f42a6d60a9bc77cd0aa9b32440fe678b244bb476a8a8`. Certifikatets SHA-256 identisk med föregående privata alfa: `2da8d89dceab3473e431c3aefc3bb0b0758aa2458f937d3043bfe93bd82ddfc9`. Paket-ID och versionCode 9 verifierade, non-debuggable, zipalign, v2/v3-signaturer och paketinnehåll godkända. Installeras ovanpå tidigare app; avinstallera inte. Fysisk acceptans återstår. APK och privata signeringsuppgifter lagras inte i det offentliga repositoryt.

Nästa steg 5E: redaktionellt avgränsad expansion med nästa konceptpaket, samma käll-/foto-/distraktorgrindar. Fysisk användaracceptans av 5D dessförinnan.
