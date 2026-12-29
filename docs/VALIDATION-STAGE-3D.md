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

Resultatet av den nya uppgraderings- och releasegrinden återstår att avläsa i CI; godkänd 3C är inte ett godkännande av 3D. Fysisk enhet, TalkBack och verklig uppdatering med den privata signeraren kan inte påstås verifierade utan enhetstest.

## Signering och databevarande

Nyckelmaterial och lösenord ska stanna i en åtkomstbegränsad lokal privat katalog, utanför versionshanterade filer. Varken APK, nyckel eller testhistorik laddas upp till det offentliga repositoryt eller GitHub Actions. En privat APK kan delas direkt med avsedd testare efter byggverifiering. Ingen antagen öppen licens eller offentlig distribution; separat beslut krävs före det.

För framtida uppdateringar: samma app-ID, höj versionCode, samma certifikat, samma studie-scope eller explicit verifierad migration. Om testnyckeln tappas bort kan en vanlig signerad uppdatering inte garanteras; använd inte avinstallation som rutinmässig lösning. Säker nyckelbackup/ägarskap och export/återställning ska vara lösta före stabil release eller viktig permanent studiedata. Testkandidaten får inte få en slumpmässig ny signatur vid varje bygge. Se `scripts/sign-private-test-apk.sh`, som kräver en redan skapad nyckel och lösenordsfil, vägrar skriva över en fil, kontrollerar den ursprungliga testnyckelns offentliga certifikatfingeravtryck och verifierar paket och signatur före leverans.

## Fysisk acceptans

1. Installera privat APK på Android 7.0+ med aktuell system-WebView; faktisk kompatibilitet utanför API 35 är ännu ej verifierad. Om Android kräver att installation från aktuell källa tillåts, ge endast tillfälligt tillstånd för det avsedda egna paketet; låt vanliga säkerhetskontroller vara på.
2. Öppna → kontrollera ikon och start; börja fri träning, gör minst fem svar, avsluta passet och notera räknaren.
3. Öppna igen efter normalt appavslut, sedan omstart av telefon; kontrollera oförändrad räknare. Flygplansläge och Wi-Fi av: starta nytt pass.
4. Rapportera endast enhetsmodell/Androidversion, visuell avvikelse eller feltext; ingen personlig studiehistorik behövs. Se [full enhetsacceptansplan](ANDROID-ACCEPTANCE.md).

APK:n är en testversion; inget löfte om bevarad data över framtida scopes eller signerbyten. Fysisk enhetsacceptans och oberoende sakkunniggranskning kvarstår.
