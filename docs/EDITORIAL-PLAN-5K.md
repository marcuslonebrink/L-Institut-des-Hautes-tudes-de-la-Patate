# 5K – Samlad redaktionell slutgranskning

Utgångspunkt: 0.9.0, 1 022 frågor, 220 kunskapskoncept. Målet är en stringent, användbar och mänskligt skriven kunskapsbank före aktivering i 5L. Den befintliga Androidbanken aktiveras inte stegvis.

## Avgränsade granskningspass

| Pass | Kunskapsområden | Frågor i 0.9.0 | Status |
|---|---|---:|---|
| 5K.1 | Mise en place och knivteknik, tillagningsmetoder | 137 | Lokalt verifierad kandidat 0.9.1 |
| 5K.2 | Fonder och såser | 118 | Lokalt verifierad kandidat 0.9.2 |
| 5K.3 | Matens kemi | 103 | Lokalt verifierad kandidat 0.9.3 |
| 5K.4 | Råvarukunskap del 1 (t.o.m. concept.paneer) | 155 | Lokalt verifierad kandidat 0.9.4 |
| 5K.5 | Råvarukunskap del 2 (fr.o.m. concept.ricotta) | 154 | Lokalt verifierad kandidat 0.9.5 |
| 5K.6 | Smak och matkultur del 1 (t.o.m. concept.caponata) | 121 | Lokalt verifierad kandidat 0.9.6 |
| 5K.7 | Smak och matkultur del 2 (fr.o.m. concept.panzanella) | 124 | Lokalt verifierad kandidat 0.9.7 |
| 5K.8 | Bageri och konditori | 110 | Lokalt verifierad kandidat 0.9.8 |
| 5K.9 | Tvärgående slutkontroll, överlapp, käll- och bildgrind, revisionssammanställning inför 5L | Alla 1 022 | Lokalt verifierad kandidat 0.9.9 |

Inga artificiella mål för antal omskrivningar. Behåll fungerande frågor. För varje fråga: läs prompt, samtliga alternativ, facit, förklaring, källkoppling och eventuellt foto. Bedöm språket som en kunnig svensk matlagningslärare. Säkra att facit inte kräver gissning och att återkopplingen faktiskt lär ut kunskapsmålet. Översätt originalord där de testas; nytt faktapåstående, osäker term eller säkerhetskritisk detalj kräver riktad källkontroll. Ändringar i fråge- eller konceptrevisioner får inte användas som automatiskt tillstånd att migrera gammal evidens.

Varje pass lämnar en separat kandidat och en ID-baserad beslutslogg (behåll/revidera, fält, skäl, tidigare och ny revision). Bevarade post-ID, alternativa ID och facit-ID är nödvändiga men inte tillräckliga för semantisk ekvivalens. Vid 5L hanteras förändrat innehåll konservativt, utan omrättning eller omskrivning av historiska svar. Om ett verkligt felaktigt facit behöver korrigeras ska korrigeringen och migreringskonsekvensen dokumenteras särskilt.

Efter 5K.2: 255 unika individuellt granskade frågor (130 reviderade, 125 bevarade); 767 återstår. Ett ofullständigt facit i hollandaise har korrigerats med bevarat facit-ID men måste hanteras konservativt som ändrad text i 5L. Se [5K.2:s verifiering](VALIDATION-STAGE-5K2.md).

Efter 5K.3: 358 unika individuellt granskade frågor (201 reviderade, 157 bevarade); 664 återstår. Äggkrämsfacit förtydligat, fem varianttyper ändrade och åtta nya CC-foton. Samma konservativa migrationsgrind gäller. Se [5K.3:s verifiering](VALIDATION-STAGE-5K3.md).

Efter 5K.4: 513 unika individuellt granskade frågor (267 reviderade, 246 bevarade); 509 återstår. Tofu-facitet förtydligat, elva varianttyper ändrade, sju nya CC-foton och sex återanvända foton i nya frågekopplingar. Se [5K.4:s verifiering](VALIDATION-STAGE-5K4.md).

Efter 5K.5: 667 unika individuellt granskade frågor (334 reviderade, 333 bevarade); 355 återstår. Hela råvaruområdet (309 frågor) granskat. Rättat den inkonsekventa frågan om torkade svarta bönor och färdigkokta svarsalternativ; tretton varianttyper ändrade, nio nya CC-foton. Se [5K.5:s verifiering](VALIDATION-STAGE-5K5.md).

