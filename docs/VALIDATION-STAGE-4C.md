# Etapp 4C – gränssnitt, navigation och tillgänglighet

Privat Androidkandidat 0.2.0-alpha.1, versionCode 7, 2026-12-29. Samma paket-ID, privata certifikat och pilot 0.1.1 som 4B. Ingen förändring i studiemotor, innehåll, scope, databas eller dagkvot.

## Implementerat

- Androids systemtillbaka följer den aktuella vyn: bibliotek och progression går tillbaka med bevarade filter/fokus; summering går hem; startsidan lägger appen i bakgrunden. Appens egen tillbaka använder samma vynavigering.
- Pågående studiepass: systemtillbaka öppnar en tillgänglig bekräftelsedialog. Tillbaka igen eller Fortsätt passet stänger dialogen utan att förlora radioval. Avslut visar summeringen. Under faktiskt pågående sparning blockeras navigation; osäkert sparbesked hanteras fortsatt uttryckligt.
- Större skärmar får fler kolumner på översikter och i läsesalen, men begränsad läsbredd för frågor och artiklar. Smala och liggande vyer kan skrolla vertikalt. Androids faktiska fontScale tillämpas på WebView och uppdateras vid konfigurationsändring. Systemfält och safe-area beaktas.
- Fokus markeras synligt och återställs vid tillbaka; nya vyer och dialog får lämpligt fokus. Franska institutionsnamnet språkmärks, feedback förblir textuell, inte bara färgad.

## Verifiering

Lokalt: 140/140 kärntester, 23/23 verkliga Chromiumtester, pilot- och fixturevalidering utan fel/varningar, schema, typkontroll och bundling. Android debug-, non-debug release- och instrumenterings-APK byggda; produktionstillgångar och ikonlager verifierade, privat APK signaturverifierad. Versionskod 7 och samma pinnade privata signerare som 4B. CI kör uppgradering från oföränderlig 4B-baseline, 72 events före/efter läsvyer och avbrutet obekräftat svar; riktig systemtillbaka, textskala 2.0, liten emulator, landskap, exakt ledger efter avbrott, 73:e svar och därefter 74:e i non-debug release. [CI 52478369673](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/actions/runs/52478369673) godkänd i båda jobben: 11/11 native instrumentering; verklig uppgradering 6 → 7 med samma UID och exakt 72 bevarade events; 200 % systemtext, liten visningsyta, rotation, verklig systemtillbaka och säker avslutsdialog godkända. 73:e event efter uppgradering, 74:e efter non-debug release och force-stop, offline.

Gränssnittstest i Chromium simulerar native event; detta ersätter inte Androidtest. Fysisk telefon och TalkBack har inte verifierats för 4C. Oberoende sakgranskning och licens kvarstår.

Privat APK levererad via Library: `Institut-de-la-Patate-0.2.0-alpha.1.apk`, 3 274 924 bytes, SHA-256 `e79b4e49550c97c180a69575c004ffc28225b5c2af300ceaad91986c80ea14e1`. Samma privata signeringscertifikat som 4B, SHA-256 `2da8d89dceab3473e431c3aefc3bb0b0758aa2458f937d3043bfe93bd82ddfc9`. CI använder separat temporärt certifikat. Ingen APK eller privat nyckel publicerad på GitHub.

## Kort acceptans på fysisk telefon

Installera den privata APK:n **över** föregående, inte efter avinstallation. Kontrollera gamla antal svar i Mina studier. Gå in i biblioteket, sök och öppna artikel; använd telefonens egen tillbaka och kontrollera att filter finns kvar. Starta ett pass, markera men bekräfta inte ett svar; systemtillbaka ska fråga om avslut, Fortsätt passet ska behålla det markerade valet, och avslut ska inte registrera det. Kontrollera läsbarhet i hopfällt/uppfällt och stående/liggande läge, gärna även med största systemtext. Återställ textstorleken efteråt. TalkBack: kontrollera att frågan, valen, bekräftelse och först därefter förklaring läses i logisk ordning. Använd inte riktiga historikfiler som automatiska testdata.

## Nästa etapp

5: utöka innehållet i små källgranskade paket, med explicit scope-/migrationsstrategi före installation av ändrad bank. Ingen release som riskerar att nollställa studier.
