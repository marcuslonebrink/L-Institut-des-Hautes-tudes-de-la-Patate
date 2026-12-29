# Etapp 4B – Progression

2026-12-29 · utvecklingskandidat 0.2.0-dev.2, versionCode 6

## Avgränsning

Privata 4A-testversionen rapporterades fungera bra på fysisk telefon, även i uppfällt läge med stor skärm. Ingen specifik enhetsmodell, Androidversion eller detaljerat TalkBack-/avbrottsprotokoll rapporterades. 4B implementerar F06 utan migrationsbehov, utan byte av signerare eller innehållsscope och utan ändring av pilot 0.1.1, frågeval, schema, kontrollkriterier, databas eller dagkvoter.

## Pedagogisk läsmodell

- En separat, serialiserad detaljläsning med samma verifierade replay-snapshot och append-only historik som den befintliga startsidan. Ingen extra studiedatabas, inget facit, event-ID eller fråge-ID i UI-projektionen; inga append-anrop från progressionen.
- 20 koncept ordnas efter kunskapsläge (behöver övas, under inlärning, nytt, befäst i frågebanken), sedan förfall och svensk titelordning. Filter för kunskapsläge och område kombineras, urval och fokus återställs från detalj.
- Dagens svar är antalet faktiskt registrerade svar med den aktuella lokala studiedagen (lagrad dag, inte UTC och inte ett mål). Begreppets antal besvarade varianter avser distinkta aktiva fråge-ID:n med registrerade svar, inte en kompetensprocent.
- Bankstatus och orsak kommer oförändrade från reduceraren. Befäst kräver minst två olika kvalificerande rätta frågor på olika studiedagar, med senaste kvalificerande observation fördröjd minst 24 timmar från tidigare konceptsvar. Fel återställer evidensserien; klassningen är inte en praktisk kompetensmätning.
- Förfall (inklusive revisionsbehov), framtida schematid, historiska svar/fel, antal kvalificerande observationer, första fördröjda svar och kontrolltillgänglighet presenteras separat. Kontrollens första registrerade svar är inte samma sak som bankstatus; >=24 timmar räknas vid presentation och en ny studiedag krävs. Även fri träning kan ge sådan observation; tidigare obesvarade presentationer loggas inte och varianter kan ta slut. Inget blint prov utlovas.
- Ingen progression under aktiv eller osäker examination. Omläsning vid inträde, synlighet och varje minut; vid fel (t.ex. klocka bakåt) tas siffror bort i stället för att visa syntetiska nollor. Läsmodell och historik är lokala och används offline.
- Samma akademiska formspråk, semantiska filter och textstatus (inte enbart färg). 320 CSS-px och 200 % DOM-text samt 840 CSS-px testas lokalt; Android-systemtext och faktisk TalkBack återstår.

## Verifiering

- 140/140 kärntester, 19/19 Chromiumprov i första fulla lokala omgången. Fem nya rena detaljtester och ett SQLite-runtimeprov verifierar tom historik, daggräns, förfall även vid befäst bankstatus, rätt/fel på fördröjd variant, kontrollstatus, aggregering och helt oförändrad historik över flera runtimes.
- Tre nya webbläsarprov för verkliga studieflöden, filter/navigering/fokus, första fördröjda svar över dygnsgräns, fel/återhämtning vid klockåtergång och samtliga 20 detaljvyer vid liten och bred viewport. Bilder granskade visuellt med syntetiskt innehåll.
- Pilot och fixture: 0 fel, 0 varningar; schema 2020-12 + åtta ogiltiga strukturella varianter. Pilotblob `ef0fdd1d4b8892de93b083eabed724a447a8ebd1` oförändrad.
- Androidgrind: oföränderlig 4A-baseline `d455d02f804cc040144a5e8f61a8973ee87f8eec`, uppgradering 5 → 6 med temporärt CI-certifikat och samma UID, riktig historia med 72 events efter offlinepass och omstart. Verifiera bibliotek och progression offline och jämför alla 72 events byte-/innehållsmässigt före/efter. Spara sedan svar 73, installera non-debug release och testa båda läsvyer med native tillgänglighetsautomation samt svar 74 och omstart.
- Slutligt CI- och signeringsresultat rapporteras separat. Kvar: fysisk 4B-uppgradering, riktad Android-/TalkBack-acceptans och sammanhållen navigation (4C), oberoende sakkunnig/pedagogisk granskning, nytt innehåll, migration/export och licens. Ingen offentlig APK eller signeringsnyckel.
