# Etapp 3A – Verifierad bygggrund

2026-12-28 · Resultat: **genomfört på byggnivå**. För första gången är en verklig Android-debug-APK kompilerad, men ännu inte installerad eller körd på Android. Nästa moment 3B: vertikal studiecykel och beständig mobiladapter.

## Vad som gjorts

- Installerade och låste TypeScript, React, Vite, Capacitor och Playwright; skapade versionslåst npm-lockfil, strikt typkontroll och webbläsartester.
- Lät den verkliga TypeScript-kompilatorn kontrollera hela domänkärnan och testerna. Två typinferensfel i befintlig kod krävde expliciterad typ; ingen logik eller frågetext ändrades.
- Byggde produktionspaketet med riktig releasepilot, schema, ordinarie validator och bilder från lokala resurser. Teknikvyn är explicit märkt utvecklingsversion och startar inga icke-persistenta studiepass.
- Genererade native Androidprojekt med Capacitor, eget paket-ID, enkel Institutmonogramikon, lokal startup och avstängd appbackup/cleartext. Ingen Firebase-integration eller extern datakälla. Egen native SQLite-diagnostik och två instrumenterade testfall för framtida enhetstest.
- Skaffade den saknade fulla JDK:n, Android SDK, Gradle och officiell headless Chrome inom utvecklingsmiljön; kontrollerade SDK-arkiv mot Googles metadata, JDK-arkiv mot Temurins SHA-256, Gradle-wrapper-JAR och distribution mot officiella SHA-256. Java behövde miljöns redan annonserade truststore-CA; inga TLS-kontroller stängdes av och ingen sådan miljöspecifik fil publiceras.
- Konfigurerade separat GitHub CI för core/webb och Android debugbygge utan artefaktpublicering; faktisk CI-körning behöver observeras separat.
- Se [exakta verktyg och reproduktion](BUILD-ANDROID.md).

## Resultat

| Kontroll | Utfall |
|---|---|
| `npm test` | 122/122 godkända, oförändrade 2E-tester |
| `npm run typecheck` | Godkänd (TypeScript 5.9.3, strict, inga TS-fel) |
| `npm run validate:pilot` | 0 fel, 0 varningar; 20 koncept, 62 frågor, 16 källor, 2 originalillustrationer |
| `npm run validate:fixture` | 0 fel, 0 varningar |
| `npm run test:schema` | Godkänd meta-schema, pilot, fixture och åtta ogiltiga strukturer |
| `node design/prototype-smoke.cjs` | Godkänd (mock DOM enligt 2E) |
| `npm ci --offline --ignore-scripts` i tom temporär mapp | Godkänd installation från lockfil och befintlig npm-cache; separat normal installation och produktionsbygge genomförda |
| `npm run build` | Godkänd, browser-target Chrome 111, 40 moduler; JS ca 331 kB / gzip ca 97 kB, två bundlade PNG |
| `npm run test:bundle` | 2/2 godkända i verklig headless Chrome 161.0.8219.4 (mobilprofil). Lokal validering inklusive båda PNG-filerna, inga externa requests; avsiktligt skadad illustration stoppar aktivering. Inspekterad 390 px bred startvy utan horisontell overflow. |
| `npm run android:sync` | Godkänd kopiering/synk av Vite-build till nativeprojektet |
| `./gradlew --no-daemon :app:assembleDebug :app:assembleDebugAndroidTest` | Godkänd verklig lokal Androidkompilering; JDK 21, API 36, Gradle 8.14.3, AGP 8.13.0. Både debug- och test-APK skapade. |
| APK-kontroll | Debugsignatur godkänd med apksigner; paket-ID `se.institutpatate.app`, version 0.1.0-dev.0, min 24 och target 36; produktionsfiler identiska med browserbuild (byte för byte). Inga fixture-/databas-/nyckelfiler. |
| Androidinstallation / instrumentering | Ej körd; `adb devices` gav ingen ansluten enhet, ingen emulator eller KVM tillgänglig. Två Androidtestfall **kompilerade**, inte godkända genom körning. |

Ingen APK, debugnyckel, testdata, SDK, proxycertifikat eller byggartefakt publiceras. APK:n är endast ett tekniskt skal: ungefär 4 MB lokalt. Verktygskedjan gav standardvarningar från npm/Gradle (proxykonfiguration, flatDir och Gradle-deprecations), inga blockerande kompileringsfel i slutkörningen. Browserinstallationen via Playwrights CDN misslyckades i den aktuella proxyn; exakt motsvarande officiella Chrome for Testing-headlessarkiv hämtades från Google Storage och verifierades mot objektets publicerade checksumma, därefter kördes testerna. Ingen annan webbläsarversion påstås verifierad.

## Kvarstående arbete och beslut

- 3B: riktig vertikal studiecykel med native SQLite-adapter (privat databas, transaktionella appends och exakt retry). 3A:s native minnesprov är inte en adapter eller bevis på beständig lagring. Behåll 2E:s obegränsade fria träning, frivilliga kontroller och ärliga statusetiketter.
- 3C: installation, offline, Androids faktiska WebView och native-transaktioner, processavslut, omstart, tillgänglighet, säkerhets- och rättighetsgrind. Pilotens saktexter är oförändrade. Projektet fortsätter med AI-ledd redaktionell genomgång enligt användarens önskemål; en sådan granskning är inte oberoende sakkunniggranskning. Vid kommande säkerhetskritiska frågor krävs aktuell auktoritativ källgrund och särskild kontroll. Pilotbanken har ännu inga säkerhetskritiska hygien-/temperaturfrågor.
- 3D: verifierad installerbar testversion efter godkänt enhetstest och lämpligt licens-/signeringsbeslut. GitHub CI-körning och eventuell skillnad mellan byggmiljöer följs upp.

**Grindbeslut:** teknisk bygggrund godkänd; går vidare till 3B. Ingen påstådd Android-runtime eller installerbar användarrelease.

## Första GitHub CI-körningen

Första pushen startade båda jobben. Core-/webbjobbet blev godkänt inklusive produktionsbundle och webbläsartester. Androidjobbet nådde godkänd checkout, Node-/Java-installation och `npm ci`, men stoppades före byggning eftersom runnerns `sdkmanager` saknades i PATH (exit 127). Arbetsflödet ändrades därför till explicit installation av samma verifierade Android Command-line Tools 19.0-arkiv som fungerade lokalt, med SHA-256 och kontrollerad SDK-paketinstallation. Den lokala Androidkompileringen förblir godkänd. Den ändrade CI-körningen måste också observeras innan CI kallas verifierad.

### Uppföljning vid inledningen av 3B

Den korrigerade CI-körningen [52376935806](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52376935806) avslutades med success för både core/webb och Androidbyggkontroll. Detta verifierar byggkontrollen, fortfarande inte Androidinstallation eller instrumentering.
