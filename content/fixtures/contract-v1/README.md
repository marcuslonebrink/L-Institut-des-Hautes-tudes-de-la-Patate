# Syntetisk kontraktsfixture

Denna fil innehåller inte faktagranskade gastronomiska frågor. Den har purpose=fixture och en syntetisk källa. Den får inte inkluderas i en appbank. Endast strukturella tester.

```bash
node core/content/validate-cli.ts --mode fixture content/fixtures/contract-v1/pack.json
```

Releasevalidering ska avvisa filen.
