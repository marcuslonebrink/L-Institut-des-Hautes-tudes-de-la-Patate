# Verifiering etapp 2D – Långtidsstresstest

2026-12-28 · Motor/evidens `patate-baseline-1` oförändrad · urval `patate-selection-2d`

## Slutsats

**Simuleringsetappen är genomförd, inte en validering av mänskligt lärande.** En reproducerbar, allvarlig urvalsbrist vid återkommande fel har åtgärdats och regressionstestats. Två mätproblem behöver behandlas före ett pedagogiskt ambitiöst appskal: intensiv exponering kan förhindra fördröjd oberoende evidens, och igenkänning av kända frågor kan felaktigt ge sken av begreppsförståelse. Obegränsad studietakt är kvar. En prestandarisk vid lång logg är också kvantifierad.

## 1. Metod

- Faktiska pilotpaketet 0.1.0: 20 koncept, 62 frågor. Ett separat validerat, syntetiskt fixturepaket med 120 koncept och 360 frågor stressar möjlig framtida bankstorlek, men är inte produktionsinnehåll.
- 13 profiler (varav fyra oberoende seed för rena gissare), 1 424 simulerade kalenderdagar per omgång, högst 120 dagar för en profil. Två identiska scenario-omgångar, före och efter ändringen. 49 682 registrerade svar per omgång, totalt 99 364.
- Alla tider, takt och sannolikheter definieras i [profiles.ts](../tests/simulation/profiles.ts). Startdatum 2026-01-01 UTC, normalt 25 sekunder per svar. Dessa är simulerade tider, inte faktisk studiedata. Varje budget är ett frivilligt antal svar som simulatorn försöker hinna med; motorn får `questionLimit:null`, `newConceptLimit:null`. Ingen konstgjord dagkvot. En kontrollprofil avstår extraövning; den får frivilligt sluta när prioriterat material inte är valbart.
- Slumpval med deterministisk xorshift32-generator och dokumenterade icke-noll-seed. Perfekt och alltid-fel är adversariala gränsfall, inte realistiska människor. Blandad profil antar 90 %/45 % korrekthet för två lika stora koncepthalvor. Gissaren väljer likformigt bland fyra alternativ (25 % rätt i modellen). Frågememoreraren har 95 % sannolikhet på tidigare sedda frågor, 25 % på nya. Glömskeprofilen använder en **påhittad, ej kalibrerad** funktion med 0,25 som golv: 0,25 + 0,70 × exp(−gap i dygn / (6 + 2 × min(tidigare konceptförsök, 10))); initialt 55 %. Ingen modell av riktiga människors minneskurva eller appens kausala inlärningseffekt.
- Simulatorn använder den faktiska deterministiska väljaren, samma eventgivare, validering, schema och reducer. En intern streamingcursor gör körningen möjlig utan full replay för varje enskilt svar. Den publika API-vägen jämförs på första och sista svar samt varje tusende: 70 kontroller per omgång, dessutom full replay och exakt projektionsjämförelse per avslutat scenario. Varje svar kontrollerar marginalregeln, att tidiga rätt inte höjer schemat, att fel nollställer evidens, att `mastered` uppfyller aktuella kriterier och att första dagen inte skapar befäst status.
- Mätetal: täckning (introducerade koncept och sedda frågor), svar, korrekthet, urvalsorsak, temporär och avslutande klassificering, förfall vid tänkt besöksstart och verkligt avslut, äldsta förfall vid dessa mättillfällen. På en frånvarodag är start och avslut samma tänkta tidpunkt. `everMastered` avser även tillfällig status mellan två svar; `peakMastered` är max vid dagsavslut. `masteredConceptDays` är dagar med den algoritmiska etiketten, inte observerad retention. Tidiga återhämtningsfrågor som valts trots minst en valbar förfallen fråga särredovisas; tillfällig prioriterad alternativ variantexponering kan vara avsiktlig. `novel` är första svar på en ännu osedd fråga **efter** att konceptet introducerats; `delayedNovel` kräver dessutom minst 24 h från föregående konceptsvar vid frågeerbjudandet och annan studiedag. Ingen extern blind kontrollgrupp eller håll-out-bank har använts.
- Resultat lagras som sammanfattningar och dagsrader, inte individuella svar. [Baslinje](simulation/baseline-2c.json), [slutlig omgång](simulation/final-2d.json), [reproduktionsinstruktion](simulation/README.md).

