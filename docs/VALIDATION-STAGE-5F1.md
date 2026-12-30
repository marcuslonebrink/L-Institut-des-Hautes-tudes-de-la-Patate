# 5F.1 – Redaktionell omgranskning före 5G

2026-12-30 · Kandidat 0.5.1 · Ingen aktivering

Efter återkoppling från fysisk användning pausades expansionen för en samlad språk- och frågegranskning. [Redaktionell standard](EDITORIAL-STANDARD.md) gäller hädanefter. [Frågevis revisionslogg](EDITORIAL-AUDIT-5F1.json) anger vilka fält som ändrats för samtliga 554 frågor.

| Mått | Resultat |
|---|---:|
| Frågor individuellt genomgångna | 554 |
| Reviderade frågor | 540 |
| Helt oförändrade frågor | 14 |
| Omformulerade frågetexter | 472 |
| Omformulerade förklaringar | 540 |
| Ändrade uppsättningar svarsalternativ | 44 |
| Frågor med kompletterande källhänvisning | 7 |
| Nya faktakällor/ordboksreferenser | 6 |
| Koncept | 124 |
| Fotografier / originaldiagram | 64 / 2 |
| Källor totalt | 164 |

Ingen ny fråga. Samtliga koncept, ämnen, bildposter, bildbytes, bildkrediter, befintliga källor, fråge- och alternativ-ID samt facit-ID är bevarade. Inga påhittade etymologier för namn utan säker översättning; terminologin förklaras på svenska. Den nya kandidaten ändrar inte biblioteksartiklarnas text. Samtliga tidigare snapshots är orörda.

## Redaktionella exempel

- **Beurre blanc:** ”Vilken bas är karakteristisk för en klassisk beurre blanc?” → ”Vad bygger en klassisk beurre blanc på?” Återkoppling: ”Beurre blanc betyder ’vitt smör’. Det är en smörsås där smör vispas in i en syrlig reduktion, ofta på vitt vin, vinäger och schalottenlök.”
- **Roux:** ”Varför tjocknar såsen när en roux kombineras med vätska och värms?” → ”Varför tjocknar såsen när du värmer en roux med vätska?” Återkoppling: ”Stärkelsekornen i mjölet tar upp vatten och sväller vid upphettning. Det är stärkelsen, inte smöret i sig, som gör såsen tjockare.”
- **Couscous:** tidigare förklaring hänvisade till ett alternativ genom dess plats i listan, trots att alternativen blandas. Förklaringen lär nu ut skillnaden mellan couscous och bulgur utan positionsreferenser.

Kompletterande ordbokskällor: Larousse (beurre), Collins French–English (velouté, sauter), Oxford Advanced Learner’s Dictionary (daikon), Collins English (aquafaba), Umami Information Center (umami). Källorna finns i paketet och visas vid berörda frågor. Vanliga raka översättningar används även i andra originaltermer utan att påstå osäkra namnhistorier.

Svarslängdsdiagnostik: rätt alternativ i genomsnitt 32,44 tecken, felalternativ i genomsnitt 32,04. Rätt alternativ är entydigt längst i 143 frågor, kortast i 121. Inga exakta dubbleringar av prompt + bild-ID. Måtten är diagnostik, inte garanti för likvärdig svårighet eller entydighet.

## Teknisk verifiering och begränsningar

- Releasevalidator och övergångsvalidering för 0.5.0 → 0.5.1 samt 0.3.0 → 0.5.1; inga diagnostiska fel eller varningar.
- Oberoende Draft 2020-12 JSON Schema, typkontroll och hela kärntestsviten (181 testfall).
- Fristående offlineförhandsvisning: reviderade/allihop, fel svar med översättning, bildkrediter, biblioteksökning, 320 px med 150 % textstorlek; utan nätverksanrop.
- Aktiv Android 0.3.0-alpha.2 / innehåll 0.3.0 är oförändrad. Ingen ny APK eller Androidmigrering.
- Redaktionell AI-granskning, inte en oberoende sakkunnig- eller mänsklig språkgranskning. Naturlighet behöver fortsatt utvärderas genom användning. Frågorna och rationalerna har granskats; begreppsartiklarna och äldre alttexter har inte skrivits om.

## Före 5L – reviderade frågor och historik

Revisioner är avsiktligt ökade för ändrade poster enligt datakontraktet. 322 av de 330 aktiva frågorna skiljer sig från aktiv version. Nuvarande motor raderar inte svar men tolkar ändrad revision som repetitionsbehov, och tidigare aktuell evidens upphör att gälla. Syntetisk återspelning av 330 unika svar verifierar 322 i revision-review, 8 fortsatt schemalagda och 224 nya obesvarade frågor; alla event förblir identiska. Dessutom avvisar befintlig migrationsgrind denna övergång eftersom den är strikt additiv och endast godkänner tidigare allowlistade versioner. Det är korrekt beteende idag.

5L måste därför få en explicit, verifierad revisionsmedveten migration. Granska semantisk ekvivalens **fråga för fråga och revision för revision** (inklusive förändrad svårighet, distraktorer och facit). Prioritera att bevara berättigad repetitionsevidens för verkligt ekvivalenta formuleringar, med separat auditerbar koppling mellan revisioner och tester av scheman, kontrollresultat, prefixreplay, atomär CAS, rollback och faktisk Androiduppgradering; ingen historisk eventrad ändras och inget gammalt svar omrättas. Konservativ ny repetition för ändringar som faktiskt påverkar kunskapsmålet, otillräckligt säkra fall eller ändrat facit. Inget sådant stöd har implementerats ännu. Om det inte kan göras på ett försvarbart sätt måste användaren få veta vilka evidens- och repetitionskonsekvenser som återstår före aktivering.

Nästa moment: 5G enligt den nya språkstandarden och 0.5.1 som bas; fortsatt ingen rutinaktivering.
