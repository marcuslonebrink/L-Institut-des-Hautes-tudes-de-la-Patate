# Verifiering etapp 3C — Android och innehåll

2026-12-28 · utvecklingsversion 0.1.0-dev.2 (versionCode 3), pilotpaket 0.1.1.

## Faktiskt genomförda delkontroller

- 3B-körningen [52380645136](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52380645136) avslutades med success.
- Den lokala utvecklingsmaskinen saknar KVM och ansluten Androidenhet. GitHub-hosted CI kör en isolerad, nyskapad API 35 x86_64-AVD med OS-SQLite och WebView; endast officiellt SDK, inga nya tredjeparts-actions. Ingen APK, databasfil, nyckel eller testhistorik laddas upp.
- Första verkliga Androidkörningen [52381875165](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52381875165) byggde och installerade både app och Androidtest-APK. AndroidJUnitRunner rapporterade **OK (11 tests)**: minnesprov, återöppning, scope, konkurrerande transaktioner, rollback, skadade/missade rader och bevarande av skadad fil. Den efterföljande installerade appens UI-test stoppades före studiestart därför att testet krävde `mobile_data=0`, trots aktivt flygplansläge. Testkravet ändrades till flygplansläge + Wi-Fi av + **ingen aktiv standardnätanslutning** enligt Androids ConnectivityService, en direktare kontroll. Det är ännu inte ett fullständigt godkänt offlinepass.
- Granskning av alla koncept och frågor gav [pilot 0.1.1](PILOT-EDITORIAL-AUDIT-3C.md). 19 källor, 38 frågor med omarbetade alternativ och minskad längdledtråd (28 till 9 ensamt längsta rätt alternativ). Alla 62 frågor, 20 koncept och två originalillustrationer bevarade. Inga ändrade lärandemål/facit-ID:n, inga säkerhetskritiska frågor. Schema och föregångarövergång: 0 fel, 0 varningar.
- 127/127 Node-tester, typkontroll och Vite-bygg godkända. 12/12 lokala headless Chrome-tester med testbrygga godkända, inklusive ny tangentbords-/fokusordning och 320 CSS-px/200 % textstorlek utan horisontell overflow. Detta är inte TalkBack på Android.

## Vad det installerade-app-testet kräver

`tests/android/emulator-ci.sh` vägrar köras utanför en färsk isolerad GitHub-hosted runner. Endast en specifik emulatorserial och nytt app-ID. Ingen `pm clear`, generell databasskrivning eller åtkomst till verklig studiedata.

`tests/android/installed-flow.mjs` använder adb och det installerade debug-APK:ets lokala WebView-CDP för att driva verkliga UI-kontroller. Ingen falsk nativebrygga; ingen simulerad klocka eller ersatt produktionskod. Den ska kontrollera:

1. Flygplansläge, Wi-Fi av och ingen aktiv default network, verkligt Android-plugin och säker WebView-origin.
2. Kontroll utan fördröjd evidens får inte ge frågor. Rätt och fel svar, två submit-händelser i samma JS-tur, obekräftat val.
3. Verkligt force-stop; läs temporärt enbart syntetisk SQLite-kopia medan processen är stoppad, integritetskontroll, exakt två events. Återstart bevarar historik.
4. 70 konsekutiva svar efter omstart, båda lokala bilder, frivilligt passavslut och 72 sparade events. Inspektion och replay av verkliga Androidgenererade review events samt oförändrad tidigare prefixhistorik.
5. Full omstart av Androidgästen med nytt boot-ID, kvarvarande offlineinställningar, identisk data.

Koden och arbetsflödet är integrerade. Godkännande av hela denna kedja kräver observerad slutförd installerad-app-körning; se aktuella [GitHub Actions](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions).

## Fortsatta grindar

- Kontrollera den nya pipelinen: verifierad körning med den reviderade pilotbanken. Native instrumenteringsresultatet ovan gäller första emulatorbygget (pilot 0.1.0).
- [Enhetsacceptansplan](ANDROID-ACCEPTANCE.md): verklig pekinteraktion, fysisk Androidenhet, systemfält, TalkBack, systemtext och skärmläsare, faktisk prestanda, avbruten sparning och uppdateringsprov. Webbläsarens förstoring och CDP-klick är inte samma sak som test på fysisk enhet.
- Innehållsrevision 0.1.1 innehåller starkare källor och förbättrade distraktorer men saknar oberoende sakkunniggranskning och användarpilot. Licens/signering måste beslutas innan distribution. Ingen migration av historiska 0.1.0-ledgers implementerades, och inga har delats med användare. Innehållsbytet är medvetet en ny utvecklingsscope; äldre ledgers vägras och bevaras.
