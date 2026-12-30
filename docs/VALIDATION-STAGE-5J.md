# 5J – Åttonde kunskapsexpansionen

**Datum:** 2026-12-30. **Status:** Lokalt verifierad kandidat 0.9.0. Arbetsmålet på minst 1 000 frågor är nått. Aktiv Androidbank 0.3.0 och appversion 0.3.0-alpha.2 förblir oförändrade.

| Mått | 0.8.0 | 0.9.0 |
|---|---:|---:|
| Ämnesområden | 7 | 7 |
| Koncept | 196 | 220 |
| Frågor | 905 | 1 022 |
| Faktakällposter | 312 | 363 |
| Unika bilder | 129 | 150 |
| CC-fotografier | 127 | 148 |
| Bildstödda frågor | 156 | 190 |

## Innehåll

Fyra prepareringstekniker: ciseler, émincer, citruszest och bouquet garni. Två såskoncept: napper/skedprovet och sauce Soubise. En värmeteknik: fritering. Tre vetenskapliga koncept: proteaser i frukt, syrakoagulerad mjölk och värmeöverföring. Fem råvaror: kålrot, grönkål, schalottenlök, svarta bönor och risottoris. Sex matkulturkoncept: rösti, pommes Anna, aligot, gado-gado, tamales och mapo tofu. Tre bröd- och bakverkskoncept: challah, focaccia och Paris-Brest.

96 individuellt skrivna grundfrågor (fyra per koncept), 21 nya bildfrågor och 13 grundfrågor som får bildstöd. Minst tre frågor utan bild per nytt koncept och minst tre frågevarianter. Den redaktionella standarden tillämpas på nya frågor; originaltermer och originalskrift bevaras, med svenska betydelseförklaringar för ordfrågor. Regional variation skiljs från den klassiska formen. Fritering avser metod, inte säkerhetskritiska råd om temperatur, brand eller olja. Facitpositioner 30/29/29/29; svarslängdsdiagnostiken passerar. Det ersätter inte en sakkunnig redaktörs bedömning.

## Bilder

21 nya CC-fotografier från Wikimedia Commons. Varje fotografi granskat visuellt före och efter 4:3-bearbetning. Fotokrediterna innehåller källsida, upphovsperson, källfilens SHA-1, nedladdad fils och lokal bearbetnings SHA-256, ändringar och licens för den bearbetade bilden. BY-SA bevaras; ingen AI-genererad illustration. En bild på aligot visar den elastiska ostmassan tydligt och används för både mekanism och konsistens. Bilder visar även snitt, koagulerad mjölk och vassle, en öppnad tamal och focaccians gropar.

Bilder som inte visar exakt vilket recept eller process som användes beskrivs som exempel. Bilden av ostmassa och vassle fastställer inte koaguleringsmetod; Paris-Brest visar en avlång konditorivariant, inte den typiska ringformen; risfotot visar Arborio, inte ett försök som dokumenterar stärkelsens beteende. Tre koncept lämnas utan bild: napper (inget tillräckligt tydligt och rättighetskontrollerat skedprov), sauce Soubise (en generell vit sås identifierar inte såsen), pommes Anna (de tillgängliga fotona bedömdes antingen för små eller otillräckligt tydliga). Fotografier med avvikande eller oklar licens/attribuering valdes bort. 190 av 1 022 frågor har bildstöd (18,6 %); ambitionen om meningsfullt bildstöd till varje fråga kvarstår.

## Verifiering

- Releasevalidering och föregående övergång: 0 fel, 0 varningar. JSON Schema, TypeScript och hela lokala kärntestsviten: **214 godkända tester**, inklusive åtta för 5J.
- 0.8.0:s poster, facit-ID, revisioner, bildkrediter och bildbyteströmmar identiska i 0.9.0. Samtliga 148 fotografiers manifest och kontrollsummor samt 220 biblioteksbegrepp kontrollerade.
- Syntetisk intensivstudie: genomgång av alla 1 022 frågor och 30 ytterligare repetitionsfrågor utan dagskvot. Bevarad projektion för blandad studiehistorik 0.1.1/0.2.0/0.3.0/0.8.0. Strikt additiv migrering från 0.3.0 avvisas avsiktligt efter 5F.1/5F.2:s textrevisioner.
- Fristående HTML: 34 nya bildstödda frågor öppnade och besvarade offline i Chromium; licens/krediter och förklaringar efter svar, allbankfilter (1 022 frågor/190 bildstödda), bibliotek (220 begrepp), originaltermer, smal vy och förstorad text. Inga HTTP-anrop.

## Återstående

5K samlad redaktionell slutgranskning av alla 1 022 frågor och faktakällornas täckning. Prioritera naturlig svenska, direkta förklaringar, trovärdiga distraktorer, verklig variation och pedagogiskt motiverat bildstöd. Inga gamla poster ändrades i 5J. Ingen ny fysisk Androidacceptans, ny APK eller oberoende sakkunniggranskning; källgranskning garanterar inte att varje sakuppgift är felfri. Samlad aktivering och revisionstillpassad uppgradering i 5L först efter 5K.
