# 5K.6 – Redaktionell slutgranskning: smak och matkultur, del 1

Datum: 2026-12-30. Kandidat 0.9.6, bas 0.9.5. Den aktiva Androidbanken är oförändrad (0.3.0). Detta pass omfattar 27 koncept, från umami till caponata. Exakt scope och samtliga 121 individuella beslut finns i [granskningsloggen](EDITORIAL-AUDIT-5K6.json).

| Mått | 0.9.5 | 0.9.6 |
|---|---:|---:|
| Frågor | 1 022 | 1 022 |
| Koncept | 220 | 220 |
| Faktakällposter | 393 | 410 |
| Unika bilder | 195 | 205 |
| CC-fotografier | 193 | 203 |
| Bildstödda frågor | 259 | 276 |
| Bildstödda frågor i detta granskningspass | 15 | 32 |
| Bildstödda kulturfrågor (hela området) | 50 | 67 |
| Individuellt granskade frågor i 5K | 667 | 788 |

## Redaktionellt resultat

63 frågor reviderade, 58 bevarade. Samtliga 121 frågor lästa med alternativ, facit, återkoppling, källkoppling och eventuellt foto; 901 frågor utanför passet oförändrade. 19 koncept får uppdaterad text, käll- eller bildkoppling. Nio varianttyper ändras. Den redaktionella standarden har kompletterats med en regel om regional variation, kulturarv och ursprung: dokumenterad anknytning är inte ett anspråk på ensamrätt eller det enda korrekta receptet.

- Dashi: awase dashi är en kombinerad bas; frågan avser uttryckligen en vanlig kombination av fisk och tång. Ny praktisk fråga skiljer själva buljongen från misopastan som smaksätter den. Miso: smaka innan ytterligare salt. Umami: konkret kombination av kombu och torkad shiitake i stället för en abstrakt vädjan till glutamat och nukleotider.
- Originaltermer: cime di rapa, futomaki, gochujang och jang, pincho de tortilla, onigiri/nigiru, hummus bi tahina och tropezones får tydliga svenska förklaringar. Taameya förankras i egyptisk falafeltradition med bondböna. Plain dosa skiljs från masala dosa.
- Gnocchi 02: tidigare ofullständigt facit upprepade att gnocchin blir hård utan att ange orsaken. Nu förklaras att mycket fuktig potatis ofta kräver mer mjöl för att degen ska gå att forma. Bilden visar mjöltillsatsen, inte att den avbildade potatisen är vattnig. Oförändrat facit-ID är inte samma sak som semantisk ekvivalens.
- Idli: två tidigare frågor om ångning respektive pannstekning överlappade. Ny mekanismfråga behandlar fermentering, gasbildning och luftighet med vetenskaplig källa. Risotto: praktisk åtgärd för för tjock konsistens. Shakshuka: låt såsen koka ihop innan gropar görs. Polenta: forma och låt stelna för senare stekning.
- Harissa: frågan om styrka använder två verkliga varianter och betonar att färgen inte visar hettan. Kimjang illustrerar gemensam beredning, snarare än att definiera ett oföränderligt recept. Ratatouille behöver inte skivas i ett mönster. Traditionell libanesisk tabbouleh skiljs från variationer med större grynandel.
- 17 nya källposter: Japan House London, MAFF (misosoppa och sushiris), Italy Magazine (cime di rapa), Project Bread (libanesisk tarator), Just One Cookbook (kizami nori), japansk myndighetspublikation Highlighting Japan (futomaki), America’s Test Kitchen och National Folk Museum of Korea (gochujang), Collins (pincho), The Japan Forum (onigiri), Applied and Environmental Microbiology (idli), Savi-Ruchi och indiska Directorate of Forest Education (dosa), WordReference (tropezón), Mediamatic (hummus bi tahina) och Flaevor (harissans varierande styrka). Tidigare källkopplingar genomgångna; nya och osäkra påståenden riktat kontrollerade, inte en ny fullständig läsning av samtliga originalpublikationer.

## Bildstöd

Tio nya autentiska CC-fotografier ur 29 granskade fotograferade kandidater: ingredienser till za’atar, gemensam kimchiberedning, mjöltillsats i gnocchideg, formade potatisgnocchi, snitt i spansk tortilla, hel socca på plåt, socca i serveringsbitar, tahinasås med citron och vitlök, delad falafel och jämförelse av två sorters harissa. Den avbildade tillagningen, råvaran eller serveringsformen är dokumenterad; vattnighet, värme, exakta proportioner, smak och textur som måste upplevas påstås inte kunna bevisas av fotografiet.

Sju återanvända fotokopplingar: fast polenta, onigiri med nori, noriark, ratatouille, shakshuka, bibimbap och dosa. Ingen tidigare bildkoppling tas bort. Totalt +17 bildstödda frågor. Befintliga bilder i passet är visuellt granskade. Bilderna har beskärnings-/marginalbehandling till 4:3, neutral alttext, efter-svar-beskrivning och kontrollerbar proveniens. Källsida, upphovsperson, licens, ändringsnotis och filidentiteter finns i manifestet; BY-SA bevaras för bearbetning. Myrabellas önskade kreditformat bevaras. Alla tidigare bildbyteströmmar, licenser, krediter och övriga bildmetadata är oförändrade.

[Helbanksinventeringen](EDITORIAL-INVENTORY-5K6.json) redovisar 746 oillustrerade frågor, 177 automatiska prioritetssignaler för möjlig visuell nytta, ingen explicit bildreferens utan bild och ingen bokstavlig facittext i alttext enligt normaliseringen. Sex extrema längdsignaler återstår utanför detta pass. Automatiska mått ersätter inte redaktionell bedömning.

## Revisionsgrind

Bevarade fråge-, alternativ-, facit-, koncept- och käll-ID. Ändrade frågor och koncept får exakt +1 revision. Oförändrade poster får ingen ny revision. Ändrade frågor är inte automatiskt semantiskt ekvivalenta; ändrad konceptrevision kan också medföra repetition av tillhörande frågor. Särskilt gnocchi 02 och de frågevarianter som bytt kunskapsmål kräver konservativ hantering. Ingen aktivering eller ny APK. Ingen fysisk Androidverifiering eller oberoende gastronomisk expertgranskning.

## Verifiering

- Releasevalidering och föregående övergång: 0 fel, 0 varningar. Sju nya kärntester godkända: revisionsdisciplin, scope, licenser, bildbyteströmmar, proveniens, helbanksinventering, konservativ syntetisk replay av 250 tidigare svar och korrigerat gnocchifacit. Testet kontrollerar även att de 788 granskningsbesluten är unika över 5K.1–6, och att 121 av 245 kulturfrågor omfattas.
- TypeScript och JSON Schema (15 kandidater) godkända. Chromium offline: alla 63 reviderade frågor besvarade och återkopplingen jämförd mot banken; 21 bildstödda reviderade frågor med bild och bildkredit efter svar. Test av hela banken, bildfilter, kulturfilter, originaltermer, biblioteksbilder, 320 px/150 % text och noll HTTP-anrop. Full kärnsvit: **255 godkända, 0 underkända**.
- Nästa: 5K.7, de återstående 124 frågorna inom smak och matkultur från panzanella till mapo tofu. Därefter 5K.8 (110 bageri- och konditorifrågor) och 5K.9 (slutgrind). 788/1 022 (77,1 %) har granskats individuellt, 234 återstår. Prioriteringen efter 5L är fortsatt tillagningsmetoder, matens kemi samt fonder och såser.
