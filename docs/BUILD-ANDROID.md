# Bygggrund för Android (3A–4B)

## Fastlagd första byggkombination

| Del | Version/val |
|---|---|
| Node.js / npm (lokalt verifierade) | 24.24.0 / 11.21.3 |
| TypeScript | 5.9.3, `strict: true`, hela core + app + tester |
| React / React DOM | 19.3.1 |
| Vite / React-plugin | 7.3.8 / 5.2.0 |
| Capacitor core, Android, CLI | 8.7.2 (samma version) |
| Java | JDK 21 (verifierad Eclipse Temurin 21.0.13.1+2; CI JDK 21-patchström) |
| Android Gradle Plugin / Gradle | 8.13.0 / 8.14.3 |
| Android SDK | min 24, compile/target 36; Build-Tools 35.0.0 (AGP:s val) och 36.0.0 (verifieringsverktyg) |
| Paket-ID | `se.institutpatate.app`, lokalt utvecklingsval |
| Appversion | `0.2.0-dev.2`, versionCode 6 (4B privat testversion, pilot 0.1.1) |
| SQLite | Androids inbyggda SQLite via egen liten Capacitor-Java-brygga; inget extra SQLite-plugin |

Npm-beroenden har exakta direkta versioner och innehållsintegritet/transitiva versioner i `package-lock.json`. Gradle-wrappern anger distributionens SHA-256; wrapper-JAR kontrollerades mot den officiella checksumman. Versionsriktningen 8.x och API 36 följer [Capacitor 8:s Android-dokumentation](https://capacitorjs.com/docs/v8/android/setting-target-sdk). Använd [SDK Manager](https://developer.android.com/tools/sdkmanager) för Android SDK; installera **JDK**, inte endast JRE. Appen bygger mot minSdk 24, men kräver dessutom modern, uppdaterad system-WebView (Vite-target Chrome 111; faktisk äldsta stödda WebView ska enhetstestas). Det är inte ett löfte om fungerande app på alla Android 7-enheter.

## Reproducera

Installera Node 24, JDK 21 och Android SDK; ange `JAVA_HOME` och `ANDROID_HOME` i den lokala miljön. SDK ska ha `platforms;android-36`, `build-tools;35.0.0`, `build-tools;36.0.0` och `platform-tools`. Android Studio kan användas, men behövs inte för kommandoradsbygget.

```bash
npm ci
npm test
npm run validate:pilot
npm run typecheck
npm run build
npx --no-install playwright install chromium --only-shell
npm run test:bundle
npm run android:sync
cd android
./gradlew --no-daemon :app:assembleDebug :app:assembleDebugAndroidTest
cd ..
python3 tests/verify-android-apk.py
```

På Windows körs `gradlew.bat` från `android/`. Linux kan behöva Playwrights webbläsarberoenden (`playwright install --with-deps chromium --only-shell`). `npm run android:debug` är en Unix-genväg till synkronisering och debugbygge. I GitHub används separata jobb för domän-/webb och Androidbyggkontroll. Runnern installerar explicit Android Command-line Tools 19.0 från Googles officiella arkiv med SHA-256 (första CI-körningen visade att sdkmanager inte fanns på PATH). CI laddar **inte** upp någon APK eller signeringsnyckel; versionslåsta actions och endast läsbehörighet. Tredjepartsnotis för Capacitor-mallen finns i `android/licenses/`. Det är inte en licens för Institutets egen kod eller kunskapsbank.

Androids `app/src/main/assets/public`, Capacitors genererade konfigurationsfiler, `dist`, Gradle-buildmappar och APK-filer skapas lokalt vid build/sync och ska inte versionshanteras. Under 3A kördes bygget med officiella SDK-/JDK-paket och temporär truststore för utvecklingsmiljöns förinstallerade proxy-CA; TLS-verifiering var på. Ingen proxykonfiguration, certifikatfil, SDK, JDK eller lokal nyckel ska ligga i repositoryt.

## Det avgränsade skalet (3A) och studiecykeln (3B)

Appen startar React-vyn med Institutets färger och öppnar det bundlade pilotpaketet med ordinarie releasevalidator och lokala bildbytes. UI visar teknisk godkännandestatus endast efter lyckad validering. Felaktig bild eller paket stoppar aktivering. Bundlingen importerar inte fixturepaket, Node SQLite-adapter eller externa nätbilder. Nativeprojektet har originalgenererad potatisikon med vattniga ögon och pussmun (legacy- och adaptive-resurser) och skoggrön splash, inte Capacitors standardsymbol. Visuell acceptans av Androidikonen och systemfält på riktig enhet återstår.

3B kopplar in riktig fri träning och frivillig kunskapskontroll. Den ordinarie appen innehåller ingen testbrygga, testdata i användardatabas, alternativ webblagring eller skenbart fungerande studiepass utan native SQLite. Enhetsverifiering av beständigheten återstår. Debug-APK:n är en intern byggartefakt, inte en användarversion; ingen APK publiceras före faktisk installation och godkända releasegrindar. Androidmanifestet har avstängd appbackup och cleartext, inget Firebase-/Google Services-beroende eller onödig FileProvider. Capacitors Internet-behörighet finns kvar för WebView-kompatibilitet; appen gör inga externa anrop i produktionspaketets testade startflöde. Detta är inte ett påstående om nätverksisolering på alla enheter.

## SQLite-integration

3A introducerar ett **diagnostiskt minnesprov**, `PatateSQLiteProbe`: native `SQLiteDatabase.create(null)`, en commit med syntetisk rad, en avsiktlig rollback och kontroll av resultatet. Bryggan returnerar endast SQLite-version om kontrollen lyckas. Den har ingen åtkomst till study events och skapar ingen beständig fil. Instrumenterade tester för paket-ID och SQLite-provet kompileras. De har inte körts på emulator/enhet i 3A.

3B implementerade den riktiga `StudyEventStore`-adaptern enligt [transaktionskontraktet](RUNTIME-STORAGE-v1.md) med en atomär native-metod per append. Skicka inte BEGIN/INSERT/COMMIT som separata JS-anrop. Använd appprivat databas, unika presentation/event-ID:n, scope och logghuvud-CAS i samma native-transaktion. Kontrollera fel och bevara historik; återanvänd de syntetiska scenarierna från Node-referensen. Androids äldre SQLite-versioner kan sakna STRICT-tabeller; implementera kompatibla CHECK-/unika constraints och explicit validering i stället för att anta Node SQLite 3.54.1. Verifiera transaktioner, omstart, offline, timeout, återhämtning och kompatibilitet på Android innan distribution.

Den implementerade bryggan `PatateStudyStore` och `StudyDatabase` skapar databasen `patate-study-v1.db` i appens privata databaskatalog. Endast scope, konsekvent huvud/snapshot och atomär append exponeras; inga generella SQL-anrop. Källfilerna finns i `android/app/src/main/java/se/institutpatate/app/`. Instrumenterade syntetiska tester i `android/app/src/androidTest/` täcker även konkurrerande skrivningar, rollback, saknad/skadad databas och återöppning. Totalt elva Androidtestfall är kompilerade, inte körda här.

När emulator eller Androidenhet finns tillgänglig körs de på Android:
```bash
adb devices -l
cd android
./gradlew --no-daemon :app:connectedDebugAndroidTest
```

Därefter ska appen installeras och studier faktiskt köras offline samt efter processavslut och omstart. Ingen distributions- eller uppdateringssigneringsnyckel är beslutad ännu. Se [3B-verifieringen](VALIDATION-STAGE-3B.md).

## Emulator i CI (3C)

Det versionshanterade arbetsflödet installerar också officiell API 35 Google APIs x86_64-systemimage och emulator, i en isolerad GitHub-hosted runner. KVM krävs för detta jobb. [3C:s verifierade körning](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52384016670) gav 11/11 godkända AndroidJUnitRunner-testfall och fullständig installerad appcykel i flygplansläge med adb och debug-WebView, inklusive 72 events och verklig Android-omstart. Se [3C-verifiering](VALIDATION-STAGE-3C.md). Observera att inga fungerande uppdateringar mellan innehållsscope 0.1.0 och 0.1.1 påstås; de tidigare APK:erna har aldrig delats.

## Privat testbygge (3D)

Bygg `./gradlew --no-daemon :app:assembleRelease` efter ny `npm run android:sync`. Det unsigned releasebygget har appfelsökning avstängd. `scripts/sign-private-test-apk.sh` signerar med en redan etablerad privat testnyckel och verifierar innehåll, version, zipalign och signatur. Ingen nyckel eller APK publiceras i repositoryt. CI använder en separat temporär testsignerare. [Godkänd CI 52465965298](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52465965298): verklig 3C-baseline → 3D med exakt 72 bevarade syntetiska events, 73 efter nytt svar och 74 efter icke-debuggbart releaseprov; 11/11 native testfall. Se [3D-verifiering](VALIDATION-STAGE-3D.md).

## 4A

Samma privata alfa-certifikat (pinnat offentligt certifikatfingeravtryck), samma innehållsscope, versionCode 5. [Godkänd CI 52469770740](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52469770740): oföränderlig 3D-baseline → 4A, 4 → 5 med exakt 72 tidigare events, bibliotek oförändrad historik offline; 73 efter nästa svar, 74 efter icke-debuggbart releaseprov och omstart. 11/11 native testfall. Fysisk privat uppgradering återstår. Se [4A-verifiering](VALIDATION-STAGE-4A.md).

## 4B

Samma privata alfa-certifikat och pilot, versionCode 6. [Godkänd CI 52474892930](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52474892930): oföränderlig 4A-baseline 5 → 6, samma UID, exakt 72 events före och efter båda läsvyerna offline, 73 efter nytt svar, 74 efter non-debug release och force-stop. 11/11 native instrumentering, fysisk privat uppgradering kvar. [4B-verifiering](VALIDATION-STAGE-4B.md).

## 4C

Samma privata certifikat, paket-ID och pilot, versionCode 7 (0.2.0-alpha.1). Oföränderlig 4B-baseline 6 → 7 i CI. Ny liten native navigationsbrygga, systemets fontScale, safe-area och enhetsprov med riktig Android systemtillbaka, stor text och rotation. Lokalt byggda debug-, non-debug release- och instrumenterings-APK med verifierat paketinnehåll; [CI 52478369673 godkänd](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52478369673): 11/11 native, exakt 72 tidigare events efter uppgradering och navigation, 73 efter nästa svar, 74 efter non-debug release och force-stop. Riktig 200 % systemtext, liten visningsyta, rotation och systemtillbaka godkända. Se [4C-verifiering](VALIDATION-STAGE-4C.md).


## 5D

Android 0.3.0-alpha.2, versionCode 9, paket-ID och privata certifikatet oförändrade. 76 koncept, 330 frågor och lokala bilder; migreringsgrind mot båda tidigare scopes. Bygg och signera enligt samma låsta verktygskedja; `tests/verify-android-apk.py` verifierar 32 WebP och två PNG. CI bygger båda pinnade föregångarna och testar fräsch installation, direkt och sekventiell uppgradering, Androidomstart och non-debug release. Se [5D-verifiering](VALIDATION-STAGE-5D.md) för verifieringsstatus.

## 5L.3 – Privat revisionskandidat 0.9.9-rc.1

```bash
npm run android:sync:revision
(cd android && ./gradlew --no-daemon -PpatateRevisionCandidate :app:assembleRelease)
bash scripts/sign-private-test-apk.sh --revision --check-only
```

Bygg med exakt verifierade källor, granska först den aktuella CI-körningen. När både web/core och Android är gröna får samma etablerade privata nyckel användas genom `scripts/sign-private-test-apk.sh --revision KEYSTORE PASSWORD_FILE OUTPUT_APK`. Kontroll av profil, innehåll, version, zipalign och certifikatpin är obligatorisk. Filen levereras privat. [5L.3:s valideringsprotokoll](VALIDATION-STAGE-5L3.md) beskriver grinden och fysisk acceptans.
