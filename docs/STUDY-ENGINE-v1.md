# Repetitions- och studiemotor v1

Etapp 2B–2E · 2026-12-28 · Schemat och evidensmodellen `patate-baseline-1`, urvalsregler `patate-selection-2e`

Detta är en transparent, deterministisk baslinje för fyralternativsfrågor. Intervall och kunskapskriterier är ingen kalibrerad modell av mänskligt minne och inga utlovade retentionstal. Den forskningsmässiga motiveringen finns i [LEARNING.md](LEARNING.md). Den verkliga pedagogiska effekten måste undersökas senare.

## Arkitektur och kontrakt

| Modul | Ansvar |
|---|---|
| [catalog.ts](../core/study/catalog.ts) | Aktivering av validerat innehåll. Releaseläget kräver innehållsvalidatorns releasekontroll; fixtureläge är uttryckligen separat och syntetiskt. |
| [schedule.ts](../core/study/schedule.ts) | Ren funktion för förra frågeschemat + observerat svar + explicit tid → nästa schema. |
| [ledger.ts](../core/study/ledger.ts) | Återuppbyggnad från append-only ReviewEvent, versionskontroll, koncept- och frågeprojektion, deskriptiv sammanfattning. |
| [session.ts](../core/study/session.ts) | Deterministiskt frågeurval, svarsalternativordning, presentations-ID, svar, facit och förklarande återkoppling. |
| [types.ts](../core/study/types.ts) | Plattformsoberoende typer för schema, review event, projektion, presentation, svar och fel. |

Motorn läser inte enhetens klocka, slumpgenerator eller databas. Tid, lokal studiedag, sessions-ID, event-ID och studietakt kommer från anropande lager. Den kan köras direkt i Node 24, har inga externa npm-runtimeberoenden, och använder innehållskontraktet från 2A.

## 1. Frågans schematillstånd

Ett rätt och ett fel är **observationer**, inte uppskattningar av faktisk säkerhet.

| Händelse | Nytt beteende |
|---|---|
| Första rätt | Nivå 1, lärandefas, nästa förfall om ett dygn. |
| Första fel / ytterligare fel | Nivå 0, utförlig återkoppling, återinlärning om 10 minuter. |
| Rätt före förfall | Befintlig nivå och förfallstid bevaras; förlänger inte intervallet. |
| Rätt vid eller efter nivå 0-förfall | Nivå 1, nytt förfall om ett dygn; hoppar inte tillbaka till tidigare långt intervall. |
| Rätt dagbaserat förfall, men en tidigare exponering skedde för mindre än 24 h sedan | Nivå bevaras; ny oberoende kontroll om ett dygn. |
| Rätt dagbaserat förfall efter minst 24 h sedan senaste exponering | Öka exakt en nivå; planera från faktisk svarstid. |
| Fel i etablerad review-fas | Återinlärning, 10 minuter; lapseräknaren ökar en gång vid övergång till relearning. |

**Intervallsteg (dagar):** 1 → 3 → 7 → 14 → 30 → 60 → 90 → 120 → 180 (tak). Fel minskar intervallet oberoende av tidigare svårighetsgrad. Många fel i följd kan inte ge längre intervall. Försenad repetition ökar aldrig flera nivåer som bonus för att tiden gått. En tidig exponering kan alltså inte artificiellt höja nivån.

Valen 10 minuter, 24 timmar och intervalldagarna är avsiktligt försiktiga första parametrar, inte optimala intervall bevisade för gastronomi. En eventuell förändring av schemareglerna måste versioneras, och äldre review events fortsatt kunna tolkas.

## 2. Konceptets evidens och status

Frågeschema och konceptklassificering hålls åtskilda. En fråga kan vara förfallen även om konceptet är befäst. Översikten visar därför faktisk mängd förfallna frågor och antal koncept per status, inte en konstruerad sannolikhet.

