# Etapp 4A – Bibliotek och sökning

2026-12-29 · utvecklingskandidat 0.2.0-dev.1, versionCode 5

## Avgränsning

Första privata alfa 0.1.0-alpha.1 rapporterades fungera bra på fysisk telefon av testaren. Enhetsmodell, Androidversion och detaljerade TalkBack-/systemtextprov rapporterades inte; det är inte ett fullständigt acceptansprotokoll.

4A realiserar F05 (kunskapsbibliotek): alla 20 begrepp i pilot 0.1.1 och sex ämnesområden, originaltermer, synonymer, ämnesfilter, förklaringar, lärandemål, förkunskapslänkar, originalbilder och källreferenser. Läsvyn använder samma releasevaliderade paket som träningen, utan nätkrav. Ingen separat ämnesdatabas, varken ny studiedata eller frågebanksexpansion. Innehållsscope 0.1.1, app-ID och Androids SQLite-format är oförändrade. 4B tar den fördjupade progressionen, 4C enhetspolering och avgränsad acceptans.

## Design och data

- Läsmodellen är en fryst projektion av det fullständigt validerade paketet. Titel, synonymer, originaltermer och ämnen indexeras lokalt; klara bilder och källor härleds via befintliga ID:n. Inga fråge-/facitposter, examination eller skriv-API i biblioteksmodellen. Paket med underkänd granskning, referens eller bildhash vägras före läsning och lagringsöppning.
- Sökning är skiftläges-/accentokänslig för latin (ex. sauté, förvällning, réduction), bevarar japansk skrift och använder AND för sökord. Exakt titel eller term rankas först; annars svensk titelordning. Ämnesval kombineras med sökning, med förberedelse för underämnen. Inga typo-gissningar eller automatisk nätuppslagning.
- Originaltermer språkmarkeras semantiskt, källor har titel, utgivare, avsnitt och utgåva/datum. Källornas HTTPS-länkar är uttryckligen märkta som internetkrävande; inga källsidor hämtas automatiskt. Bilder är lokala och separat beskrivna (full bildtext i läsläge).
- Biblioteket nås från startsidan. Ingen biblioteksnavigation under en pågående eller osäker examination. Tillbaka från artikel återställer sökning, ämnesfilter och fokus till resultatet; åter till startsidan gör ordinarie omläsning av lokala räknare. Öppning av bibliotek och läsning av begrepp skapar inga review events eller ändrar repetitioner. Inga dolda dagkvoter.
- Skogsgrön/elfenben, seriftexter och samma potatisikon. Förberedda tryckytor, synlig fokusordning, läsbara tomtillstånd och textförstoring; fysisk Android-/TalkBack-kontroll är kvar.

## Verifieringsplan och status

- 7 nya rena tester för läsmodell, index, sökspråk, ämnesfilter/AND, källor/bilder och felaktigt eller muterat paket. Samtliga 134 kärntester godkända lokalt före bygg.
- 3 nya webbläsarprov: sökning/filtrering utan externa anrop, bild/källor/förkunskaper, bevarad historik och fokus, tangentbord och 320 CSS-px vid 200 % text. Övriga regressionsprov för studieflöde behålls.
- Bygg och verifiera privata test-APK:n med samma alfa-certifikat och högre versionCode. Ingen APK/signering eller faktisk studiedata i offentlig repo.
- Isolerad Android API 35: bygg oföränderlig 3D-baseline (`01abbe09a70e593ca92227e9a00f0e38737d5b05`) och kandidat, samma temporära CI-certifikat. Faktisk uppgradering 4 → 5 efter 72 offline-events och omstart. Besök biblioteket, lokalsök, läs koncept, bild och källor och verifiera oförändrade SQLite-events; svara därefter igen och kontrollera den icke-debuggbara varianten via native UI och appomstart. Detta är inte fysisk användaracceptans eller en uppgradering med den privata signeraren.

Slutligt resultat för 4A avläses separat från CI/byggloggar. 4B/4C återstår; ingen generell offentlig licens eller distribution beslutad. Bibliotekets fakta är den tidigare AI-redaktionellt granskade bankens innehåll (inte oberoende sakkunniggranskat). Inga nya källpåståenden har genererats.
