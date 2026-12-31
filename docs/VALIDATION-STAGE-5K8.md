# 5K.8 – Redaktionell slutgranskning: bageri och konditori

Datum: 2026-12-31. Kandidat 0.9.8, bas 0.9.7. Den aktiva Androidbanken är oförändrad (0.3.0). Detta pass omfattar 24 koncept, från jäst till Paris-Brest. [Granskningsloggen](EDITORIAL-AUDIT-5K8.json) dokumenterar varje enskilt beslut.

| Mått | 0.9.7 | 0.9.8 |
|---|---:|---:|
| Frågor | 1 022 | 1 022 |
| Koncept | 220 | 220 |
| Faktakällposter | 421 | 437 |
| Unika bilder | 214 | 228 |
| CC-fotografier | 212 | 226 |
| Bildstödda frågor | 282 | 300 |
| Bildstödda bageri- och konditorifrågor | 23 | 41 |
| Individuellt granskade frågor i 5K | 912 | 1 022 |

## Redaktionellt resultat

51 frågor reviderade, 59 bevarade. Samtliga 110 lästa med alternativ, facit, återkoppling, källkoppling och eventuellt foto. 912 frågor utanför passet oförändrade. 19 koncept uppdaterade, tolv varianttyper ändrade. Sammanlagt 506 reviderade och 516 bevarade frågor i 5K.1–8.

- Jäsning: skiljer på gasproduktion och degens förmåga att hålla kvar gasen; konkret kalljäsningsfråga ersätter abstrakt facit. Visuell degvolym och bubblor illustrerar resultat, inte molekyler.
- Laminering, blindbakning och sablage: praktiska handgrepp, tydliga villkor och skillnad mellan olika traditionella sätt att göra mördeg. Förklaringar visar varför.
- Franska termer: skiljer bland annat pâte brisée, pâte sablée, pâte feuilletée, éclair, galette des rois, fève, praliné och crème mousseline åt; översättning där den bidrar till förståelsen. Vad angläs, konditorikräm och diplomatkräm är och hur gelatin förekommer.
- Avgränsning av receptvariation och försiktighet kring dolda föremål/kärnor i galette des rois respektive clafoutis.
- Sexton nya faktakällposter med riktad kontroll av nya och osäkra påståenden: King Arthur Baking, Le Cordon Bleu, Académie de Versailles, Collins, Larousse, Explore France, USP FCC, Valrhona, State of Michigan och Nigella. Befintliga källkopplingar genomgångna, inte en ny fullständig läsning av samtliga originalpublikationer.

## Bildstöd

14 nya CC-foton: jäst deg, gasbubblor i pizzadeg, vikt smördeg, crème anglaise, tillagning av bignè, blindbakat pajskal, Hokkaido-mjölkbröd, konditorikräm, flan pâtissier, tarte Tatin före gräddning, madeleinesmet i form, flätning av challah, färdiggräddad focaccia och Paris-Brest. Fyra befintliga bilder återanvänds i nya frågekopplingar. En gammal focacciakoppling ersätts: det nya fotot visar belagt färdiggräddat bröd, medan den ursprungliga källan inte fastställer gräddningsstadiet för bilden med gropar. Dess beskrivning förtydligas; byteström, upphovsperson, licens och proveniens är oförändrade. Mjölkbrödsfotot illustrerar brödtypen, men visar inte att just tangzhong har använts i receptet.

Slutliga 4:3-foton visuellt kontrollerade. Källsida, upphovsperson, licens, ändringsnotis, original- och nedladdningsidentiteter samt beskärning dokumenterade. BY-SA bevaras för bearbetning. Netto +18 bildstödda frågor. Alla tidigare bilder finns kvar och är byteidentiska.

[Helbanksinventeringen](EDITORIAL-INVENTORY-5K8.json): 722 oillustrerade frågor, 160 automatiska prioritetssignaler för möjlig visuell nytta, ingen explicit bildreferens utan bild och ingen bokstavlig facittext i alttext enligt normaliseringen. En extrem längdsignal (sabayon 03) återstår till slutgrinden. Bildstödsambitionen kvarstår på sikt; automatisk inventering är inte en redaktionell bedömning.

## Revisionsgrind

Bevarade fråge-, alternativ-, facit-, koncept- och käll-ID. Ändrade frågor och koncept får exakt +1 revision. Oförändrade poster får ingen ny revision. Ändrade frågor är inte automatiskt semantiskt ekvivalenta; ändrad konceptrevision kan också medföra repetition av tillhörande frågor. Ingen aktivering eller ny APK. Ingen fysisk Androidverifiering eller oberoende gastronomisk expertgranskning.

## Verifiering

- Releasevalidering och föregående övergång: 0 fel, 0 varningar. Sju nya kärntester godkända, med revisionsdisciplin, scope, licenser, tidigare bildbyteströmmar, proveniens, helbanksinventering och historikbevarande replay. Kontroll av alla 1 022 individuella granskningsbeslut.
- TypeScript och JSON Schema (17 kandidater) godkända. Full kärnsvit: **269 godkända, 0 underkända**.
- Chromium offline: alla 51 reviderade frågor besvarade och återkopplingen jämförd mot banken; 26 bildstödda revisioner kontrollerade med bild och bildkredit efter svar. Test av hela banken, områdesfilter, originaltermer, biblioteksbilder, 320 px/150 % text och noll HTTP-anrop.
- Nästa 5K.9: tvärgående överlapp och eventuell motstridighet, samtliga transitions, käll- och bildgrind samt revisionssammanställning inför 5L. En längdsignal kvar. Ingen serverkörning eller fysisk acceptans påstås.

Prioriteringen efter 5L är fortsatt tillagningsmetoder, matens kemi samt fonder och såser.
