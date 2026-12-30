# 5K.3 – Redaktionell slutgranskning, pass 3: matens kemi

**Datum:** 2026-12-30. **Status:** kandidat 0.9.3; 5K pågår. Aktiv Androidbank 0.3.0 och appversion 0.3.0-alpha.2 förblir oförändrade.

## Scope och resultat

| Område | Individuellt granskade | Reviderade | Bevarade | Bildstödda före → efter |
|---|---:|---:|---:|---:|
| Matens kemi | 103 | 71 | 32 | 9 → 22 |
| Samlat 5K.1–3 | 358 | 201 | 157 | 45 → 84 |

Hela banken är fortsatt 1 022 frågor, 220 koncept, sju ämnesområden, 374 faktakällposter (+6), 179 unika bilder (+8): 177 CC-fotografier och två ursprungliga snittscheman. 229 av 1 022 frågor har bildstöd (22,4 %, +13). Den ID-baserade [granskningsloggen](EDITORIAL-AUDIT-5K3.json) anger individuella beslut och skäl för alla 103 frågor, ändrade fält samt föregående och ny revision. Alla 919 frågor utanför detta pass är exakt oförändrade relativt 0.9.2, inklusive samtliga 255 tidigare granskade frågor.

## Redaktionella ingrepp

- Korrigerade ett ofullständigt facit i `question.proteinkoagulation-03`: ”Proteinernas koagulation.” angav inte vad som gått fel i en äggkräm. Det nya svaret är ”Äggproteinerna har koagulerat för kraftigt.” Förklaringen beskriver att proteinnätverket kan dra ihop sig och pressa ut vätska. Facit-ID bevarat, frågerevision +1, konservativ repetition. **Ingen omrättning eller omskrivning av historiska svar.**
- Bytte tvetydig diagnos av ett bröd som tappar gas vid hantering till ett konkret fönsterprov. Normal avgasning vid hantering behöver inte innebära svagt gluten. Frågan om chilins placentavävnad utgår nu från ett längdsnitt och begripligt beskrivna delar i svarsalternativen; facknamnet förklaras efter svar.
- Varierade tillämpningar: stärkelse jämfört med reduktion, tillfällig mjukning av bröd vid uppvärmning, färsk ananas och agar, citron och brunfärgning i äpple, sötning och fryspunkt i sorbet, sockrets upplösning jämfört med karamellisering. Fem varianttyper ändrade: gelatinisering-01, karamellisering-04, retrogradering-04, agar-03 och fruit-proteases-05. Nya tillämpningar får inte betraktas som semantiskt likvärdiga med tidigare svar.
- Förtydligade färgens begränsningar: broccoli, äpple, rödkål och choklad. Fettblomning kan bero på bland annat kristallomvandling och migration av fett; bilden bevisar inte exakt orsak. Broccolins färg visar inte på egen hand konsistens. Rödkålens färg i mat är inte ett exakt pH-mått.
- Förtydligade originaltermer i kontext: crème brûlée (bränd grädde), windowpane test (fönsterprov), aquafaba (bönvatten), masa harina (deg + mjöl), kanten (寒天, japansk benämning på agar), fat bloom (fettblomning). Källkontroll för ändrade eller nytillkomna faktapåståenden och termer, utan att etablera nya instruktioner för alkalisk behandling av majs eller hållbarhet hos fruktgeléer.
- Sex nytillförda källposter: UC Davis och Colorado State University Extension om brunfärgning och citrus; Gisslens *Professional Baking* om tillfällig återhämtning vid uppvärmning av bröd; Cambridge Dictionary om masa och harina; Japan Government om kanten i japanska sötsaker. Återanvända relevanta källor om sockertäcke, pektin, reduktion, aquafaba och agar. Samtliga 103 frågor lästes med sina källkopplingar. Det innebär inte en ny fullständig läsning av varje tidigare originalpublikation.
- 17 koncept reviderade inom kemiområdet för bibliotekstext, kompletterade källor eller bildkopplingar; inga andra koncept eller äldre bilder ändrade. Tillfört explicit redaktionell regel om att foton inte kan bevisa en osynlig kemisk mekanism enbart genom färg eller form.

