# 5K.7 – Redaktionell slutgranskning: smak och matkultur, del 2

Datum: 2026-12-30. Kandidat 0.9.7, bas 0.9.6. Den aktiva Androidbanken är oförändrad (0.3.0). Detta pass omfattar 25 koncept, från panzanella till mapo tofu. [Granskningsloggen](EDITORIAL-AUDIT-5K7.json) dokumenterar varje enskilt beslut.

| Mått | 0.9.6 | 0.9.7 |
|---|---:|---:|
| Frågor | 1 022 | 1 022 |
| Koncept | 220 | 220 |
| Faktakällposter | 410 | 421 |
| Unika bilder | 205 | 214 |
| CC-fotografier | 203 | 212 |
| Bildstödda frågor | 276 | 282 |
| Bildstödda frågor i detta granskningspass | 35 | 41 |
| Bildstödda kulturfrågor (hela området) | 67 | 73 |
| Individuellt granskade frågor i 5K | 788 | 912 |

## Redaktionellt resultat

58 frågor reviderade, 66 bevarade. Samtliga 124 frågor lästa med alternativ, facit, återkoppling, källkoppling och eventuellt foto; 898 frågor utanför passet oförändrade. 15 koncept får uppdaterad text, käll- eller bildkoppling. Elva varianttyper ändras. Alla 245 frågor inom smak och matkultur har nu individuella beslut.

- Arepa 03: tidigare ofullständigt facit ”Mjölen har beretts på olika sätt” ersatt med den konkreta skillnaden mellan förkokt majsmjöl och nixtamaliserat majsmjöl. Återkopplingen förklarar även masa (deg) och harina (mjöl). Samma fråge- och facit-ID betyder inte att gamla svar automatiskt utgör ny evidens.
- Panzanella och fattoush: jämför typisk konsistens på brödet i stället för att två gånger fråga om blötläggning. Betonar variation. Spanakopita: praktisk fråga om frasiga filoark i stället för godtycklig jämförelse med italiensk brödsallad. Ajoblanco: direkt svensk översättning och praktisk spädningsfråga.
- Okonomiyaki: tydlig skillnad mellan blandning före stekning i Osaka och lagerbyggnad, ofta med nudlar, i Hiroshima. Båda regionala formerna illustreras med dokumenterade foton. Den tidigare generella fotoillustrationen bevarad.
- Dal tadka: separata kunskapsmål om metoden, varför fett sprider kryddaromer, slutlig smaksättning, betydelsen av dal och varför kryddor inte ska brännas. Tahdig: platsfrågans svar är en plats, inte en definition; nytt foto på potatisskivorna i grytbottnen.
- Cacio e pepe: ursprunglig forskningsartikel om stärkelse och proteinaggregation, konkret förebyggande mot ostklumpar. Rösti: fråga om bindning utan ägg, inte ännu en fråga om rivning. Aligot: arbeta in färsk tome i varmt mos.
- Gado-gado: kontrollera förekomst av terasi (räkpasta) om rätten ska vara vegetarisk. Tamales: avgränsar mexikansk majsdeg, förklarar ordet masa och visar skillnaden mellan guatemalanskt bananbladsomslag och majsblad. Mapo tofu: konkret sensorisk situation istället för påstående att ett foto visar pirrande smak; la doubanjiang som chilivariant av fermenterad bönpasta.
- Elva nya faktakällposter: Larousse (ajo, blanco), America's Test Kitchen (masa, harina, masarepa och nixtamalisering), Bartolucci m.fl. (Physics of Fluids, 2025, DOI 10.1063/5.0255841), Maangchi (dangmyeon), The Splendid Table (chelo), Washington Post (potatistahdig), schweiziska utrikesdepartementets rösti-häfte, Guatemalan Tamales (bananblad), The Woks of Life (doubanjiang), Institute of Culinary Education (khachapuri). Befintliga källkopplingar genomgångna; nya och osäkra påståenden riktat kontrollerade, inte en ny fullständig läsning av samtliga originalpublikationer.

