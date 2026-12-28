# Etapp 2E – Samlad kvalitetspunkt

2026-12-28 · Resultat: tekniskt genomförd på prototypnivå. Nästa moment 3A (Android-/bygggrund). Ingen installerbar version eller vetenskaplig effektvalidering ännu.

## Beslut och leverans

2D visade att perfekt intensiv träning (19 200 korrekta svar) kunde ge 0/20 befästa koncept, och en syntetisk frågememorerare kunde nå 14/20 befästa med endast 28,6 % rätt på första osedda uppföljningsvarianterna. Därför ändras inte evidenströskeln på bekostnad av mätvaliditet. I stället införs:

- `practice` (standard): oförändrad obegränsad fri träning. En kort konceptexponeringsspärr kan finnas i en liten bank; ingen pass- eller dagkvot.
- `knowledge-check` (frivilligt): tidigare obesvarad fråga om redan studerat aktuellt koncept, minst 24 h efter senaste registrerade svaret och ny studiedag. Ingen extraövning som reserv om kontroll saknas. Ett svar per koncept tills ett nytt faktiskt tidsavstånd gått.
- UI-vänlig status: träningssvar och förfall, bankklassificering (Befäst i frågebanken), faktisk nämnare för första fördröjda svar och kontrolltillgänglighet. Den faktiska nämnaren inkluderar också kvalificerande fria träningssvar, inte bara formella kontrollpass. Att svara nästa dag på en fråga som erbjöds för tidigt skapar inte fördröjd förstahandsevidens.
- Privat validerad katalog och runtime med samma reducer/planrevalidering som referens-API, ärlig sparstatus och idempotent retry. SQLite-referens på disk med atomär compare-and-swap på versionsbundet logghuvud.
- HTML-designprototyp med fortsatt fria demofrågor och ett uttryckligen separat kontrollexempel. Inget låtsat kunskapsbetyg eller beständig webblagring.

Råevents, pilotinnehåll och repetitionsmodell är oförändrade. Ny urvalsversion `patate-selection-2e`.

## Verifiering

| Kontroll | Resultat |
|---|---|
| `npm test` | 122/122 godkända (106 tidigare, 16 nya) |
| `npm run validate:pilot` | 20 koncept, 62 frågor, 16 källor, 2 originalillustrationer; releasevalidator: 0 fel, 0 varningar |
| `npm run validate:fixture` | 0 fel, 0 varningar i fixture-läge |
| `npm run test:schema` | Godkänd |
| `npm run study:demo` | Godkänd, körbar domändemo |
| `node design/prototype-smoke.cjs` | Godkänd: fria frågor efter demobankens slut, frivilligt avslut, separat kontrollexempel, inga påtvingade mål. Mock DOM, ej visuell webbläsarkontroll. |
| `npm run study:simulate -- --out /tmp/patate-2e-sim.json` | 13 profiler, 49 682 syntetiska svar. Samtliga aggregerade och dagliga resultat i `results` exakt identiska med [2D:s slutrapport](simulation/final-2d.json). Endast urvalsversion ändrad. |

Nya testfall omfattar tom/uttömd kontrollbank, tidsgräns, för tidigt presenterad fråga besvarad senare, felaktiga första svar, 120 fria fixture-svar, egentlig release-pilot med 160 svar (20 frivilliga kontroller) och två lägen mot faktisk SQLite, ren referensparitet över 48 svar, verifiering efter återskapad runtime/öppning av databas, dubbeltryck och andra alternativ, inaktuell presentation, samtidiga instanser, explicit CAS-konflikt, avbrott före och efter commit, felaktig kvittens, fel innehållsversion, skadat schema, försvunnen tidigare historik, och isolering från ändringar i returnerade data. Dessa är syntetiska svar, inte studieresultat från människor.

## Diskbaserad prestanda

`npm run study:runtime-benchmark`, temporära verkliga SQLite-databaser i denna utvecklingsmiljö (Node 24.24.0, SQLite 3.54.1). Testhistoriken seedas i en separat transaktion före mätning. Mätning: faktisk start/validering/full replay en gång per historiklängd, sedan fem plan+validerade svar med separata durable commits; median. Efter mätning stäms sparad historik och projektion av mot referensen.

| Tidigare syntetiska events | Start/replay ms | Plan + svar + commit, median ms |
|---:|---:|---:|
| 1 000 | 96,08 | 1,45 |
| 10 000 | 866,08 | 4,98 |
| 20 000 | 1 252,48 | 8,66 |

2D:s rena referens-API tog omkring 1,5 s för plan+svar vid 20 000 events. Den jämförelsen är orienterande, inte en kontrollerad prestandajämförelse mellan två samtidiga körningar. Full init/replay och ombyggnad efter konkurrent är fortfarande linjära. Även den nya varma vägen skannar delar av historiken; inga konstanta tids- eller Androidgarantier. Fixturebudgeten mäter inte skärmrendering, verklig mobil I/O, strömavbrott eller prestanda med större innehållsbank.

## Kvarstående risker och grind

- Innehållsstatus: projektets egna AI-redaktionella genomgång och tekniska releasevalidering är inte oberoende sakkunniggranskning. Ingen extern granskare eller ny källverifiering inför 2E; före distribution krävs särskild kontroll av säkerhetskritiska frågor, licens och korrekthet. Ingen ny pilottext eller ny kontrollbank tillförd.
- Kontrollvaliditet: en aldrig **besvarad** variant kan ha visats och övergetts. Fri träning kan konsumera alla varianter. Inget separat blint prov, ingen observerad praktisk färdighet och ingen empiriskt skattad retention. Fortsatt innehållsutveckling behöver nya självständiga kontrollvarianter.
- Kontrollerna använder samma schema och bedömning, vilket inte innebär att kort testträff verifierar förståelse. Appen måste visa bankstatus och faktiskt antal observationer var för sig.
- SQLite i Node bevisar kontraktsvägen men inte Androidpluginets beteende. Kontrollerade felsimuleringar är inte verkligt strömavbrottstest. Scope-låsning förhindrar tyst reset; inga färdiga destruktiva eller automatiska innehållsmigreringar.
- Denna miljö saknar verifierad TypeScript-kompilator, Android SDK/Gradle och fysisk emulator/enhetshårdvara. Node kör TS via type stripping; godkända tester är inte strikt typkontroll. 3A ska verifiera låst toolchain och faktisk kompilering före APK. Designen är inte visuellt eller med TalkBack godkänd.

**Beslut:** genomför 3A, inte en release. Först verifiera byggkedja och typkontroll. Därefter Androidadapter och komplett vertikalt studieflöde; innan distribution krävs sakgranskning och installation/omstart/offlinetest på Android.
