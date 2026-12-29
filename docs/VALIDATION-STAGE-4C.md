# Etapp 4C – gränssnitt, navigation och tillgänglighet

Privat Androidkandidat 0.2.0-alpha.1, versionCode 7, 2026-12-29. Samma paket-ID, privata certifikat och pilot 0.1.1 som 4B. Ingen förändring i studiemotor, innehåll, scope, databas eller dagkvot.

## Implementerat

- Androids systemtillbaka följer den aktuella vyn: bibliotek och progression går tillbaka med bevarade filter/fokus; summering går hem; startsidan lägger appen i bakgrunden. Appens egen tillbaka använder samma vynavigering.
- Pågående studiepass: systemtillbaka öppnar en tillgänglig bekräftelsedialog. Tillbaka igen eller Fortsätt passet stänger dialogen utan att förlora radioval. Avslut visar summeringen. Under faktiskt pågående sparning blockeras navigation; osäkert sparbesked hanteras fortsatt uttryckligt.
- Större skärmar får fler kolumner på översikter och i läsesalen, men begränsad läsbredd för frågor och artiklar. Smala och liggande vyer kan skrolla vertikalt. Androids faktiska fontScale tillämpas på WebView och uppdateras vid konfigurationsändring. Systemfält och safe-area beaktas.
- Fokus markeras synligt och återställs vid tillbaka; nya vyer och dialog får lämpligt fokus. Franska institutionsnamnet språkmärks, feedback förblir textuell, inte bara färgad.

## Verifiering

Lokalt: 140/140 kärntester, 23/23 verkliga Chromiumtester, pilot- och fixturevalidering utan fel/varningar, schema, typkontroll och bundling. Android debug-, non-debug release- och instrumenterings-APK byggda; produktionstillgångar och ikonlager verifierade, privat APK signaturverifierad. Versionskod 7 och samma pinnade privata signerare som 4B. CI kör uppgradering från oföränderlig 4B-baseline, 72 events före/efter läsvyer och avbrutet obekräftat svar; riktig systemtillbaka, textskala 2.0, liten emulator, landskap, exakt ledger efter avbrott, 73:e svar och därefter 74:e i non-debug release. CI-resultat väntar.

Gränssnittstest i Chromium simulerar native event; detta ersätter inte Androidtest. Fysisk telefon och TalkBack har inte verifierats för 4C. Oberoende sakgranskning och licens kvarstår.

## Kort acceptans på fysisk telefon

Installera den privata APK:n **över** föregående, inte efter avinstallation. Kontrollera gamla antal svar i Mina studier. Gå in i biblioteket, sök och öppna artikel; använd telefonens egen tillbaka och kontrollera att filter finns kvar. Starta ett pass, markera men bekräfta inte ett svar; systemtillbaka ska fråga om avslut, Fortsätt passet ska behålla det markerade valet, och avslut ska inte registrera det. Kontrollera läsbarhet i hopfällt/uppfällt och stående/liggande läge, gärna även med största systemtext. Återställ textstorleken efteråt. TalkBack: kontrollera att frågan, valen, bekräftelse och först därefter förklaring läses i logisk ordning. Använd inte riktiga historikfiler som automatiska testdata.

## Nästa etapp

5: utöka innehållet i små källgranskade paket, med explicit scope-/migrationsstrategi före installation av ändrad bank. Ingen release som riskerar att nollställa studier.
