# 5K.9 – Tvärgående redaktionell slutgrind

Datum: 2026-12-31. Kandidat 0.9.9, bas 0.9.8. Aktiv Androidbank 0.3.0 oförändrad. Ingen aktivering, ny APK eller evidensmigrering.

## Redaktionellt resultat

1 022 frågor, 220 kunskapskoncept, 441 faktakällposter och 228 unika bilder (226 CC-foton + 2 originaldiagram), 300 bildstödda frågor (29,4 %). De åtta tidigare granskningspassen täcker exakt hela banken med individuella beslut: 506 reviderade och 516 bevarade. I slutgrinden revideras ytterligare 20 frågeposter, varav sju tidigare bevarade. Totalt 513 unika frågor ändrade sedan 0.9.0, 509 fortsatt oförändrade. 11 koncept uppdateras (källkopplingar eller förkunskapslänkar), fyra nya källposter. Inga nya eller pensionerade ID, inga nya bilder eller förändringar av bildbytes.

- [Individuella slutändringar](EDITORIAL-AUDIT-5K9.json)
- [Tvärgående par- och temainventering](EDITORIAL-CROSSCHECK-5K9.json)
- [Helbanksinventering](EDITORIAL-INVENTORY-5K9.json)
- [Revisionsunderlag inför 5L](REVISION-REPORT-5K9.json)

### Överlapp och sammanhang

183 algoritmiskt flaggade frågepar genomlästa (96 mellan koncept, 87 inom koncept), med ytterligare tre manuellt identifierade par. 19 par får tydligare skilda kunskapsmål, 16 par har identisk prompt med olika bildmotiv, 84 andra par har olika visuellt sammanhang, 14 bevaras som avsiktlig överföring av kunskap och 53 som tydligt skilda frågor eller aspekter. En ändrad fråga kan beröra flera par; en likhetssignal betyder inte att den ena frågan är fel. Åtta tematiska kontrollgrupper täcker viktiga gränssnitt mellan råvaror, rätter, kemi och tillagningsmetod.

Exempel:
- Emulsionens mekanism separeras från majonnäsens reparation och konsistensjustering. Ny källa: Gisslen, Professional Cooking, avsnitt om bruten majonnäs och vinäger.
- Branddegens äggtillsats får en egen praktisk fråga i stället för en andra profiterolesfråga. Källa: King Arthur Baking, avsvalning före äggen.
- Gröna linser: tillagning utan nödvändig blötläggning och färdig konsistens i sallad. Källa: Lentils.org. Röda delade linser behåller frågan om snabbare kokning.
- Risotto: klassisk gradvis buljongtillsats, för tjock risotto och jämförelse mellan Arborio och Vialone Nano blir skilda kunskapsmål. Ny källa: Accademia Italiana della Cucina, Il giusto riso.
- Paneer och syrakoagulering: skillnaden mellan mjölk och vassle som råvara respektive vad syran gör med kaseinet. Bondbönan: skillnaden mellan ful medames och taameya. Gochujang: varför chilipulver inte ger pastans smak. Bilden av vitlök i olja används för beredningen, inte som bevis för färdiglagad vitlök.
- Piemontesisk bagnèt verd: vinäger i brödberedningen i stället för ännu en persiljefråga. Pâte à choux och aquafaba får metod respektive översättning. Sabayon 03 får jämförbara namnformer; ingen kvarvarande extrem svarslängdssignal. Reviderade frågor dokumenteras separat även när facit-ID är oförändrat.
- Förkunskapslänkar: råvaran bondböna före falafel (inte tvärtom); kikärter kräver inte tahini; edamame kräver inte tofu eller tempeh; italiensk salsa verde kräver inte tomatillo eller pesto. Jämförelser kan fortfarande göras i artiklarna och frågorna. Sauce suprême får reduktion som relevant förkunskap.

Detta är en riktad tvärgående granskning med både maskinell triage och redaktionell bedömning, inte ett bevis för att alla möjliga 521 731 frågepar eller alla fakta i samtliga originalpublikationer har kontrollerats av en oberoende sakkunnig. Nya och osäkra påståenden har riktad källkontroll. Fler verkliga fotoillustrationer är ett fortsatt mål, men inga nya fotografier läggs till i just den här grinden.

### Käll- och bildgrind

