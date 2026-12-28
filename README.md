# L'Institut des Hautes Études de la Patate

En gastronomisk läroplattform för praktisk kökskunskap, matkultur och allmänbildning.

## Syfte

Institutet kombinerar fyralternativsfrågor, förklarande återkoppling, illustrerade koncept och individanpassad repetition. Målet är att kunna använda kunskapen – inte bara memorera svar.

## Utvecklingsstatus

Etapp 2B: innehållskontrakt, validator och fristående studie-/repetitionsmotor implementerade och testade. Ingen installerbar version finns ännu. Nästa moment är 2C: sakgranskad pilotbank. Visuell acceptans av förstudien kvarstår.

## Dokumentation

- [Projektfärdplan](docs/ROADMAP.md)
- [Produkt- och kravspecifikation](docs/REQUIREMENTS.md)
- [Pedagogik och repetitionsmodell](docs/LEARNING.md)
- [Datamodell och innehåll](docs/DATA.md)
- [Innehållskontrakt v1](docs/CONTENT-CONTRACT-v1.md)
- [Verifiering av etapp 2A](docs/VALIDATION-STAGE-2A.md)
- [Repetitionsmotorn v1](docs/STUDY-ENGINE-v1.md)
- [Verifiering av etapp 2B](docs/VALIDATION-STAGE-2B.md)
- [Designsystem](docs/DESIGN.md)
- [Tekniska beslut](docs/DECISIONS.md)
- [Verifiering av etapp 1](docs/VALIDATION-STAGE-1.md)
- [Visuell studieprototyp](design/study-prototype.html) (öppnas lokalt i webbläsare)

## Utveckling

Node.js 24+ krävs för den fristående innehållsvalidatorn och domäntesterna (inga externa npm-beroenden ännu).

```bash
npm test
npm run validate:fixture
npm run study:demo
npm run study:benchmark
node core/content/validate-cli.ts --mode release path/to/pack.json
```

Fixturepaketet är syntetiskt och får aldrig ingå i produktionsinnehåll. Motorn är en ren deterministisk baslinje; verklig pilotbank, effektiv projektion för lång historik, persistent lagring och Androidskal tillkommer i följande etapper.

## Integritet och rättigheter

Repositoryt är offentligt. Publicera aldrig studiedata, personuppgifter, åtkomstnycklar, privata nycklar eller bilder/material utan lämpliga rättigheter. Licensval är inte ännu fastställt; tillgänglig källkod innebär inte i sig att en öppen källkodslicens beviljats.