## 2. Resultat efter korrigeringen

"Befäst" nedan är modellens befäst-i-frågebanken-etikett, aldrig en faktisk kompetensbedömning.

| Profil | Dagar | Svar | Rätt | Introducerade koncept | Befäst vid slut | Största startkö / kö vid slut |
|---|---:|---:|---:|---:|---:|---:|
| Perfekt varje dag, 160/dag | 120 | 19 200 | 100 % | 20/20 | 0/20 | 1 / 1 |
| Perfekt, 160 varannan dag | 120 | 9 600 | 100 % | 20/20 | 20/20 | 62 / 0 |
| Perfekt, avstår extraövning | 120 | 372 | 100 % | 20/20 | 20/20 | 40 / 0 |
| Blandad, 24/dag | 120 | 2 880 | 50,3 % | 20/20 | 11/20 | 31 / 9 |
| Sporadisk, två besök/vecka | 120 | 630 | 84,8 % | 20/20 | 14/20 | 35 / 1 |
| Frågememorerare | 120 | 2 400 | 93,9 % | 20/20 | 14/20 | 44 / 2 |
| 30 dagars frånvaro och retur | 120 | 1 440 | 90,8 % | 20/20 | 16/20 | 62 / 0 |
| Gissare, seed 201 | 120 | 2 400 | 24,3 % | 9/20 | 0/20 | 27 / 10 |
| Gissare, seed 202 | 120 | 2 400 | 24,6 % | 11/20 | 0/20 | 32 / 13 |
| Gissare, seed 203 | 120 | 2 400 | 25,9 % | 10/20 | 0/20 | 29 / 11 |
| Gissare, seed 204 | 120 | 2 400 | 27,2 % | 12/20 | 0/20 | 35 / 19 |
| Alltid fel | 14 | 1 400 | 0 % | 10/20 | 0/20 | 30 / 10 |
| Större fixture, intensivstart | 90 | 2 160 | 57,9 % | 64/120 | 32/120 | 165 / 108 |

Av de fyra gissarprofilerna hade två minst ett koncept som **tillfälligt** klassats som befäst (0, 0, 1, 5 distinkta koncept per profil), trots att ingen hade verklig kunskap i den antagna svarsmodellen. Slutstatus var 0 i alla fyra. Det är inte en skattning av falskpositivfrekvens för mänskliga användare, och de fyra seed är inte ett statistiskt representativt urval.

## 3. Påvisad och korrigerad urvalsbrist

I ursprunglig 2C kan senaste fel på en tidig alternativfråga själv utlösa en ny prioriterad alternativfråga. Tre eller flera redan introducerade koncept kan därmed rotera i en kedja och tränga undan genuint nya och förfallna frågor. Detta är inte enbart ett kapacitetsproblem.

**Korrigeringen:** en tidigare osedd fråga eller fråga vars tidigare schema redan förfallit vid presentationen får vid fel utlösa en prioriterad återhämtningsvariant. Ett fel på en tidigare sedd men ännu inte förfallen fråga medför fortfarande feedback, tidigare schemaläggning och nedgradering av evidens, men kan inte direkt skapa en ny prioriterad återhämtningskedja. Senare genuina förfall kan utlösa ny återhämtning. Inget passtak och inga nya begränsningar av svar eller av antalet möjliga nya koncept. Schemaintervall och evidensregler lämnas oförändrade.

| Mått | 2C | 2D |
|---|---:|---:|
| Totalt antal prioriterade återhämtningsval trots valbart förfall | 4 936 | 2 668 |
| Alltid fel: koncept introducerade efter 1 400 svar | 3 av 20 | 10 av 20 |
| Alltid fel: sådana återhämtningsval | 1 225 | 341 |
| Alltid fel: äldsta förfall (dygn, vid mättillfällen) | 1,96 | 0,98 |
| Större fixture: introducerade koncept | 54 av 120 | 64 av 120 |
| Större fixture: avslutande förfall | 76 | 108 |
| Blandad: största förfallskö vid start | 42 | 31 |