Samtliga 441 källposter, 220 koncept och 228 bilder har giltiga referenser och är nåbara. Fyra delade källadresser bedömda i sitt sammanhang; bevaras eftersom stabila ID och källavsnitt har betydelse. Samtliga tidigare foton är byteidentiska, licensmanifest identiskt och bildattribution, källa, licens, ändringsnotis samt filhash kontrollerade maskinellt. Tidigare visuella redaktionella bedömningar kvarstår; ingen ny licensinhämtning från samtliga ursprungliga bildsidor. Ingen bokstavligt avslöjande normaliserad alttext, explicit bildreferens utan bild eller extrem svarslängdssignal. Två grupper med identisk normaliserad frågeprompt använder skilda bilder; inga dubblerade prompt+bild-ID. 722 frågor saknar bild, varav 160 har automatiska visuella prioritetssignaler.

## Revisionsunderlag: kritisk upptäckt inför 5L

Alla 20 innehållssnapshots (pilot och 19 följande snapshots) och 19 successiva övergångar har verifierats. Direkta innehållsövergångar från 0.1.1, 0.2.0 och 0.3.0 får inga strukturella diagnostiska fel. Detta är inte ett godkännande av runtime-migrering.

| Historisk bank | Frågor | Exakta fråge+konceptrevisioner | Oförändrade bedömningsfält, men ändrad revision | Övriga förändringar (konservativ grundlinje) | Nya frågor |
|---|---:|---:|---:|---:|---:|
| 0.1.1 | 62 | 0 | 7 | 55 | 960 |
| 0.2.0 | 218 | 0 | 15 | 203 | 804 |
| 0.3.0 | 330 | 1 | 24 | 305 | 692 |

Den nuvarande motorn kräver exakt fråge- **och** konceptrevision. En syntetisk svarshistorik där samtliga 330 aktiva frågor besvarats ger därför 329 i revision-review, 1 schemalagd och 692 obesvarade. Alla tidigare event, resultat och historiska scheman är oförändrade. Detta är en konservativ konsekvens av den befintliga algoritmen, inte påstående om användarens verkliga historik. De 24 raderna med exakt oförändrade bedömningsfält är kandidater för fortsatt semantisk bedömning; de är inte automatiskt godkända som ekvivalenta. Övriga 305 kan också innehålla rena språkändringar, så en separat bedömning krävs. Ingen ändrad revision är auktoriserad för evidensöverföring av rapporten.

**5L måste före faktisk installation:**
1. Gå igenom semantisk ekvivalens per historisk revision för alla 329 förändrade aktiva frågor (och motsvarande pilot/0.2.0). Samma fråge-ID eller facit-ID räcker inte. Dokumentera påverkan från ändrad koncepttext, bild, distraktorer och varianttyp. Verkligt ändrade kunskapsmål eller korrigerade facit ska inte ge gammal aktuell evidens. Var försiktig med ändringar i svårighet.
2. Implementera explicit versionslåst, revisionsmedveten runtime-/Androidmigration. Bevara historiska event och ursprunglig rättning; härleda aktuell evidens separat med verifierad kontroll av varje tidigare innehållsversion. Hantera direktuppgradering, sekventiell uppgradering, atomär CAS, rollback och skadade/malplacerade events.
3. Reproducera blandad historik och korrekt schemaberäkning, testa export/backup, signering och fysisk Androidacceptans. Redovisa repetitionskonsekvensen innan aktivering. Undvik att skapa onödig repetitionsbörda eller ge förtjänst för kunskap som inte testats.

## Verifiering

- TypeScript, oberoende JSON Schema för alla 19 kandidater samt release/transition 0.9.8 → 0.9.9: godkända, noll fel/varningar.
- Chromium offline: alla 20 reviderade frågor besvarade, därav fyra bilder; dessutom samtliga 1 022 frågor genomgångna i aktuell förhandsvisning, alla 228 bilder avkodade, fyra alternativ, facit, återkoppling, källa, bildkredit och sen visning verifierade; bild- och ämnesfilter, originaltermer, biblioteksbilder, 320 px/150 % text; noll HTTP-anrop. Ingen Androidenhetsverifiering.
- Full kärnsvit: **275 godkända, 0 underkända**. Sex nya 5K.9-tester, inklusive hela versionskedjan, referensintegritet, revisionsrapport och syntetisk replay av den aktiva banken. Revisionsrapporten regenererad och bytejämförd med den incheckade versionen; identisk.
- [Redaktionell standard](EDITORIAL-STANDARD.md) gäller fortsatt. Ingen oberoende gastronomisk eller mänsklig slutgranskning. 5K är den interna redaktionella grinden; 5L är en separat implementations- och acceptansgrind. Prioritera tillagningsmetoder, matens kemi samt fonder och såser vid kommande expansion.
