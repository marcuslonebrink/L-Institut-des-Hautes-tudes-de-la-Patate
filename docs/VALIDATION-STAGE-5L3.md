# 5L.3 – Samlad Androidaktivering: releaseförberedelse och fysisk acceptans

2026-12-31. Teknisk kandidat 0.9.9-rc.1 (Android versionCode 10, samma paket-ID). Den exakta kunskapsbanken/revisionspolicyn är oförändrad från 5L.2. Ingen användares studiehistorik har lästs eller förändrats.

## Lokala kompletterande kontroller

- Ordinarie webbtestsvit: 25/25 (den befintliga 0.3.0-profilen). 5L.2:s 291/291 domäntester och releasebygge gäller fortfarande.
- Faktisk kandidatbundle i Chromium, nätverk utanför localhost blockerat: ren installation av 0.9.9 utan databas, direktuppgradering från 0.1.1, 0.2.0 och 0.3.0 med fem syntetiska svar vardera samt sekventiell blandad historik med 15 svar. Råa SQL-eventrader identiska. I blandat fall går en uppgraderingsbekräftelse avsiktligt förlorad efter atomär commit, UI visar fel, därefter kan man försöka igen utan att migrera två gånger. Bibliotekets 220 begrepp syns, ett riktigt svar ges via UI, sparbekräftelse och förklaring visas, historiken återöppnas och valideras. Fem scenarier godkända. I det blandade scenariot hittades Harissa i biblioteket med lokalt foto och CC-kredit; smal 320 px och bred 850 px vy saknade horisontell överströmning. Detta är Node SQLite via testbrygga, inte en Android-emulator.
- Kompletterande referensbenchmark med den faktiska slutbanken, syntetisk 0.3.0-historik, fristående SQLite-databaser (lokal utvecklingsmiljö, inte en mobiltelefon). Byteidentiskt prefix efter CAS och fem nya svar i varje fall. Hela banken verifierades på cirka 596 ms i mätningen.

| Tidigare svar | Inspektion + full validering | CAS | Runtime återöppning | Planera och spara nytt svar, median av 5 |
|---:|---:|---:|---:|---:|
| 100 | 18 ms | 2 ms | 6 ms | 9 ms |
| 1 000 | 74 ms | 8 ms | 38 ms | 13 ms |
| 10 000 | 674 ms | 73 ms | 630 ms | 16 ms |

Dessa är enskilda lokala mätningar, inte användarens historik, inte p95 och inte en garanti om starttid/svarstid på fysisk Android.

- Releaseförberedelse: nytt `npm run android:sync:revision`, Gradle `-PpatateRevisionCandidate :app:assembleRelease`, 237 verifierade byteidentiska bundelfiler samt två pixelidentiska ikonlager. `scripts/sign-private-test-apk.sh --revision --check-only` godkänd utan nyckelåtkomst; fel profil gav avslag. VersionCode 10, versionName 0.9.9-rc.1, icke-debuggbar release.
- Privat signering skedde först efter godkänd [exakt Android- och webbkörning](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52878058756). Privata signeraren har exakt samma pinnade certifikatfingeravtryck som 5D; ingen ny nyckel skapades. Publicera varken APK, lösenord eller nyckel i GitHub.

## Slutlig automatisk grind och privat APK

Båda CI-jobben godkända för commit `90209d778373be8fc218911a0f18ab1dc2cdc470` i [körning 52878058756](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52878058756). Appens källor och innehåll verifierades mot exakt den committens träd: 2 804 befintliga filer byteidentiska; endast den lokala signeringshjälpen ändrades, plus nya separata verifieringsskript och dokument.
 
- Ren 0.3.0-installation, direkt 7→9 och sekventiell 7→8→9: rå ledger exakt, 74:e svar, offline, verklig guest reboot, smal vy, 200 % fontskala och systemtillbaka. 16/16 native AndroidJUnitRunner-testfall.
- Non-debug 9 sparade svar 75; verklig installerad 9→10-uppgradering med identisk UID och exakt 75 råa eventrader, nytt 76:e svar och återöppning offline. Non-debug code-10-skalet öppnade bibliotek (220 begrepp), progression och kunde spara svar 77, som låg kvar efter force-stop och ny kallstart offline. Alla dessa rader är skapade i en isolerad CI-emulator; inte den privata testtelefonen.
- Båda CI-jobben använde syntetisk data och Android CI:s temporära signerare. Kandidatens signerade CI-APK och privata test-APK har verifierade 237 byteidentiska webbfiler och två pixelidentiska ikonlager. Privat APK v2/v3-verifierad, zipalign godkänd, signaturfingeravtryck `2da8d89dceab3473e431c3aefc3bb0b0758aa2458f937d3043bfe93bd82ddfc9`, samma paket-ID och högre versionCode än tidigare.
- Privat APK: `Institut-de-la-Patate-0.9.9-rc.1.apk`, 28 453 772 bytes, SHA-256 `aa912f024f1819bdc2e64344199b010c7c0e052203c29f3f49fb66aadeaaf576`. Levererad separat till användarens privata filutrymme, inte GitHub. Ingen offentlig release. Standardbyggprofilen i källkoden kvarstår på 0.3.0 tills fysisk acceptans.

## Fysisk acceptans av privat APK

Installera paketet som en **uppdatering** över den befintliga appen, inte genom avinstallation eller rensning av appdata. Vid fel: avbryt, försök inte nedgradera eller nollställa historiken. En nedgradering efter ändrat scope stöds inte.

1. Öppna den gamla versionen före uppgradering och notera ditt eget antal besvarade frågor (du behöver inte lämna ut innehållet i historiken). Avsluta på startsidan.
2. Installera verifierad privat releasekandidat med samma signerare. Öppna appen, låt första valideringen slutföras och kontrollera att tidigare antal besvarade frågor är identiskt. Biblioteket ska innehålla 220 begrepp. Konceptens klassificering och kö kan ändras av revisionsbedömningen; det är förväntat.
3. Använd flygplansläge, öppna biblioteket och sök exempelvis efter kombu eller harissa. Foto, käll-/bildkredit och förklaring ska finnas lokalt.
4. Träna ett självvalt antal frågor. Bekräfta minst ett svar, kontrollera att det syns som sparat, gå tillbaka till startsidan och kontrollera att räknaren ökat med exakt antalet bekräftade svar. Ingen dagkvot.
5. Stäng och öppna appen offline; räknaren ska stämma. Prova uppfällt telefonläge och gärna stor systemtext. Rapportera endast funktion/avvikelse, inte privata loggrader.
6. Om något fel uppstår, stanna vid det första felet. Avinstallera inte och rensa inte appens data.

Fysisk acceptans, TalkBack och verklig enhetsprestanda kan endast godkännas av test på fysisk enhet. Privat APK lämnas för detta efter godkänd automatisk grind. Ingen offentlig användarrelease eller licensbeslut i denna etapp.
