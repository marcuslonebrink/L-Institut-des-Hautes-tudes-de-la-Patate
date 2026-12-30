# 5K.5 – Redaktionell slutgranskning: råvarukunskap, del 2

Datum: 2026-12-30. Kandidat 0.9.5, bas 0.9.4. Den aktiva Androidbanken är oförändrad (0.3.0). Detta pass omfattar 31 koncept i råvaruområdet från ricotta till risottoris. Exakt scope och samtliga 154 individuella beslut finns i [granskningsloggen](EDITORIAL-AUDIT-5K5.json).

| Mått | 0.9.4 | 0.9.5 |
|---|---:|---:|
| Frågor | 1 022 | 1 022 |
| Koncept | 220 | 220 |
| Faktakällposter | 381 | 393 |
| Unika bilder | 186 | 195 |
| CC-fotografier | 184 | 193 |
| Bildstödda frågor | 242 | 259 |
| Bildstödda frågor i detta granskningspass | 41 | 58 |
| Individuellt granskade frågor i 5K | 513 | 667 |

## Redaktionellt resultat

67 frågor reviderade, 87 bevarade. Samtliga 154 frågor lästa med alternativ, facit, återkoppling, källkoppling och eventuellt foto; 868 frågor utanför passet är oförändrade. 20 koncept får uppdaterad text, käll- eller bildkoppling. Tretton varianttyper ändras när kunskapsuppgiften förändras.

- Ricotta: konkret värme-/syrakoagulering och kontroll av ingredienslistan, inte försök att fastställa mjölkråvaran utifrån ostens form.
- Tomatillo: förberedelse inför salsa (avlägsna höljet och skölj). Pak choi: synliga blad och bladstjälkar. Romanesco: självliknande knoppgrupper i närbild. Knölfänkålsprincipen från förra passet tillämpas också på purjolök och butternutpumpa.
- Butternut: längdsnitt för fröhålan och halsen. Vit respektive grön sparris: odlingsprincip och verkligt jämförelsefoto. Svartrot och purjolök: Schwarzwurzel respektive poireau förklaras. Matkastanj: ta bort skal och innerhinna från den färdigrostade handelsvaran, inte artbestämning i naturen.
- Betor: korrekt skillnad mellan färgpigment i röda och gula betor. Franska gröna linser: skilj den skyddade ursprungsbeteckningen Lentille verte du Puy från generiska gröna linser. Pepitas: spanska för frön/kärnor i sammanhanget. Cavolo nero: svartkål med fotografi där sortskylten beskärs bort.
- Svarta bönor: tidigare 03 frågade efter en råvara som skulle kokas men listade redan kokta alternativ. Ny fråga om praktiskt val mellan färdigkokt och torkad handelsvara. 04 frågar hur en soppa kan göras fylligare genom att mosa en del av de kokta bönorna. I risotto skiljs krämig vätska från kornens tuggmotstånd, och en alltför tjock risotto kan spädas försiktigt med buljong.
- Tolv nya källposter: University of Minnesota Extension (tomatillo), TasteAtlas (taameya), BBC Good Food (matkastanj), Cambridge (poireau, pepita, cavolo nero), Journal of Food Science/Slatnar et al. (betpigment, abstract), EU:s eAmbrosia-register (Puy), Langenscheidt (Schwarzwurzel), University of Maryland Extension (kokta/konserverade bönor), Purdue-publicerad 4-H-kokbok (bönsoppa), Paola Albanesis risottorecept (spädning). Riktad källkontroll av nya och osäkra fakta; tidigare källkopplingar genomgångna men inte en ny fullständig läsning av samtliga originalpublikationer.

## Bildstöd

Nio nya autentiska CC-fotografier valda efter jämförelse av 23 kandidater (22 hämtade med CC-licens; övrig kandidat bortvald): butternut i längdsnitt, vit och grön sparris, skivad gulbeta, romanesco i närbild, tre typer av linser, Pimentón de la Vera (picante), hela pumpafrön, svartkål och delad kålrot. Den starka röka paprikan illustrerar rökprocessens produkt, men används inte för frågan om mild paprika. Fotografiet av de torra linserna visar råvarorna före tillagning, inte ett prov av kokegenskaper.

Elva befintliga bildkopplingar har lagts till: rostad aubergine, tomatillo, pak choi, endive, romanescohelbild, edamame, bondböna, purjolök, portabello, schalottenlök och färdig risotto. Tre tidigare bildfrågor blir textfrågor när det befintliga fotot inte visar den nya frågans kunskapsmål: majroveblad, färdigkokta svarta bönor på burk och spädning av färdig risotto. Bilderna finns kvar i andra frågor och biblioteket. Svartkålsfrågan byter tidigare grönkålsfoto mot ett dokumenterat svartkålsfoto. Netto +17 bildstödda frågor.

Manifestet innehåller upphovsperson, källsida, licens, ändringsbeskrivning och kontrollerbara filidentiteter. BY-SA bevaras för bearbetning. Romanescofotografiets önskade kreditformat har bevarats; kålrotens tidigare mindre ljusjustering krediteras tillsammans med originalfotot. Inga synliga sortskyltar ger facit. Befintliga licenser, krediter, metadata och byteströmmar oförändrade.

[Helbanksinventeringen](EDITORIAL-INVENTORY-5K5.json) redovisar 763 oillustrerade frågor, 181 automatiska prioritetssignaler för möjlig visuell nytta, ingen explicit bildreferens utan bild och ingen bokstavlig facittext i alttext enligt normaliseringen. Sju extrema längdsignaler återstår utanför detta pass. Automatiska mått ersätter inte redaktionell bedömning.

## Revisionsgrind

Bevarade fråge-, alternativ-, facit-, koncept- och käll-ID. Ändrade frågor och koncept får exakt +1 revision. Oförändrade poster får ingen ny revision. Ändrade frågor är inte automatiskt semantiskt ekvivalenta; ändrad konceptrevision kan också medföra repetition av tillhörande frågor. Särskilt svart böna 03 och frågor där kunskapsmål ändrats kräver konservativ hantering. Ingen aktivering eller ny APK. Ingen fysisk Androidverifiering eller oberoende gastronomisk expertgranskning.

## Verifiering

- Releasevalidering och föregående övergång: 0 fel, 0 varningar. Sju nya kärntester godkända: revisionsdisciplin, scope, licenser, bildbyteströmmar, proveniens, helbanksinventering, konservativ syntetisk replay av 250 tidigare svar och korrigerat svartbönescenario. Testet kontrollerar även att samtliga 309 råvarufrågor har ett unikt granskningsbeslut i 5K.
- Full kärnsvit: **248 godkända, 0 underkända**. TypeScript och JSON Schema (14 kandidater) godkända. Chromium offline: alla 67 reviderade frågor besvarade och återkopplingen jämförd mot banken; 28 bildstödda reviderade frågor med bild och bildkredit efter svar. Test av hela banken, bildfilter, råvarufilter, originaltermer, biblioteksbilder, 320 px/150 % text och noll HTTP-anrop.
- Nästa: 5K.6, första delen av smak och matkultur (245 frågor totalt, två konceptavgränsade pass). Därefter 5K.8 (bakning) och 5K.9 (slutgrind). 667/1 022 (65,3 %) har nu granskats individuellt, 355 återstår. Prioriteringen efter 5L är fortsatt tillagningsmetoder, matens kemi samt fonder och såser.
