# 5K.4 – Redaktionell slutgranskning: råvarukunskap, del 1

Datum: 2026-12-30. Kandidat 0.9.4, bas 0.9.3. Den aktiva Androidbanken är oförändrad (0.3.0). Detta pass omfattar 32 koncept i råvaruområdet från potatis till och med paneer, inte hela ämnesområdet. Exakt scope och samtliga 155 individuella beslut finns i [granskningsloggen](EDITORIAL-AUDIT-5K4.json).

| Mått | 0.9.3 | 0.9.4 |
|---|---:|---:|
| Frågor | 1 022 | 1 022 |
| Koncept | 220 | 220 |
| Faktakällposter | 374 | 381 |
| Unika bilder | 179 | 186 |
| CC-fotografier | 177 | 184 |
| Bildstödda frågor | 229 | 242 |
| Bildstödda frågor i detta granskningspass | 31 | 44 |
| Individuellt granskade frågor i 5K | 358 | 513 |

## Redaktionellt resultat

66 frågor reviderade, 89 bevarade. Samtliga 155 frågor lästa med alternativ, facit, återkoppling, källkoppling och eventuellt foto; 867 frågor utanför passet är oförändrade. Inget omskrivningsmål. 16 koncept får uppdaterad text, käll- eller bildkoppling. Elva varianttyper ändras när kunskapsuppgiften förändras.

- Fast och mjölig potatis: praktiskt val till sallad, soppa och mos; skalets färg är inte ett säkert kriterium.
- Knölfänkål och kronärtskocka: bladbaser respektive blomkorgsbotten, med verkliga längdsnitt. Rotsellerins förtjockade stam-/rotbas preciserad. Jordärtskocka och kronärtskocka skiljs åt.
- Tofu: det tidigare ofullständiga facitet ”Vätskehalten och därmed massans fasthet.” ersatt med ”Vätska pressas ut så att massan blir fastare.” Samma facit-ID, ny revision; historiska svar får inte omrättas.
- Bulgur och bovete: värmebehandlat vete, praktisk beredning, bovetepannkakor och bakning. Shiitake: ta vara på blötläggningsvattnets smak. Saltad kapris: avsaltning. Förklaring av franska och andra originalord, exempelvis clou (spik), gombo (okra) och sarrasin (bovete).
- Saffran: tre märkesgrenar per blomma, inte påstående om hela växten. Grön kardemumma: frön inuti kapseln. Mörka oliver: färgen ensam avgör inte mognad eller bearbetning. Feta/halloumi: egenskaper och användning, inte säker bestämning av en generisk vit ost via ett foto.
- Nya källposter: Whole Grains Council (bulgur), Frontiers in Plant Science (rotsellerins anatomi), Japans jordbruksministerium (shiitake), King Arthur Baking (bovete), Cambridge Dictionary (clou), Al Cappero (avsaltning), Visit Greece (grekisk sallad). Riktad källkontroll av nya och osäkra fakta; tidigare källkopplingar genomgångna men inte en ny fullständig läsning av samtliga originalpublikationer.

## Bildstöd

Sju nya autentiska CC-fotografier valda efter jämförelse av flera kandidater och bedömda i slutlig 4:3-version: potatissallad, mos, okokt bulgur, knölfänkål i längdsnitt, odlad saffranskrokus, öppnade och hela kardemummakapslar samt skivad okra. Sex tidigare licensierade fotografier återanvänds i ytterligare frågekopplingar: kronärtskocka, tofu, tempeh, tabbouleh, kryddnejlika och saltad kapris. De praktiska potatisbilderna dokumenterar rätten, inte potatissorten. Fotografi av kaprisbuske valdes bort eftersom frukterna inte syntes tillräckligt tydligt. Befintliga foton i passet har granskats. Tidigare bildbyteströmmar, metadata och rättigheter är oförändrade.

Manifestet innehåller upphovsperson, källsida, licens, ändringsbeskrivning och kontrollerbara filidentiteter. BY-SA bevaras för bearbetning. Neutral marginal för fänkåls- och saffransmotiven för att bevara den relevanta anatomin. Rättigheterna gäller respektive foto, inte övriga projektet.

[Helbanksinventeringen](EDITORIAL-INVENTORY-5K4.json) redovisar 780 oillustrerade frågor, 195 automatiska prioritetssignaler för möjlig visuell nytta, ingen explicit bildreferens utan bild och ingen bokstavlig facittext i alttext enligt normaliseringen. Sju extrema längdsignaler återstår utanför detta pass. Automatiska mått ersätter inte redaktionell bedömning.

## Revisionsgrind

Bevarade fråge-, alternativ-, facit-, koncept- och käll-ID. Ändrade frågor och koncept får exakt +1 revision. Oförändrade poster får ingen ny revision. Ändrade frågor är inte automatiskt semantiskt ekvivalenta; ändrad konceptrevision kan också medföra repetition av tillhörande frågor. Ingen aktivering eller ny APK. Ingen fysisk Androidverifiering eller oberoende gastronomisk expertgranskning.

## Verifiering

- Releasevalidering och föregående övergång: 0 fel, 0 varningar. Sju nya kärntester godkända: revisionsdisciplin, scope, licenser, bildbyteströmmar, proveniens, helbanksinventering, konservativ syntetisk replay av 250 tidigare svar och korrigerat tofu-facit.
- Full kärnsvit: **241 godkända, 0 underkända**. TypeScript och JSON Schema (13 kandidater) godkända. Chromium offline: alla 66 reviderade frågor besvarade och återkopplingen jämförd mot banken; 23 bildstödda reviderade frågor med bild och bildkredit efter svar. Hela banken, bildfilter, råvarufilter, originaltermer, biblioteksbilder, 320 px/150 % text och noll HTTP-anrop.
- Nästa: 5K.5, 154 frågor från ricotta. Därefter 5K.6–7 (matkultur), 5K.8 (bakning) och 5K.9 (slutgrind). 513/1 022 (50,2 %) har nu granskats individuellt, 509 återstår. Prioriteringen efter 5L är fortsatt tillagningsmetoder, matens kemi samt fonder och såser.