## Bildstöd

Nio nya CC-fotografier av 25 genomgångna kandidater: färdig okonomiyaki från Osaka, tillagning i Hiroshima, ostfylld colombiansk arepa, imeretisk khachapuri, potatisskivor i tahdiggryta, kryddor i het olja (chaunk/tadka), majsbladsomslagna tamales i ångkokare, öppnad tamal de salsa verde samt Pixian doubanjiang. Samtliga slutliga 4:3-bilder visuellt kontrollerade. Två befintliga bilder återanvänds i nya frågekopplingar; tre kopplingar tas bort därför att bilderna inte visar mekanismen, ingrediensen eller den sensoriska egenskap som frågan testar. Inga tidigare bildfiler eller metadata tas bort eller ändras. Netto +6 bildstödda frågor.

Pommes Anna förblir textbaserad i detta delpass: två licensierade fotografier bedömdes som otillräckliga (ett otydligt slutresultat och ett lågupplöst foto). Bildstöd väljs för kunskapsvärde och inte för att nå en kvot. Källsida, upphovsperson, licens, ändringsnotis, original- och nedladdningsidentiteter samt beskärning dokumenterade. BY-SA bevaras för bearbetning. De bevarade ursprungliga bildfilerna är byteidentiska.

[Helbanksinventeringen](EDITORIAL-INVENTORY-5K7.json) visar 740 oillustrerade frågor, 169 automatiska prioritetssignaler för möjlig visuell nytta, ingen explicit bildreferens utan bild och ingen bokstavlig facittext i alttext enligt normaliseringen. En extrem längdsignal återstår (sabayon 03, utanför detta pass). Automatisk inventering är inte en redaktionell bedömning.

## Revisionsgrind

Bevarade fråge-, alternativ-, facit-, koncept- och käll-ID. Ändrade frågor och koncept får exakt +1 revision. Oförändrade poster får ingen ny revision. Ändrade frågor är inte automatiskt semantiskt ekvivalenta; ändrad konceptrevision kan också medföra repetition av tillhörande frågor. Särskilt arepa 03 och frågor som bytt kunskapsmål kräver konservativ hantering. Ingen aktivering eller ny APK. Ingen fysisk Androidverifiering eller oberoende gastronomisk expertgranskning.

## Verifiering

- Releasevalidering och föregående övergång: 0 fel, 0 varningar. Sju nya kärntester godkända: revisionsdisciplin, scope, licenser, tidigare bildbyteströmmar, proveniens, helbanksinventering, konservativ syntetisk replay av 250 tidigare svar och korrigerat arepafacit. Kontroll av 912 unika granskningsbeslut över 5K.1–7 och komplett individuell granskning av alla 245 kulturfrågor.
- TypeScript och JSON Schema (16 kandidater) godkända. Full kärnsvit: **262 godkända, 0 underkända**.
- Chromium offline: alla 58 reviderade frågor besvarade och återkopplingen jämförd mot banken; 17 bildstödda revisioner kontrollerade med bild och bildkredit efter svar. Test av hela banken, bildfilter, kulturfilter, originaltermer, biblioteksbilder, 320 px/150 % text och noll HTTP-anrop.
- Korrigerat ett befintligt CI-fel: tre dubbla jobbnycklar för Android som låg kring offlineförhandsvisningarna 5K.4–6. Alla webbförhandsvisningar ligger nu i web-and-core, och separat Android-jobb är bevarat. Web-jobbets tidsgräns ökad från 15 till 25 minuter när fler offlineprov tillkommer. YAML lokalt kontrollerad med unika jobbnycklar; ingen påstådd genomförd serverkörning.
- Nästa: 5K.8, samtliga 110 bageri- och konditorifrågor. Därefter 5K.9 (slutgrind). 912/1 022 (89,2 %) har granskats individuellt, 110 återstår. Prioriteringen efter 5L är fortsatt tillagningsmetoder, matens kemi samt fonder och såser.
