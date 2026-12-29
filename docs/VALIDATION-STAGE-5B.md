# Etapp 5B – större kunskapsbank med bevarad historik

2026-12-29 · Android 0.3.0-alpha.1 (versionCode 8), paket-ID oförändrat. Aktivt innehåll i källkoden: 0.2.0, 52 koncept, 218 frågor, 49 faktakällor, 18 bilder (16 CC-fotografiska tillgångar, två egna knivdiagram). Pilot 0.1.1 arkiveras oförändrad på sin tidigare sökväg; endast den nya bankens tillgångar paketeras. Inga kvoter tillkommer. Fotografiernas proveniens återfinns i 5A.1 och photo-credits.json. Bildkrediter efter svar samt i biblioteket; original/licenslänkar kräver internet, inte själva träningsflödet.

## Enkelriktad, exakt avgränsad migrering
- Båda publicerade katalogerna valideras med faktiska lokala bildbytes. Varje historisk koncept-, fråge-, käll-, ämnes- och bildpost måste vara identisk; inga tombstones ändras.
- Normal öppning av aktuell scope fungerar för ny eller redan uppgraderad installation. Endast vid scopekonflikt får den särskilda bryggan läsa en befintlig 0.1.1-snapshot. Okända versioner vägras. Ingen reset, import eller godtycklig SQL-brygga.
- Replay med båda katalogerna måste ge samma historiska fråge- och konceptprojektion, tid och antal. Nya poster måste vara orörda. Den bifogade huvudidentiteten och SHA-256 över sekvensordnade, längdprefixade råa event bodies avgränsar exakt den kontrollerade snapshoten.
- Native SQLite kontrollerar snapshot igen i en exklusiv skrivtransaktion, med synkroniserad beständig skrivning. Endast study_scope.content_version ändras, aldrig study_event. En ändrad rad även med identiskt huvud, gammal skrivare eller misslyckad SQL-operation får inte ändra loggen via migrationen. Efter commit öppnas och jämförs snapshoten igen. Nya svar bär 0.2.0 medan äldre events behåller 0.1.1. Nedgradering till gammalt scope stöds inte.
- Vid osäkert sparbesked kan nästa öppning återspela en redan committad logg; appen skapar inte en ny logg för att kringgå ett fel.

## Testgrind
- Enhetsprov: 150 kärntester, inklusive råa radjämförelser, blandad och fördröjd historik, SHA-CAS, SQL-rollback och felaktig replay.
- Chromium: produktionsbundle med testbrygga och verklig Node SQLite; bildvalidering, 230 svar utan stopp, bildkrediter, alla 52 bibliotek/progressionsartiklar, uppgraderingsflöde, bred/narrow och stor text.
- Android CI: bygger verifierad 4C-källkod (e7a80ed83da22be1899821f805d5b1eca621e40f, versionCode 7) samt ny debug och non-debug release med samma tillfälliga CI-signerare. Fyller gammalt scope med 72 events, testar offline och omstart, installerar versionCode 8 utan radering, jämför metadata, råa eventrader och projektion, läser fotografisk biblioteksartikel med krediter och sparar nytt svar. Native 13 tester, därefter release-smoke. CI-resultat krävs innan privat signering/leverans; dokumentet i sig är inte ett godkännandebevis.

## Kända avgränsningar
Fysisk Android-acceptans (inkl. uppfällbar skärm och TalkBack), avsiktligt strömavbrott under just commit, eventuell återställnings-/exportfunktion, oberoende dubbelgranskning av fackinnehåll och licens för källkod återstår. Inga användardata eller nycklar publiceras. Ingen webbstudieadapter ännu. CI använder inte den privata signeraren.

Nästa steg efter verifierad 5B: 5C, ytterligare avgränsade innehållsexpansioner med samma bild- och redaktionella granskningsprinciper, ny explicit versionsövergång per snapshot.
