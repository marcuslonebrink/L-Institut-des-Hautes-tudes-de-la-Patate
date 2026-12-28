# Syntetisk långtidssimulering

De två JSON-filerna innehåller **enbart aggregerade syntetiska mått**, aldrig verkliga användare, personuppgifter eller råa svarshistoriker.

- [baseline-2c.json](baseline-2c.json): de ursprungliga urvalsreglerna, körda i baslinjecommit `ce6b3ce76afbc0b5df9f019aaab4155ec7f209e8` efter beteendebevarande refaktorering av projektionen.
- [final-2d.json](final-2d.json): samma profiler och seed, efter korrigering av rekursiv tidig återhämtningsprioritet.
- [Analys, metod och verifiering](../VALIDATION-STAGE-2D.md).

Kör om den nuvarande versionen med Node.js 24+ från repositoryroten:

```bash
npm run study:simulate -- --out result.json
npm run study:simulate -- --profile always-wrong --out wrong.json
npm run study:api-benchmark
```

För reproduktion av baslinjens urval, kör motsvarande kommando i baslinjecommitten. Tidsmätningar är separata från de deterministiska resultaten. `dailyColumns` beskriver de numrerade fälten i varje dagsrad; dag utan besök mäts vid profilens tänkta starttid. Korrekthetsandelar är avrundade till tre decimaler, `null` betyder att nämnaren är noll. Syntetiska sannolikheter och glömska är valda scenarioantaganden, inte skattade egenskaper hos människor.
