# 5K.2 – Redaktionell slutgranskning, pass 2: fonder och såser

**Datum:** 2026-12-30. **Status:** kandidat 0.9.2; 5K pågår. Aktiv Androidbank 0.3.0 och appversion 0.3.0-alpha.2 förblir oförändrade.

## Scope och resultat

| Område | Individuellt granskade | Reviderade | Bevarade | Bildstödda före → efter |
|---|---:|---:|---:|---:|
| Fonder och såser | 118 | 72 | 46 | 11 → 24 |
| Samlat 5K.1–2 | 255 | 130 | 125 | 36 → 62 |

Hela banken är fortsatt 1 022 frågor, 220 koncept, sju ämnesområden, 368 faktakällposter (+4), 171 unika bilder (+12): 169 CC-fotografier och två ursprungliga snittscheman. 216 av 1 022 frågor har bildstöd (21,1 %, +13). Den ID-baserade [granskningsloggen](EDITORIAL-AUDIT-5K2.json) anger individuella beslut och skäl för alla 118 frågor i scope samt ändrade fält, föregående och ny revision. Alla 904 frågor utanför detta pass är exakt oförändrade relativt 0.9.1, inklusive samtliga 137 frågor från 5K.1.

## Språkliga och pedagogiska ingrepp

- Korrigerade ett verkligt fel i fråga `question.hollandaise-04`: det tidigare nycklade svaret ”Den stabila emulsionen” besvarade inte frågan. Det är nu ”Emulsionen har brutits”; förklaringen beskriver att fettet samlas i ett eget lager. Bevarat facit-ID, ny frågerevision och explicit dokumenterad konservativ repetitionsgrind. **Detta är inte ett godkännande av gammal evidens.** Ingen historisk svarsrad ändras eller rättas retroaktivt.
- Förtydligade béchamelvalet genom att efterfråga den mjölkbaserade ostsåsen (velouté kan också berikas med ost). Skilde smörmontering, beurre manié och roux med konkreta handgrepp; förtydligade gradvis tillsats av olja, mjölredning och vad en skuren sås faktiskt ser ut som.
- Bytte den tredje mirepoixfrågan från ytterligare ingrediensigenkänning till praktiskt snittval efter koktid. Varianttyp ändrad från identification till application; samma fråga-ID/koncept och facit-ID men förändrat kunskapsprov och därmed explicit behov av ny evidens. Reviderade också beurre manié-mekanismen till varför fett hjälper till att fördela mjöl utan klumpar, så att den inte enbart upprepar stärkelsens gelatinisering.
- Förklarade termer där nyttan var konkret, bland annat beurre blanc (vitt smör), beurre manié (knådat smör), béarnaise (namnet syftar på Béarn; inget påstående om såsens uppfinningsort), sauce suprême (yppersta/högsta), sauce espagnole (spansk sås), salsa verde (grön sås) och napper (täcka med sås). Bevarade korrekta befintliga termförklaringar och undvek påhittad etymologi.
- Fyra riktade nya källposter: Duke University om mirepoix och snittstorlek efter koktid; Wageningen University & Research om droppackning och viskositet; Escoffiers historiska tomatsås (1907) och Larousse om béarnaise. Vid tveksamhet återkontrollerades även Gisslen *Professional Cooking* kap. 6, 9 och 22, Ricardo/Larousse om skedprovet, Académie du Goût om gribiche/Mornay, Escoffier om suprême, Tarragona Turisme/Food Network om romesco, Visit Genoa om pesto, Piemonteagri om salsa verde, BC:s lärobok om sabayon, Feel Good Foodie om toum och Soubise-källorna. Källkopplingarna för samtliga 118 lästes. Inte en oberoende ny rad-för-rad läsning av var och en av de 47 tidigare källposterna i scope.
- 13 konceptposter reviderade inom såsområdet för bibliotekstext, kompletterade källor eller nya bild-ID. Inga gamla bildposter, licenser, krediter eller byteströmmar ändrade. Tillfört explicit redaktionell regel om att varje facit måste vara ett faktiskt grammatiskt och semantiskt svar på frågan, inte bara ett nyckelord.

