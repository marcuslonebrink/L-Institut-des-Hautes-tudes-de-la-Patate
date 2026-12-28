# Etapp 2B – verifiering · 2026-12-28

## Leverans

- Studie-/repetitionsmotor `patate-baseline-1`: katalog, intervalltrappa, konceptklassificering, deterministisk sessionplan, idempotent bekräftelse och append-only review events med reproducerbart schematillstånd.
- Explicit UTC-tid och lokal studiedag, spärr mot täta varianter, backlogprioritet, nykonceptbudget, stabilt alternativ-ID och återkoppling.
- Ändrad/reviderad/pensionerad kunskap omprövas utan att historiken tas bort eller tidigare rätt/fel omtolkas med ändrat facit.
- Syntetisk terminaldemo (`npm run study:demo`) visar rätt → annan fördröjd variant → befäst → senare fel → behöver övas trots direkt återhämtning.
- Testkod och dokumenterat API, inga externa npm-runtimeberoenden.

## Faktiskt genomförda tester

| Test | Resultat |
|---|---|
| npm test (Node 24.24.0) | 94 av 94; 48 tidigare innehållstester + 46 nya studietester. |
| Schemainvariant-svep | 256 syntetiska rätt/fel-sekvenser, 2 048 verifierade schematransitioner inom ett test. |
| Integrerat syntetiskt studieflöde | 25 dagar, fem dagars frånvaro, blandad korrekthet, nyhetsbudget, förfall och rekonstruerad stabil historik. |
| npm run study:demo | Fyra steg med förväntad status: learning, mastered, needs-practice, needs-practice. |
| npm run test:schema | Meta-schema, giltig fixture och åtta ogiltiga strukturella varianter godkända. |
| npm run validate:fixture | 0 fel, 0 varningar (syntetisk förstudiefixture). |
| Tidigare designprototyps mock-DOM-test | Godkänt; fortfarande inte riktig webbläsarkontroll. |

Säkerhetskontroller för historik omfattar exempelvis försenade svar, klockåtergång, ogiltig studiedag, tidiga korrekta svar, dubbelt event, stale presentation, parallella väntande presentationer, saknad sekvens, framtida revision, ändrat facit och pensionering av fråga.

En lokal, syntetisk prestandakontroll (`npm run study:benchmark`) återspelade en logg med 1 000 respektive 10 000 händelser i två omgångar à tre körningar: medianer 27–56 respektive 231–246 ms för en full projektion. Detta är inte en garanterad svarstid eller mobiltest; plan/svar kör flera projektioner. Inkrementell projektion eller cache med verifierbar återuppbyggnad behövs för lång studiehistorik innan en mogen Androidversion.

## Kända begränsningar

- Repetitionsnivåer och konceptgränser är en transparent heuristik, inte kalibrerad sannolikhetsmodell eller vetenskaplig effektutvärdering. Full simuleringsetapp 2D kommer senare.
- Inga mänskliga studiedata eller faktagranskade kunskapsfrågor användes; pilotbanken kommer i 2C.
- Lagringsadapter, atomära databastransaktioner, backup/återställning och mobilklockhantering återstår. Core skyddar mot sekventiella dubbeltryck; mellan processer krävs unikhets- och CAS-krav i en verklig DB-transaktion.
- Full TypeScript-typkontroll med tsc och produktionsbundle har ännu inte körts (Node 24 har exekverat de erasable TypeScript-filerna).
- Ingen APK eller Android/webbintegration.

## Beslutspunkt

2B är färdig på fristående motor- och testnivå. Gå vidare med 2C: seriös och redaktionellt granskningsbar pilotbank, arbetsmål omkring 20 koncept och 60–80 variantfrågor.
