# Etapp 3D – Privat första testversion

2026-12-29 · Android 0.1.0-alpha.1, versionCode 4

## Avgränsning

Ett installerbart privat testbygge för fysisk användaracceptans, inte en offentlig release. Pilot 0.1.1 är oförändrat (62 frågor, 20 koncept, 19 källor, två illustrationer). App-ID `se.institutpatate.app`, minSdk 24, target/compile 36. Potatisporträttet är både legacy- och adaptiv ikon samt startskärmsikon. Fri träning utan dagkvot, appprivat SQLite, inga konton. Webbport, bibliotek och senare progression ingår inte.

3C:s Androidtest är godkänt även med den nya ikonen: [CI 52386324627](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52386324627). 3D förändrar versionsmärkning och verifierings-/distributionsförfarande; ingen ny innehållsscope eller datamigrering.

## Nya verifieringssteg

- Bygg den oföränderliga källkodsversionen `5d93e8d1a9928d74394b287c1167fefe777f0272` (3C, versionCode 3) och kandidaten (4) inom **samma isolerade runner**, med samma temporära CI-certifikat. Jämför innehållsbankens bytes, app-ID, versionCode och faktisk signatur. Ingen användarnyckel i CI. Nyckeln för CI skapas explicit i runnerns temporära katalog och används för omsignering av båda byggens debug-APK, instrumentering och release; den privata test-APK:ns signatur påverkas inte.
- Installera 3C-versionen, kör ett verkligt offlineflöde, kontrollera dubbeltryck och obekräftat val, lagra 72 syntetiska events, tvinga avslut och starta om Android. Installera kandidaten med `adb install -r` utan rensning, jämför exakt samma history, samma app-UID, verifiera att ett 73:e event kan sparas efter uppgraderingen. Kör 11 native-tester mot den uppdaterade debugappen.
- Signera ett icke-debuggbart releasebygge med den temporära CI-signaturen och ersätt debugbygget utan rensning. Kontrollera att `run-as` vägras, driv den riktiga UI:n via Androids tillgänglighetsträd och adb-tryck, kontrollera 73 tidigare svar, besvara en fråga och kontrollera 74 sparade svar efter omstart. Detta skiljer releasebyggtest från CDP-flödet.
- Kontrollera att alla produktionsfiler i paketet är byteidentiska och ikonlagrens dekodade RGBA-pixlar identiska (AAPT optimerar release-resurser), att inga testdatabaser eller nyckelfiler medföljer, att APK är 16 KiB-anpassad via zipalign (ingen native egen kod) och verifierat signerad.
- Privat test-APK signeras separat, med en dedikerad långlivad testnyckel. Den är inte samma nyckel som CI och inte ett beslut om produktionsnyckel.

## Faktiskt genomförd CI-verifiering

[CI-körning 52465965298](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52465965298), kodcommit `289ac19c9d33c059afb1915fa1f91d573a6eafaa`, **båda jobb godkända**. Android API 35, WebView 124.0.6367.219. Kontrollerat mot slutförda jobbloggar:

- 127/127 kärntester, 12/12 webbläsartester, innehållsvalideringar godkända.
- Samma pilotbank byteidentisk i 3C och 3D. APK-kontroller godkända för kandidatens debug, unsigned release och CI-signerade paket. Samma app-ID, versionCode 3 → 4, samma temporära CI-certifikat, release ej debuggable.
- Verkligt 3C-offlinepass: 2 distinkta events (dubbelsubmit och obekräftat val korrekt hanterade), därefter 70 följdfrågor inklusive båda lokala bilderna; totalt 72 events, integritetskontroll och reducer-replay, identiska data efter full Android-omstart.
- **Verklig uppgradering** med `adb install -r` från versionCode 3 till 4: oförändrat app-UID, exakt samma 72-eventhistorik och ett nytt 73:e event sparat. Inga data rensades.
- **11/11 native SQLite-tester** godkända mot uppdaterade debugappen.
- **Icke-debuggbart releaseprov**: ersatte debug med samma CI-signatur, `run-as` vägrades, Androids verkliga tillgänglighetsträd och adb-tryck användes (inte CDP). 73 befintliga svar, ett nytt svar, 74 sparade efter force-stop och ny appstart, fortsatt offline.

Första 3D-försöken visade två testinfrastrukturproblem: AAPT:s releaseoptimering döpte om/rekomprimerade ikonresurser (nu verifieras resource table och dekodade pixlar) och CI:s implicita debugnyckel låg inte på förväntad sökväg (nu genereras en explicit temporär signerare och alla fyra APK:er signeras med den). Båda åtgärdades före den godkända körningen. Den privata testnyckeln är separat och användes inte i CI.