Återhämtningsval trots valbart förfall minskar totalt 45,9 %; det är **inte** ett effektmått på minne. Alltid-fel-profilens kvarvarande 10 ej introducerade koncept under 14 dagar beror i hög grad på den verkliga kön: 30 frågor som alla förfaller efter 10 min överstiger 24 svar/10 min. Vi har inte lovat att en omöjlig arbetsbelastning kan tömmas utan mer tid eller fler rätta svar. Ett särskilt regressionstest med 100 felaktiga svar inom de första tio minuterna (5 s/svar) introducerar alla 20 koncept utan att förväxla verklig förfallsmättnad med den tidigare självgenererade slingan. 2D låter fortfarande en korrekt kvalificerad alternativfråga tillfälligt vinna över ett förfall; det är avsiktligt för variation, inte längre rekursiv tidig loop.

Det större fixturets förfallskö ökar efter korrigeringen eftersom fler koncept och frågor blivit aktiva. Sporadisk profil når hela banken dag 109 i stället för 60 med tidigare urval. Korrigeringen är inte universellt bättre på alla mått. Vi bedömer att det förhindrade urvalsfelet väger tyngre; 2E behöver besluta hur belastning och frivillig ämnesfördjupning presenteras. Att klicka igenom mer nytt innehåll kan öka framtida repetition. Ingen dold kvot infördes.

## 4. Två distinkta evidensproblem – inte lösbara med bara fler svar

### A. Tät intensivträning

Perfekt daglig profil svarade 19 200 gånger rätt, varav 11 781 extraövningar. Alla 62 frågor sågs redan dag 1. Vid 7 357 dagbaserade förfall skedde senaste exponering mindre än 24 h tidigare; därför förblev alla frågor på nivå 1. Konceptens senaste exponering kom också för nära nästa dags första svar. Inget blev klassat som befäst.

Jämför 100 % korrekta svar varannan dag: 9 600 svar och 20/20 befästa koncept, med schemanivå 6–7 efter perioden. Frivilligt avstående från extraövning gav 372 svar, 42 genuint nya fördröjda variantobservationer och 20/20 befästa. Skillnaden är ett förväntat resultat av vår strikta evidensregel, inte att intensivstudier leder till sämre verkligt lärande.

**Beslut:** bibehåll obegränsat studiepass och 24 h-kravet tills ett uttryckligt nytt bedömningsbeslut fattats. Föreslå tydlig "fri träning" / "oberoende kontroll" och klocktid för tidigast möjlig fördröjd konceptexponering, inte påtvingade vilodagar. Visa träning skilt från status; ett rätt tidigt svar är ett giltigt övningsresultat även när oberoende evidens saknas.

### B. Frågeminne kontra transfer

Frågememorerarprofilen har ingen antagen överföring till en ny fråga; den känner igen tidigare sedda frågor. Den fick:

- 2 235/2 338 (95,6 %) på redan sedda fråge-ID:n.
- 12/42 (28,6 %) på första osedda variant efter att en annan fråga om konceptet besvarats; 5/23 (21,7 %) på den strikt fördröjda delgruppen.
- Ändå 14/20 befästa koncept vid slut enligt nuvarande modell, och alla 20 någon gång över perioden.

Ett starkt motexempel mot att likställa klassificering med verkligt kunnande. Eftersom återanvända frågor kan ge fördröjd evidens visar den befästhet i denna begränsade frågebank, inte säker transfer. 2E ska besluta om exempelvis separat fördröjd kontrollvariant som hållits utanför träningen, alternativt en separat bank med flera osedda varianter. Svårighet, facit och överförbarhet måste sakkunniggranskas; simuleringen ensam kan inte fastställa nya trösklar. Ingen tidigare sparad observation förklaras ogiltig genom denna rapport.

## 5. Frånvaro, belastning och svarstid

Frånvaroprofil: 30 dagars paus (dag 22–51), 62 förfall vid återkomst dag 52, 27 kvar efter första besöket, 0 vid avslut dag 58. Alla tidigare händelser och scheman bevarades; inga frågor tas bort för att användaren varit borta. Syntetisk träffvariation ger statusförändringar vid nya observationer, inte av enbart tid.