## Bildstöd

Tolv nya CC-foton är visuellt granskade före och efter 4:3-anpassning: mirepoix; ljus och mörk roux; grönsaksfond; béchamel; sparris med beurre blanc; hollandaise på eggs Benedict; vispad majonnäs; beurre manié i skål; sabayon med björnbär; romesco; fisk nappé med béchamel. Foto i den omarbetade beurre-noisette-frågan återanvänds från den befintliga banken: det visar just de brynta mjölkpartiklarna åtskilda från fettet. Frågor påstår inte att emulsionens mikroskopiska struktur eller exakta ingredienslista kan utläsas ur fotot. Foto av sås på sked visar inte nödvändigtvis skedens baksida eller ett draget streck; därför är skedprovet fortfarande en textfråga tills ett sådant tydligt och rättighetsklarerat foto finns.

Manifest med individuell upphovsperson, källsida, licens, ändringsbeskrivning, original- och nedladdningsidentitet samt kontrollsumma. BY-SA bevaras även för bearbetning. Mirepoixfotots tidigare retusch krediterar både originalfotograf och tidigare bearbetare.

[Helbanksinventeringen](EDITORIAL-INVENTORY-5K2.json) registrerar de 806 frågor som saknar bild, varav 207 får automatisk prioritetssignal för möjlig visuell nytta. Det är inte en redaktionell bildbedömning. Inga explicita bildreferenser saknar bild; ingen bokstavlig facittext i alttext enligt normaliseringen. Ett längdutslag i såsområdet bedöms rimligt: egennamnet Sabayon är naturligt kortare än franska namn som Crème pâtissière. Totalt 11 extrema längdsignaler i banken, varav tio utanför såsområdet.

## Versions- och migrationsgrind

Fråge-, alternativ-, facit-, koncept- och käll-ID bevarade. Oförändrade poster får ingen ny revision; reviderade frågor och koncept får exakt +1 revision. Ingen av de 72 reviderade frågorna har godkänts för automatisk semantisk ekvivalens i en framtida migrering. 33 av dem finns redan i 0.3.0; konceptrevisionerna kan också medföra repetitionsbehov för övriga frågor i berörda koncept. Det numeriska utfallet av konservativ repetition avgörs av 5L:s samlade historikanalys. Historiska events får inte skrivas om. Ingen ny APK eller fysisk Androidverifiering.

## Verifiering

- Releasevalidering och föregående övergång: 0 fel, 0 varningar. JSON Schema och TypeScript godkända. Full slutlig testkörning: **227 godkända, 0 underkända**. Sju nya kärntester verifierar scope, revisionsdisciplin, bevarande av befintliga bilder/licenser/ID, nya fotografiers proveniens, helbanksinventering, konservativ syntetisk replay av 250 tidigare svar och ett nytt svar samt den korrigerade facittexten.
- Chromium offline: alla 72 reviderade frågor besvarade och återkopplingen jämförd med bankens faktiska rationale; 19 bildstödda reviderade frågor öppnade med bildkrediter efter svar. Test av hela banken, bildfilter, såsområdets filter, originaltermer, biblioteksbilder, 320 px/150 % text och noll HTTP-anrop. Syntetiskt test är inte aktivering eller fysisk användartestning.

## Nästa

255/1 022 (25,0 % avrundat) har nu granskats individuellt i 5K, 767 återstår. 5K.3: matens kemi, 103 frågor. Se [granskningsplanen](EDITORIAL-PLAN-5K.md). Granskningen har gjorts av modellen, inte av en oberoende gastronom. Efter slutgranskning och aktivering i 5L prioriteras tillagningsmetoder, matens kemi samt fonder och såser i framtida kunskapsuppdateringar.