| Status | Kriterium |
|---|---|
| Nytt | Inga tidigare svar på konceptet (inte ens en gammal version). |
| Under inlärning | Någon observation men ännu otillräcklig oberoende evidens. |
| Behöver övas | Senaste kunskapsbedömning har nedgraderats av fel, eller äldre evidens är inaktuell efter ändring/pensionering. |
| Befäst i frågebanken | Minst två olika aktuella fråge-ID:n med kvalificerande korrekta observationer på minst två studiedagar. Den senaste kvalificerande observationen måste vara fördröjd och oberoende enligt nedan. |

- Den första rätta observationen får vara ett startbevis. En senare rätt observation kvalificerar sig bara om minst 24 riktiga timmar (UTC-elapsed) gått sedan föregående exponering för **konceptet** och studiedagen skiljer sig. Detta skyddar mot direkt facitminne, upprepade klick och midnatt/zonbyten. En kort återinlärningsrepetition är träning, inte ett nytt oberoende bevis.
- Behåll senaste kvalificerade observation per distinkt fråge-ID. Frågor i exempelvis teori och tillämpning prioriteras som olika varianter där det finns sådana. Motorn kan inte själv avgöra om två språkligt olika frågor verkligen prövar olika hypoteser – detta kräver redaktionell granskning.
- Vid **varje nytt fel** inom aktuell konceptrevision nollställs dess kvalificerande evidens, men alla råa review events förblir kvar. En omedelbar rättning återställer inte befäst. Nya kvalificerade observationer krävs.
- Att ett koncept är befäst enligt baslinjen innebär inte säker kunskap. Det kan bero på bland annat gissningar, lättare distraktorer eller begränsad överföring till verklig matlagning.
- Lång frånvaro tar inte bort gamla observationer och ingen ny kunskapsklassificering gissas av enbart tid. Förfallna frågor visas; en ny observation kan nedgradera statusen.
- Vid ändrad fråge- eller konceptrevision räknas den gamla revisionens evidens inte in i aktuell status. Detta är konservativt även vid små metadataändringar. Gamla observationer omtolkas aldrig med en ny svarsmall.

## 3. Dynamiskt studiepass

Standard sedan 2C: `{questionLimit:null,newConceptLimit:null,continuePractice:true}`. Användaren avslutar själv; ingen obligatorisk dagskvot, passkvot eller begränsning av nya koncept. `stats.remaining=null` betyder obegränsat, inte noll. Frivilliga numeriska tak och möjlighet att avstå extraövning finns i API:t; äldre uttryckligt begränsade inställningar utan continuePractice normaliseras till false. Räkna antal unika först introducerade koncept, inte antal nya fråge-ID:n. En ny fråga om känt koncept är variantuppföljning.

Urval (med stabilt ASCII-ID-baserat tie-break):

1. Förfallna frågor och frågor vars revision ändrats. Prioritera äldsta förfall, därefter behov av övning.
2. Fördröjd, tidigare osedd variant eller återhämtningsvariant av ett redan aktuellt koncept kan få en konceptprioritet jämförbar med dess förfallna fråga, om repetitionskön inte fyller återstående platser. Därigenom kan modellen pröva ny kunskapsfråga i stället för att bara repetera ordagrant bekant fråga. Den ursprungliga frågan förblir förfallen.
3. Fördröjd variant av känt koncept efter 24 h/ny studiedag, eller alternativ variant vid ett kvalificerande fel efter kort spärr. Ett fel får öppna prioriterad alternativ återhämtning om det skett på en tidigare osedd fråga eller en fråga som var förfallen vid presentationen. Ett fel på en tidigare sedd, ännu inte förfallen fråga ger alltid återkoppling och återinlärningsschema men öppnar inte en ny sådan prioritet. Detta förhindrar rekursiva tidiga återhämtningsslingor (2D).
4. Nytt koncept, i mån av plats. Förkunskaper ger mjuk prioritet; inte en permanent gate som skulle låsa kursen om ett koncept bara har en fråga.
5. Extra variant (`extra-variant`): ännu osedd fråga på tidigare introducerat koncept, med kort avståndsregel.
6. Extraövning (`extra-practice`): tidigare sedd, inte förfallen fråga; minst nyligen sedd först (eventsekvens, även vid identiska tidsstämplar). Båda extraövningsfallen gäller bara när continuePractice är aktiverat och ingen tidigare prioritet är valbar.

