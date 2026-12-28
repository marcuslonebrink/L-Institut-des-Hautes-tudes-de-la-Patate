# L'Institut des Hautes Études de la Patate

En gastronomisk läroplattform för praktisk kökskunskap, matkultur och allmänbildning.

## Syfte

Institutet kombinerar fyralternativsfrågor, förklarande återkoppling, illustrerade koncept och individanpassad repetition. Målet är att kunna använda kunskapen – inte bara memorera svar. Studera så länge du vill; ingen förvald dags- eller passkvot.

## Utvecklingsstatus

Etapp 3A: den verkliga Androidbygggrunden är etablerad. TypeScript/React/Vite/Capacitor-versioner låsta; strikt typkontroll, produktionsbundle, 122 domäntester och två riktiga webbläsartester godkända. En lokal debug-APK och Androidtest-APK har kompilerats och paket-/signaturkontrollerats, men inte installerats eller körts på Android. Utvecklingsskalet öppnar och verifierar den bundlade pilotbanken (20 koncept, 62 frågor, 16 källor, två originalillustrationer). Obegränsad fri träning och frivillig kunskapskontroll finns i 2E-kärnan; studiecykel och beständig Androidadapter kopplas in i nästa moment 3B. Ingen användar-APK har publicerats. Oberoende sakgranskning och enhetsgodkännande kvarstår.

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
- [Verifiering av etapp 2E](docs/VALIDATION-STAGE-2E.md)
- [Runtime och transaktionskontrakt](docs/RUNTIME-STORAGE-v1.md)
- [Androidbygggrund och reproduktion](docs/BUILD-ANDROID.md)
- [Verifiering av etapp 3A](docs/VALIDATION-STAGE-3A.md)
- [Reproducerbara syntetiska simuleringsresultat](docs/simulation/README.md)
- [Designsystem](docs/DESIGN.md)
- [Tekniska beslut](docs/DECISIONS.md)
- [Verifiering av etapp 1](docs/VALIDATION-STAGE-1.md)
- [Visuell studieprototyp](design/study-prototype.html) (öppnas lokalt i webbläsare)

## Utveckling

Node.js 24 och npm 11 krävs för den versionslåsta verktygskedjan. Se [Androidbyggguiden](docs/BUILD-ANDROID.md) för JDK, SDK, browser- och Androidkommandon.

```bash
npm ci
npm test
npm run typecheck
npm run build
npm run validate:fixture
npm run validate:pilot
npm run test:schema
npm run study:demo
npm run study:benchmark
npm run study:simulate -- --out simulation-result.json
npm run study:api-benchmark
npm run study:runtime-benchmark
node core/content/validate-cli.ts --mode release path/to/pack.json
```

Fixturepaketet är syntetiskt och får aldrig ingå i produktionsinnehåll. Motorn är en ren deterministisk baslinje; det faktiska [pilotpaketet](content/packs/gastronomy-core/pack.json) är separat. Simuleringen och den appnära runtimen använder samma reducer. En Node SQLite-referensadapter verifierar beständig lagring; Android/webb behöver var sin kompatibla adapter.

## Integritet och rättigheter

Repositoryt är offentligt. Publicera aldrig studiedata, personuppgifter, åtkomstnycklar, privata nycklar eller bilder/material utan lämpliga rättigheter. Licensval är inte ännu fastställt; tillgänglig källkod innebär inte i sig att en öppen källkodslicens beviljats.
