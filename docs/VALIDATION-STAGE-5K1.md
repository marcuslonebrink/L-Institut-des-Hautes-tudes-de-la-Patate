# 5K.1 – Redaktionell slutgranskning, pass 1

**Datum:** 2026-12-30. **Status:** kandidat 0.9.1 lokalt verifierad; 5K pågår. Aktiv Androidbank 0.3.0 och appversion 0.3.0-alpha.2 förblir oförändrade.

## Scope och resultat

| Område | Individuellt granskade frågor | Reviderade | Bevarade | Bildstödda före → efter |
|---|---:|---:|---:|---:|
| Mise en place och knivteknik | 63 | 25 | 38 | 17 → 21 |
| Tillagningsmetoder | 74 | 33 | 41 | 8 → 17 |
| **Totalt** | **137** | **58** | **79** | **25 → 38** |

Hela banken är fortsatt 1 022 frågor, 220 koncept och sju ämnesområden. 364 faktakällposter (+1), 159 unika bilder (+9): 157 CC-fotografier och två ursprungliga snittscheman. 203 av 1 022 frågor har bildstöd (19,9 %, +13). Den ID-baserade [granskningsloggen](EDITORIAL-AUDIT-5K1.json) anger ett individuellt beslut och skäl för varje fråga i scope, faktiska ändrade fält samt föregående/ny revision. Alla 885 frågor utanför scope är exakt oförändrade.

## Språkliga och pedagogiska ingrepp

- Bevarade fungerande frågor – ingen omskrivningskvot. Ändrade bland annat omständliga formuleringar, dåligt kongruerande alternativ och felsvar som var uppenbart orimliga.
- Förtydligade deglasering följd av reduktion: ordningen måste efterfrågas för att omvänd ordning ska vara ett entydigt felalternativ. Frågan om svettning prövar nu vad eleven kan göra när löken får färg, inte det självklara konstaterandet att färg är oönskad.
- Skilde klassisk dubbelpanering från andra paneringstyper och gjorde frågan om paysanne tydlig utan att hävda exakta snittmått utifrån ett foto. En broccoliövning ersätter gröna bönor i en förberedande blancheringsfråga; uppgiften avser konsistens och efterföljande tillagning, inte säker tillagning av baljväxter.
- Översatte eller förtydligade originaltermer där tidigare återkoppling var otillräcklig. Kontroll av källkopplingar för samtliga 137 frågor och riktad ny faktagranskning vid tveksamhet, bland annat Gisslen *Professional Cooking* kap. 6/15, Michelin om snitt och concassé, Larousse om concasser och macédoine, Académie du Goût om ciseler, NCHFP om blanchering, ICE om klarat smör, LibreTexts om fritering och Culinary Medicine om vattenbad. Lade till självständig ordbokskälla för concasser. Livsmedelsverkets sida om lektiner och UMN Extensions information om vitlök i olja kontrollerades för avgränsning av säkerhetsfrågor; inga förvaringsinstruktioner eller säkerhetstider har tillförts.
- 12 konceptposter reviderade för bibliotekstext, kompletterad källkoppling eller nya asset-ID. En tidigare grillbilds alttext och efterbeskrivning korrigerades: fotot visar brynt zucchini, men inte tydliga parallella ränder. Bildbyteström och licens är oförändrade.

## Bildstöd

Nio nya CC-fotografier: mise en place, sauterad svamp, pocherat päron, broccoli i ånginsats, blancherad broccoli i kylvatten, potatisklyftor före rostning, öppnad papillote, vattenbad i ugn och grillgaller. Fotona visar antingen belagd förberedelse, redskap eller resultat; frågan får inte påstå mer än bilden faktiskt kan visa. Granskade kandidater för bland annat klarat smör och andra tillagningsmetoder men valde att inte sätta en generell eller otydlig bild på frågan. Återbruk av fem befintliga bilder/snittscheman där formen, placeringen, det första tillagningssteget eller önskade ytskiktet hjälper eleven. En tidigare bildfråga om grillgaller fick nytt, tydligare foto; den äldre zucchiniillustrationen bevarades för en närliggande fråga. Samtliga bildkandidater valdes visuellt; foton bearbetades till 4:3 utan att kapa relevant motiv. Manifestet innehåller individuell upphovsperson, källsida, licens, ändringsbeskrivning och kontrollsummor; BY-SA bevaras.

[Inventeringen](EDITORIAL-INVENTORY-5K1.json) registrerar alla 819 frågor utan bildstöd; 206 får en automatisk prioritetssignal för möjlig visuell nytta, ingen färdig bildbedömning. Helbankdiagnostiken fann inga explicita bildreferenser utan asset och inga bokstavliga facitsvar i alttexter enligt den använda normaliseringen. 14 extrema svarslängdssignaler ligger utanför denna granskningsomgång. Delade promptformuleringar med olika bilder och fyra gemensamma källadresser behöver bedömas i sina sammanhang, inte mekaniskt tas bort. Automatiska kontroller ersätter inte individuell granskning.

## Versions- och migrationsgrind

Alla fråge-, alternativ-, facit-, koncept- och käll-ID bevarade. Oförändrade poster får ingen ny revision; reviderade frågor och koncept får exakt +1 revision. Ingen av de 58 reviderade frågorna har godkänts för automatisk semantisk ekvivalens i en framtida migrering. 31 av dem finns redan i 0.3.0; konceptrevisionerna kan också medföra repetitionsbehov för övriga frågor i berörda koncept. Det numeriska utfallet av konservativ repetition avgörs av 5L:s samlade historikanalys. Historiska events får inte skrivas om. Ingen ny APK eller fysisk Androidverifiering.

## Verifiering

- Releasevalidering och föregående övergång: 0 fel, 0 varningar. JSON Schema och TypeScript godkända. Full slutlig testkörning: **220 godkända, 0 underkända**. Sex nya kärntester verifierar scope, revisionsdisciplin, bevarande av befintliga bilder/licenser/ID, nya fotografiers proveniens, helbanksinventering samt konservativ syntetisk replay av 250 tidigare svar och ett nytt svar. 
- Chromium offline: alla 58 reviderade frågor besvarade och återkopplingen jämförd med bankens faktiska rationale; 21 bildstödda reviderade frågor öppnade med bildkrediter efter svar. Test av hela banken, bildfilter, ämnesfilter, originaltermer, biblioteksbilder, 320 px/150 % text och noll HTTP-anrop. Syntetiskt test är inte aktivering eller fysisk användartestning.

## Nästa

5K.2: fonder och såser, 118 frågor. Se [granskningsplanen](EDITORIAL-PLAN-5K.md) för alla kvarvarande pass. Individuell granskning i detta pass är utförd av modellen, inte en oberoende gastronom. Inte alla 41 historiska källposter har återöppnats rad för rad; avgränsad källkontroll genomfördes där tveksamheter eller förtydliganden krävde källstöd. Helbankens andra ämnen behöver ännu individuell granskning. Efter slutgranskning prioriteras tillagningsmetoder, matens kemi samt fonder och såser i framtida kunskapsuppdateringar.