Den automatiserade 3D-grinden är godkänd. Fysisk telefon, TalkBack, äldre Android/WebView, verkliga uppdateringar signerade med den privata testnyckeln och innehållsmigration är ännu inte verifierade. Test på CI-emulator är inte fysisk användaracceptans.

## Lokala verifierade byggresultat

- Node 127/127; pilot- och fixturevalidatorer 0 fel/0 varningar; Draft 2020-12 schemakontroll godkänd. Strikt typkontroll och Vite-bygg godkända.
- JDK 21.0.13.1, Gradle 8.14.3, SDK 36 (plattform revision 2), byggverktyg 35.0.0/36.0.0: release, debug och instrumentation kompilerade. Release lintVital körd.
- Två kompletta lokala unsigned releasebyggen (det andra offline med `--rerun-tasks`) blev byteidentiska: 3 223 589 bytes, SHA-256 `3df18c188c3d178fb2c1f63eab4f405e06e04e562a1acf4dee4a5689695f4b6b`. Detta visar reproduktion i samma miljö, inte garanti för alla maskiner.
- Privat test-APK: 3 266 732 bytes, SHA-256 `097341640a464de210d4c05645ec87d59ed013b94d782252a60aebcc3f41fde4`, två upprepade signeringar byteidentiska; apksigner v2/v3 och zipalign godkända; versionCode 4, min 24, target 36, inte debuggable, appbackup och cleartext avstängda, exakt fem webbfiler och två ikonlagers dekodade RGBA-pixlar verifierade. Inga nyckel-/testdatabasfiler.
- Offentligt SHA-256-certifikatfingeravtryck för avsedd privat alfa: `2da8d89dceab3473e431c3aefc3bb0b0758aa2458f937d3043bfe93bd82ddfc9`. Scriptet avvisar annan signerare (körd kontrollerad negativ test; ingen utfil skapades). Privata nyckeln och lösenordsfilen är inte med i repositoryt eller APK:n. CI har ett annat temporärt certifikat.

## Signering och databevarande

Nyckelmaterial och lösenord ska stanna i en åtkomstbegränsad lokal privat katalog, utanför versionshanterade filer. Varken APK, nyckel eller testhistorik laddas upp till det offentliga repositoryt eller GitHub Actions. Den verifierade privata APK:n har sparats åt avsedd testare efter bygg- och signaturverifiering, inte som en GitHub-release. Inget publikt distributionsbeslut. Ingen antagen öppen licens eller offentlig distribution; separat beslut krävs före det.

För framtida uppdateringar: samma app-ID, höj versionCode, samma certifikat, samma studie-scope eller explicit verifierad migration. Om testnyckeln tappas bort kan en vanlig signerad uppdatering inte garanteras; använd inte avinstallation som rutinmässig lösning. Säker nyckelbackup/ägarskap och export/återställning ska vara lösta före stabil release eller viktig permanent studiedata. Testkandidaten får inte få en slumpmässig ny signatur vid varje bygge. Se `scripts/sign-private-test-apk.sh`, som kräver en redan skapad nyckel och lösenordsfil, vägrar skriva över en fil, kontrollerar den ursprungliga testnyckelns offentliga certifikatfingeravtryck och verifierar paket och signatur före leverans.

## Fysisk acceptans

1. Installera privat APK på Android 7.0+ med aktuell system-WebView; faktisk kompatibilitet utanför API 35 är ännu ej verifierad. Om Android kräver att installation från aktuell källa tillåts, ge endast tillfälligt tillstånd för det avsedda egna paketet; låt vanliga säkerhetskontroller vara på.
2. Öppna → kontrollera ikon och start; börja fri träning, gör minst fem svar, avsluta passet och notera räknaren.
3. Öppna igen efter normalt appavslut, sedan omstart av telefon; kontrollera oförändrad räknare. Flygplansläge och Wi-Fi av: starta nytt pass.
4. Rapportera endast enhetsmodell/Androidversion, visuell avvikelse eller feltext; ingen personlig studiehistorik behövs. Se [full enhetsacceptansplan](ANDROID-ACCEPTANCE.md).

APK:n är en testversion; inget löfte om bevarad data över framtida scopes eller signerbyten. Fysisk enhetsacceptans och oberoende sakkunniggranskning kvarstår.
