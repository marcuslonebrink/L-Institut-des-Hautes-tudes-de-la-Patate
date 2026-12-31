# 5L.2 – Revisionsmedveten migration

2026-12-31. Implementation och lokal kontroll av kandidat 0.9.9.
Standardbygget och den installerade privata versionen ändras inte av denna etapp.

## Beslut och beteende

- Endast de verifierade, utgivna bankerna 0.1.1, 0.2.0 och 0.3.0 får ligga till grund för uppgraderingen till exakt 0.9.9. Kandidaten laddar de fyra exakta filerna och 5L.1-manifestet; SHA-256 och faktiska bildfiler verifieras före lagringsåtkomst. Ingen allmän semver-tolerans läggs till.
- Varje gammalt event kontrolleras mot sin ursprungliga bank. Ursprungligt facit, alternativ, variant, tidsstämplar, revisionspar och originalets schemaberäkning kontrolleras. Ingen gammal händelse skrivs om, läggs till eller raderas.
- För 1 exakt och 263 ekvivalenta frågor (av 330 gamla) härleds den effektiva planen inklusive senaste ursprungliga schemat, fel och förfallodatum. För 66 ändrade frågor behålls svaren som historik; en tidigare besvarad sådan fråga återkommer som revisionsrepetition utan ärvt intervall och utan aktuell positiv evidens. Obesvarade frågor och 692 nya frågor förblir obesvarade.
- Äldre godkänd evidens kan fortfarande räknas om den uppfyller befintliga villkor för oberoende och tidsfördröjning. En kvarstående revisionsrepetition som tidigare besvarats blockerar bemästring av konceptet även om andra frågor har giltig evidens. Befintlig giltig evidens för andra delmål försvinner inte automatiskt. Ett nytt fel rensar konceptets gällande evidens enligt den ordinarie modellen. Inga syntetiska svar eller extra studiepoäng skapas.
- För nya svar använder replay den effektiva planen och de nya revisionsparen. Vid omstart rekonstrueras allt från samma råa logg. En gammal scope-händelse efter en ny avslås. Konceptens faktiska antal försök och första/sista händelse bevaras.
- Native och Node använder en separat, versions- och manifestlåst CAS med fingeravtryck över råa event bodies. Scope ändras atomärt, inga schemaändringar, inget nytt event. Fel före commit lämnar databasen i tidigare skick. Native CAS litar på den betrodda appens fullständiga TS-replay; den är inte i sig en skyddsgräns mot modifierad appkod.
- Webbkandidaten byggs uttryckligen med `npm run build:revision`. Androidkandidaten: `npm run android:sync:revision` följt av Gradle med `-PpatateRevisionCandidate`. VersionName 0.9.9-rc.1, versionCode 10, samma package-ID. Gradle vägrar blanda den aktiva webprofilen och kandidatens APK-version. Standardprofilen ligger kvar på 0.3.0-alpha.2/code 9.

## Lokalt verifierat

- 291/291 Node-tester, inklusive tio nya testfall. Alla 330 gamla frågor i tre syntetiska historiker med enbart rätt, enbart fel och blandade svar; 264 schemalagda, 66 revisionsrepetitioner, 692 nya obesvarade. Oförändrade originalposter och korrekta historiska fel.
- Blandade tidigare scopes, upprepade svar med ärvt intervall, blockerad bemästring, faktiska nya fel, återspelning och nekad reset av ärvt schema.
- Direktuppgradering av alla tre tidigare scopes med och utan svar, samt sekventiell uppgradering. Samma-head modifierad rå body, stale append, fel target, fel manifestpin, SQL-trigger/rollback och återöppning; syntetisk kopia av stängd SQLite-fil kan öppnas och återspelas efter uppgradering. Detta är inte ett nytt export-/återställnings-UI.
- Nekad saknad/förändrad snapshot, manifest, bild, felaktig historisk scope, variant, revision, facit, alternativ eller schema.
- TypeScript-kompilering samt Vite-kandidatbygge. Chromium från den verkliga bundlen visar 1 022 frågor, 220 koncept och 0.9.9; alla fyra packfiler och manifest är byteidentiska, externa nätverksanrop blockerade (inga försök observerade).
- Android debug, instrumentation och osignerad release kompilerade (Gradle 8.14.3/JDK21/SDK36). Båda APK-filerna innehöll 237 kontrollerade webbfiler byteidentiskt, inklusive 226 foton och två diagram; två ikonlager pixelidentiska. Release code 10 ej debugbar. Ingen privat signerare använd, inga APK-filer uppladdade.

## Återstående releasegrind

CI har utökats med kandidatens separata webbundle, native CAS/rollback-test, samma temporära CI-signerare och faktisk emulatoruppgradering av den syntetiska blandade historiken från code 9 till 10 efter de etablerade 7→8→9-proven. Grinden testar råa 75 historiska rader, ny svarshändelse, omstart, offline och icke-debugbar kandidat. Dessa nya Androidkörningar är **inte lokalt körda** (ingen Androidemulator). Resultat från GitHub Actions måste granskas före privat signering. 5L.3 omfattar därefter fysisk Androidacceptans och privat APK; ingen faktisk användarhistorik har använts i testen. Ingen empirisk svårighets- eller psykometrisk validering tillkommer genom en teknisk migration.
