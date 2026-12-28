# L'Institut des Hautes Études de la Patate

En gastronomisk läroplattform för praktisk kökskunskap, matkultur och allmänbildning.

## Syfte

Institutet kombinerar fyralternativsfrågor, förklarande återkoppling, illustrerade koncept och individanpassad repetition. Målet är att kunna använda kunskapen – inte bara memorera svar. Studera så länge du vill; ingen förvald dags- eller passkvot.

## Utvecklingsstatus

Etapp 2D: innehållskontrakt, validator, fristående studie-/repetitionsmotor och första pilotbanken (20 koncept, 62 frågor, 16 källor och två originalillustrationer) implementerade och tekniskt testade. Obegränsat studiepass är standard, med extraövning när andra frågor inte är valbara. Pilotens AI-redaktionella granskning behöver kompletteras med oberoende sakgranskning före installerbar release. Långtidssimulering med 13 profiler (två omgångar à 49 682 svar, totalt 99 364) har påvisat och avhjälpt en rekursiv återinlärningsslinga. Begränsningar i oberoende evidens, överföring och lång historik är dokumenterade. Ingen installerbar version finns ännu. Nästa moment är 2E: samlad kvalitets- och beslutspunkt. Visuell acceptans av förstudien kvarstår.

## Dokumentation

- [Projektfärdplan](docs/ROADMAP.md)
- [Produkt- och kravspecifikation](docs/REQUIREMENTS.md)
- [Pedagogik och repetitionsmodell](docs/LEARNING.md)
- [Datamodell och innehåll](docs/DATA.md)
- [Innehållskontrakt v1](docs/CONTENT-CONTRACT-v1.md)
- [Verifiering av etapp 2A](docs/VALIDATION-STAGE-2A.md)
- [Repetitionsmotorn v1](docs/STUDY-ENGINE-v1.md)
- [Verifiering av etapp 2B](docs/VALIDATION-STAGE-2B.md)
- [Pilotbank och redaktionell metod](docs/PILOT-CONTENT.md)
- [Verifiering av etapp 2C](docs/VALIDATION-STAGE-2C.md)
- [Verifiering av etapp 2D](docs/VALIDATION-STAGE-2D.md)
- [Reproducerbara syntetiska simuleringsresultat](docs/simulation/README.md)
- [Designsystem](docs/DESIGN.md)
- [Tekniska beslut](docs/DECISIONS.md)
- [Verifiering av etapp 1](docs/VALIDATION-STAGE-1.md)
- [Visuell studieprototyp](design/study-prototype.html) (öppnas lokalt i webbläsare)

## Utveckling

Node.js 24+ krävs för den fristående innehållsvalidatorn och domäntesterna (inga externa npm-beroenden ännu).

```bash
npm test
npm run validate:fixture
npm run validate:pilot
npm run test:schema
npm run study:demo
npm run study:benchmark
npm run study:simulate -- --out simulation-result.json
npm run study:api-benchmark
node core/content/validate-cli.ts --mode release path/to/pack.json
```

Fixturepaketet är syntetiskt och får aldrig ingå i produktionsinnehåll. Motorn är en ren deterministisk baslinje; det faktiska [pilotpaketet](content/packs/gastronomy-core/pack.json) är separat. Simuleringen använder samma reducer med en intern inkrementell replaycursor, men appens säkra plan-/svarsväg med beständig lagringsadapter och Androidskal tillkommer i följande etapper.

## Integritet och rättigheter

Repositoryt är offentligt. Publicera aldrig studiedata, personuppgifter, åtkomstnycklar, privata nycklar eller bilder/material utan lämpliga rättigheter. Licensval är inte ännu fastställt; tillgänglig källkod innebär inte i sig att en öppen källkodslicens beviljats.