Med den större banken och en intensivstart (140 svar/dag i tre dagar, sedan 20/dag) uppstår 165 förfall vid ett besöks start, med 108 kvar efter 90 dagar. Återhämtning tar plats och nya koncept väntar. Framtida UI måste visa faktisk förfallskö och skillnaden mellan nytt och extraövning. Överväg frivillig belastningsstyrning/ämnesfokus, inte ett förvalt dagstak.

### Lokal mikrobenchmark av 1 000, 10 000, 20 000 syntetiska events

Node.js 24.24.0, tre körningar per storlek, median ms, fixture med två koncept/fyra frågor och syntetisk historik för en av dem. Inga Android- eller databasmätningar.

| Event | Full replay | Publik plan + svar | Initierad intern cursor: plan + append |
|---:|---:|---:|---:|
| 1 000 | 25,68 ms | 83,54 ms | 0,38 ms |
| 10 000 | 219,85 ms | 730,79 ms | 1,01 ms |
| 20 000 | 606,78 ms | 1 522,96 ms | 2,27 ms |

Kör `npm run study:api-benchmark`. Sista kolumnen exkluderar uppstart/full replay, databastransaktion, parallellitet, idempotens och ordinarie full revalidering av plan och historik. Den visar en möjlig betydligt snabbare väg när sanningskällan är en verifierad in-memory cursor, inte en bevisad Androidoptimering. Jämförelse av presentation, event och projektion med publikt API ingår i mikrobenchmark. Den ordinarie vägen är fortsatt O(logglängd) per replay och gör tre replays per nytt svar inklusive planering. Lång samlad logg måste hanteras före en bekväm mobilapp, med korrekt append, idempotens, integritetskontroll, innehållsrevisioner och återuppbyggnad som sanningskälla. Inkrementell cursor är en intern prototyp, inte en ersättning för transaktionslagring.

## 6. Verifiering

| Kontroll | Status |
|---|---|
| `npm test` | 106/106 godkända, inklusive 101 tidigare tester |
| `npm run study:simulate` | 13 profiler × två urvalsomgångar, 99 364 syntetiska svar; 140 publika API-crosschecks och 26 fullständiga slutreplays |
| Riktad återkörning `--profile always-wrong` | Exakt samma resultat som respektive sparad omgång |
| Streamingcursor | Snapshot/event-isolering, avvisning av korrupt append utan förändrat tillstånd, jämförelse med fulla replay |
| `npm run study:api-benchmark` | Körde 3 storlekar med tre omgångar och likvärdiga presentationer/händelser/projektioner |
| Pilot/fixturevalidator och oberoende JSON Schema-check | Godkända; 0 fel/varningar per paket |
| Designprototyp mock-DOM | Godkänd |
| Schemaläggning och ReviewEvent `patate-baseline-1` | Oförändrade; urvals-ID separat. Inga påtvingade kvoter ändrade. |

Ingen fullständig TypeScript-kompilering (tsc saknas), oberoende pedagogisk eller gastronomisk sakgranskning, fysisk Android, visuell browserkontroll, transaktionslagring eller faktisk användarstudie. Ingen release-APK.

## 7. Nästa beslutspunkt – 2E

1. **Bedömningsvaliditet och visning:** välj hur fri träning, möjlighet till oberoende kontroll och "befäst i bank" visas. Ingen falsk kunskapspoäng. Utvärdera separat kontrollbanks/nya variantfrågors lämplighet; användaren ska fortsatt kunna öva obegränsat.
2. **Studiebelastning:** tydlig förfallskö och frivilliga val vid överlast; inget krav att göra ett visst antal och ingen automatisk daglig spärr.
3. **Motorintegrering och integritet:** bygg verifierbar snabb produktionsväg och ett konkret transaktionskontrakt, med råhistoriken bevarad. Full replay som referens och revalidering vid innehållsbyte. Planera verklig Androidmätning.
4. **Samlad kontroll:** validera pilot, datakontrakt, motor och prototypflöde; avgränsa återstående sakkunniggranskning och bygg-/typkontroll innan vi startar installerbar Android 0.1.

**Etapp 2D godkänd som teknisk simulering; 2E krävs före Androidskal.**