Om ett frivilligt numeriskt passtak valts och antalet förfallna frågor når återstående passlängd, pausas både nya koncept och expansion till ej förfallna varianter. Inget due-schema försvinner vid frånvaro. Om ett koncept nyss exponerats, krävs 10 minuter **eller** två mellanliggande svar om andra koncept innan det kan återkomma i frågeurvalet; det gäller även om ett pass startas om. Detta gör kort återinlärning möjlig utan omedelbara dubbletter. I förvalt obegränsat läge kan en osedd variant erbjudas som extraövning när högre prioriteter saknas, men ingen upprepad träff inom samma dag räknas som oberoende evidens. Ett tidigt rätt svar förlänger inte repetitionsintervallet. Vid en liten bank kan alla koncept samtidigt vara kortspärrade; ge då nästa kontrolltid, inte meddelandet att dagkvoten är uppnådd.

När ingen fråga kan väljas ger motorn ett stopp med anledning (session-limit, cooldown, new-concept-limit, backlog, nothing-due) och ett möjligt nästa kontrolltillfälle (nextCheckAtMs, inte utfästelse om att en fråga säkert är valbar exakt då). Nya svar eller ändrad lokal studiedag kan ändra tillgängligheten.

Frågans fyra val kan blandas deterministiskt med presentations-ID som seed. Om shuffleAllowed=false bevaras deklarerad ordning. Presentation innehåller prompt och alternativ, inte facit eller rationale. Rätt svar jämförs mot stabilt alternativ-ID. Både korrekta och felaktiga svar får förklarande återkoppling.

## 4. Historik, tidsordning och idempotens

Varje accepterat svar registrerar ReviewEvent:

- unikt eventId, stigande sequence, presentationId, sessionId och sessionOrdinal;
- packId, contentVersion, schedulerVersion;
- questionId/revision, conceptId/revision, variantKind, alternativordning och valt alternativ-ID;
- korrekthet, UTC-epoch-ms för presentation och svar, lokal logicalStudyDay;
- föregående och nästa frågeschema.

En ren projektion verifierar sekvenser, identiteter, tidigare/nästa schema, option-ID inom oförändrad frågerevision och klockordning. Inget svar registreras vid blott presentation eller avbrutet pass. Dubbla ID:n eller ofullständig/skadad historik stoppar med kod i stället för att ignoreras. En klocka som går bakåt avvisas, så att historik inte skrivs om; det kommande gränssnittet behöver hantera detta begripligt.

Efter en godkänd innehållsövergång bevaras observationer för pensionerade ID:n, men dessa blir inte studiefrågor. Historik från tidigare fråge/konceptrevisioner saknar aktuell evidens; fråga med enbart gammal revision väntar på omprövning. Okända (ej aktiva/ej pensionerade) eller framtida ID:n/revisioner avvisas. Versioner får inte gå bakåt.

Submission revaliderar exakt erbjuden studieplan vid presentationstiden, inte svarstiden. En senare submission till samma presentation och samma val returnerar status already-recorded utan ny händelse, oavsett dubbeltryckets extra event-ID. Ett annat val eller ett annat redan använt event-ID ger konflikt. En presentation från gammal paketversion eller med inaktuell eventCount avvisas. En tidigare registrerad retry kan fortfarande returnera tidigare event, men inte ny feedback baserad på en ändrad fråga. Vid byte av urvalsregler (2B → 2C → 2D) ska ej registrerade presentationer återskapas, eftersom revalidering förutsätter aktuell urvalsregel. `STUDY_SELECTION_VERSION` identifierar urvalet separat. ReviewEvent-format, schemauppdatering, evidensmodell och modell-ID är oförändrade. Gamla registrerade observationer är fortsatt giltiga.

## 5. Integrations-API