## Bildstöd

Åtta nya reala CC-fotografier har valts efter jämförelse av 19 kandidater och granskats före och efter 4:3-anpassning.

- Samma brödskiva före och efter rostning.
- Vispat spad från vita bönor (inte kikärter; motivet är aquafaba i bred mening).
- Dokumenterad fettblomning och choklad med jämn yta sida vid sida; separat foto av tempererad choklad som krymper i gjutform.
- Rödkålsindikator i flera lösningar.
- Chili i längdsnitt; den ljusa fröbärande vävnaden syns.
- Majs före och efter nixtamalisering; bilden ensam bevisar inte behandlingen.
- Irokanten (färgade agargeléer i japansk nyårsmat).

Sex redan licensierade fotografier återanvänds i nya konceptkopplingar: majonnäs, béchamel, crème brûlée, fönsterprov, stekta ägg och paneer. En tidigare illustrerad fudgefråga blir en textfråga eftersom de centimeterstora sockerkristallerna på fotografiet inte är en representativ jämförelse för grynig fudge; samma foto används fortfarande i kristalliseringsfrågan och biblioteket. Ingen bild har lagts till enbart för att uppfylla en kvot.

Manifestet innehåller upphovsperson, källsida, licens, ändringsbeskrivning, original- och nedladdningsidentitet samt kontrollsumma. BY-SA bevaras även för bearbetning. Vid breda motiv har neutral marginal valts i stället för att kapa delar; agarmotivet är beskuret. Tidigare licenser, krediter, metadata och byteströmmar är oförändrade.

[Helbanksinventeringen](EDITORIAL-INVENTORY-5K3.json) registrerar de 793 frågor som saknar bild, varav 204 får automatisk prioritetssignal för möjlig visuell nytta. Det är inte en redaktionell bildbedömning. Inga explicita bildreferenser saknar bild och ingen bokstavlig facittext i alttext enligt normaliseringen. Inget extremt längdutslag i kemiområdet; tio kvarstående extrema längdsignaler i hela banken, utanför kemipasset.

## Versions- och migrationsgrind

Fråge-, alternativ-, facit-, koncept- och käll-ID bevarade. Oförändrade poster får ingen ny revision; reviderade frågor och koncept får exakt +1 revision. Ingen av de 71 reviderade frågorna har godkänts för automatisk semantisk ekvivalens i en framtida migrering. 30 finns redan i 0.3.0. Konceptrevisioner kan även medföra repetition av andra frågor i berörda koncept. Det numeriska utfallet av konservativ repetition avgörs vid 5L:s samlade historikanalys. Historiska events får inte skrivas om. Ingen ny APK eller fysisk Androidverifiering.

## Verifiering

- Releasevalidering och föregående övergång: 0 fel, 0 varningar. JSON Schema, TypeScript och sju separata nya kärntester godkända. Full slutlig testkörning: **234 godkända, 0 underkända**. Kärntesterna verifierar scope, revisionsdisciplin, bevarande av befintliga bilder/licenser/ID, nya fotografiers proveniens, helbanksinventering, konservativ syntetisk replay av 250 tidigare svar och ett nytt svar samt den korrigerade facittexten.
- Chromium offline: alla 71 reviderade frågor besvarade och återkopplingen jämförd med bankens rationale. 20 bildstödda reviderade frågor öppnade med bildkrediter efter svar. Test av hela banken, bildfilter, kemifilter, originaltermer, biblioteksbilder, 320 px/150 % text och noll HTTP-anrop. Syntetiskt test är inte aktivering eller fysisk användartestning.

## Nästa

358/1 022 (35,0 % avrundat) har nu granskats individuellt i 5K, 664 återstår. 5K.4: råvarukunskap del 1, 155 frågor genom paneer i konceptordningen. 5K.5: resterande 154 frågor från ricotta. Se [granskningsplanen](EDITORIAL-PLAN-5K.md). Granskningen har gjorts av modellen, inte av en oberoende gastronom. Efter slutgranskning och aktivering i 5L prioriteras tillagningsmetoder, matens kemi samt fonder och såser i framtida kunskapsuppdateringar.