Efter 5K.6: 788 unika individuellt granskade frågor (397 reviderade, 391 bevarade); 234 återstår. Första 121 frågorna i smak och matkultur granskade, med korrigerat ofullständigt gnocchifacit, nio varianttypsändringar och tio nya CC-foton. Se [5K.6:s verifiering](VALIDATION-STAGE-5K6.md).

Efter 5K.7: 912 unika individuellt granskade frågor (455 reviderade, 457 bevarade); 110 återstår. Hela smak- och matkulturområdets 245 frågor granskat. Ofullständigt facit avseende masarepa och masa harina förtydligat, elva ändrade varianttyper och nio nya CC-foton. Se [5K.7:s verifiering](VALIDATION-STAGE-5K7.md).

Efter 5K.8: samtliga 1 022 unika individuellt granskade frågor (506 reviderade, 516 bevarade); inga återstående individuella granskningsbeslut. Hela bageri- och konditoriområdets 110 frågor granskade, tolv varianttyper ändrade och 14 nya CC-foton. Se [5K.8:s verifiering](VALIDATION-STAGE-5K8.md). Den tvärgående slutgrinden kvarstår: bland annat en längdsignal i sabayon 03, möjliga överlapp mellan områden och semantisk revisionssammanställning.

Efter 5K.9: 186 par bedömda (19 med differentierade kunskapsmål), ytterligare 20 frågor reviderade; totalt 513 unika frågor ändrade i 5K, 509 bevarade. Elva koncept uppdaterade och fyra nya källposter; de tidigare bilderna bevarade. Ingen kvarvarande längdsignal enligt inventeringen. Samtliga 20 snapshots och 19 övergångar verifierade. [Verifiering](VALIDATION-STAGE-5K9.md), [revisionsrapport](REVISION-REPORT-5K9.json). 5L är nästa grind; den befintliga motorn behöver konservativ repetition av 329 av 330 gamla frågor om de har besvarats. Explicit semantisk bedömning och revisionsmedveten migrering måste föregå aktivering.

## Bildinventering

Vid varje pass granskas befintliga foton i kontext och rättighetsmanifestet kontrolleras. Kandidater utan bild inventeras i en maskinläsbar lista; automatisk prioritet (ordträffar eller identifieringsvariant) är inte ett redaktionellt godkännande. Börja med frågor om former, förberedelser, värmeöverföring, skikt, konsistens och synliga resultat. Använd reala CC-fotografier av belagda motiv, licens och upphovsperson. Befintliga originaldiagram kan användas där formen är tydligare än på ett foto; använd endast en tydlig och meningsfull bild. Bevara fristående textvarianter. Inget krav på kosmetisk full täckning i 5K. Bilder som inte bevisar tillagningsmetod, exakt sort eller mätning ska inte användas som sådant bevis.

## Innehållsprioritering efter 5L

Beslut 2026-12-30: framtida kunskapsuppdateringar ska i synnerhet stärka **tillagningsmetoder, matens kemi samt fonder och såser**, med praktiska frågor, felsökning av tillagning och sammanhang mellan teknik och resultat. Bakgrunden är att råvaror och matkultur tillsammans står för 54,2 % av 0.9.0, medan den praktiska kökskompetensen är huvudsyftet. Fördelningen ska inte göras mekaniskt jämn; prioritera verkliga förkunskapsluckor, kunskapsvärde och bra frågor framför en procentkvot. Granskningen i 5K går före expansion.

## Grind före aktivering

5K.9 ska kunna redovisa exakt 1 022 individuella granskningsbeslut över alla pass, även om en fråga behållits. Kontrollera alla kandidaters transitions, att varje koncept och källa är nåbar, att ingen fråga blir tvetydig genom korsvisa variationer, och att varje bild har kvar korrekt licens, attribution och neutral alttext. Dubbletter av källadresser bedöms i sitt sammanhang; stabila käll-ID får inte raderas för en kosmetisk deduplicering. Kör full kärnsvit och offlineförhandsvisning. Ingen samlad aktivering utan 5L:s särskilda migrerings- och enhetsacceptans.