```ts
import { makeStudyCatalog, planNextQuestion, submitAnswer, projectStudy } from "./core/study/index.ts";

// Använd mode "release" i appen. Syntetisk fixture används bara för test.
const catalog = await makeStudyCatalog(validatedInput, { mode: "release", readAsset });
const plan = planNextQuestion(catalog, events, {
  sessionId, nowMs, logicalStudyDay // förvalt obegränsat, frivilligt avslut
});
if (plan.kind === "question") {
  // Presentation visas. Först efter användarens explicita bekräftelse:
  const result = submitAnswer(catalog, events, {
    eventId, presentation: plan.presentation, selectedOptionId, answeredAtMs, logicalStudyDay: answerDay
  });
  // Vid status "recorded": atomär persistens av result.event, därefter UI.
  // Vid status "already-recorded": ingen ytterligare skrivning.
  // Visa återkoppling när persistensen har lyckats.
}
const rebuilt = projectStudy(catalog, events);
```

Variablerna i exemplet tillhandahålls av anropande UI/lagringsskikt. Validera innehållsövergång med `validatePackTransition` före aktivering av nytt paket, inklusive bevarade tombstones. Katalogen är en kopia av validerat innehåll; behandla katalog/ledgers och returnerade projektioner som immutable.

**Transaktionskrav inför appen:** lagringsadapter måste i verklig databas garantera unika eventId och presentationId samt jämförelse av expectedEventCount (eller monotont logghuvud) i samma transaktion som append. Pure-funktionen är inte självt en databaslåsning och kan inte hantera parallella processer. Projektionscache är härledd data, aldrig källa för att skrota historik.

## 6. Prestanda och begränsningar

Kärnan återspelar hela eventloggen vid planering/svar för enkel deterministisk verifiering. En lokal syntetisk kontroll (`npm run study:benchmark`, Node 24.24.0, ett koncept/en fråga, två omgångar à tre projektionskörningar) gav medianer ca 27–56 ms för 1 000 och 231–246 ms för 10 000 händelser. Det här är ingen mobilmätning; plan + svar kan innebära flera replay-körningar. Före mogen Androidrelease bör vi införa verifierbar inkrementell projektion/checkpoints med återuppbyggnad som sanningskälla samt mäta på faktisk målenhet.

2D har genomfört två reproducerbara omgångar mot pilot och större syntetisk fixture. En intern replaycursor återanvänder exakt samma reducer och validering i simulationsvägen; snapshot är en isolerad kopia och korrupt append avvisas innan cursortillståndet ändras. Den ordinarie publika API-vägen kör fortfarande full replay och exakt planrevalidering. Detta är inte en persistent checkpoint, transaktionsadapter eller färdig snabb produktions-API-väg. Se [2D-verifiering](VALIDATION-STAGE-2D.md) för mätningar.

Ingen faktisk användardata, backup eller Androidintegration ingår. SQLite-transaktioner ingår i 2E:s Node-referensadapter, inte i den rena 2B-funktionen. Intensivstudier under 24-timmarsavstånd kan fördröja/frånhålla oberoende kontroll även vid perfekta svar; fråga-memorering kan ge status befäst i banken utan överföring till ny variant. Syntetisk funktionstestning är inte ett bevis för minnesretention eller praktisk gastronomisk skicklighet. 2E skiljer bankstatus från fördröjda första svar och tillgängliga kontroller.


## Appnära väg (2E)

Använd [runtime- och lagringskontraktet](RUNTIME-STORAGE-v1.md) för faktisk studiehistorik. `KNOWLEDGE_CHECK_SETTINGS` väljer frivilliga tidigare obesvarade varianter med minst 24 timmars avstånd och annan lokal studiedag; när inga finns returneras `no-control-questions` och eventuell nästa kontrolltid. Standardläget och repetitionsschemat är oförändrade. `describeStudyProgress` skiljer bankstatus från första fördröjda svar (även fria svar som kvalificerar sig) och från tillgänglighet. Råevents och schema-ID är oförändrade; det nya projektionstillståndet härleds vid replay. Inga nya reserverade kontrollfrågor ingår.
