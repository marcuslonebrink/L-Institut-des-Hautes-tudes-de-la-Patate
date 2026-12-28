# Verifiering etapp 2C – Pilotbank och obegränsat studiepass

2026-12-28 · Första pilotpaketet 0.1.0, revisionsmotor `patate-baseline-1` (schemaregler och ReviewEvent-kontrakt oförändrade).

## Leverans

- 20 gastronomiska koncept, 62 svenska fyralternativsfrågor med förklarat facit, 16 källposter, två originalillustrationer. Alla koncept har minst tre olika frågetyper.
- Förvalt obegränsat pass och inga förvalda nykonceptstak. Extra varianter sedan tidigare sedda frågor som reserv när förfallet, uppföljning och nytt innehåll inte är valbara. Vid kortspärr i en liten bank visas tillfälligt uppehåll. De här reglerna ersätter 2B:s förvalda 10/3; frivilliga tak finns kvar.
- Demodesignens räknare och flöde uppdaterade till frivilligt avslut; dess tre exempel upprepas och utgör fortfarande inte produktions-UI.
- [Redaktionell metod och granskningsstatus](PILOT-CONTENT.md), [motorregler](STUDY-ENGINE-v1.md).

## Utförd verifiering

| Kontroll | Resultat |
|---|---|
| `npm test` | 101/101, inklusive samtliga 94 tidigare tester |
| `npm run validate:pilot` | Releaseläge, 0 fel och 0 varningar, referenser och bildfiler (MIME-signatur/SHA-256) kontrollerade |
| `npm run validate:fixture` | 0 fel, 0 varningar; separat syntetiskt fixturepaket |
| `npm run test:schema` | Oberoende JSON Schema-check av schema, pilot, fixture och åtta ogiltiga strukturella varianter |
| `npm run study:demo` | Exekverade den tidigare syntetiska demonstrationens begränsade inställningar |
| `node design/prototype-smoke.cjs` | Mock-DOM: start, val/facit, dubbelsvarsskydd, fortsättning förbi demobankens slut, frivilligt avslut, noll besvarade och återstart |
| Illustrationer | Båda PNG-filerna avkodade och visuellt kontrollerade; inga facitetiketter i själva bilden |

### Intensivstudier mot faktiska pilotbanken

Det deterministiska integrationstestet använder endast syntetiska svar, exakt 120 rätta svar i följd samma dag. Det introducerar alla 20 koncept (utan tak), exponerar alla 62 frågor och fortsätter med 58 extra repetitioner, utan att något av koncepten klassas som befäst. Efter första svaret på varje koncept förblir oberoende evidens på en observation; för tidigt upprepat rätt svar höjer inte nivå eller flyttar förfall. Kort avståndsregel verifieras för varje svar. Ny session återupptar loggen och senare förfall prioriteras. Ytterligare tester: samma tidsstämpel, liten banks cooldown, frivilligt avstängd extraövning och fel i extraövning med återinlärning. Bildsaknad eller skadade bildbytes gör att katalogen inte kan aktiveras.

## Begränsningar och nästa steg

AI-redaktionell granskning är utförd; maskinvalidering bevisar inte sakriktighet. Inga säkerhetskritiska råd i pilotbanken, ingen oberoende sakkunniggranskning och ingen empirisk svårighetskalibrering. Data om en syntetisk svarsperson mäter motorbeteende, inte faktisk retention. Den ändliga banken kan bli bekant och obegränsade nya frågor kan skapa stor förfallokö. Upprepad exponering nära förfall kan fördröja oberoende bedömning; 2D ska belysa den avvägningen. Fullständig TypeScript-typkontroll, faktisk webbläsarrendering, beständig lagringsadapter, byggkedja och fysisk Androidtestning återstår. Ingen APK producerad.

**Nästa avgränsade moment: 2D** — simulera verklighetsnära studiemönster över flera veckor/månader, särskilt intensiva och oregelbundna pass, fel, gissningar, varierad kunskap, förfallskö och överföring till andra frågor. Rapportera antaganden, begränsningar och konkreta förbättringsförslag innan Androidskalet byggs.
