# Etapp 5F – fjärde kunskapsexpansionen

2026-12-29 · separat additiv kandidat 0.5.0. Aktiv Androidbank är alltjämt 0.3.0 i 0.3.0-alpha.2 (versionCode 9). Den reviderade planen ersätter den aktivering som ursprungligen låg i 5F med successiva expansionspaket och samlad aktivering i 5L.

| | Kandidat 0.4.0 | Kandidat 0.5.0 | Nya |
|---|---:|---:|---:|
| Koncept | 100 | 124 | 24 |
| Frågor | 442 | 554 | 112 |
| Faktakällor | 115 | 158 | 43 |
| Fotografier | 48 | 64 | 16 |
| Egna diagram | 2 | 2 | 0 |

## Innehåll

- Råvaror: aubergine, tomatillo, pak choi, belgisk endive (witloof/chicon), romanesco, edamame, bondböna och matkastanj.
- Regional gastronomi: ratatouille, shakshuka, gazpacho andaluz, tabbouleh, bibimbap, onigiri, idli och dosa.
- Livsmedelskemi: klorofyll, antocyaniner, capsaicin, nixtamalisering, agar och gelatin.
- Konditori: pâte brisée och pâte sablée.

96 nya textfrågor och 16 nya bildfrågor. Fyra textvarianter för varje nytt koncept, minst tre frågetyper, förklaringar efter svar och kopplade faktakällor. Svenska med originaltermer inklusive japanska, koreanska, kinesiska, arabiska, hebreiska, tamil, franska och spanska. Redaktionell genomgång av frågor, distraktorer, språk, regional variation, jämförelse mellan närliggande råvaror och tillagningsprinciper. Bildfrågorna för rätter innehåller vid behov gastronomisk kontext; kastanjefrågan handlar om den dokumenterade livsmedelsråvarans textur, aldrig artbestämning för okända nötter. Inga nya säkerhetskritiska instruktioner.

Exempel på källor: Purdue, Utah State University, Cornell, övriga universitets extensionmaterial; staden Nice, Turespaña, iHERITAGE, Korea.net, Japans jordbruksministerium, FAO, Open Education BCcampus och professionella konditorikällor. Fullständiga länkar och avgränsningar i [pack.json](../content/candidates/gastronomy-core-0.5.0/pack.json). Ingen självständig mänsklig fackgranskning eller empirisk svårighetskalibrering har utförts.

## Bildproveniens

16 nya Wikimedia Commons-fotografier, CC BY eller CC BY-SA. Alternativa motiv granskade före val, kontroll av upphovsangivelse, licens, original-/variantidentitet och faktisk visuell relevans. Bild med tveksam upphovsangivelse ersattes med ett annat dokumenterat shakshukafoto. Bearbetade till 1024 × 768 WebP med beskärning eller neutral marginal för att inte kapa relevant motiv. Källupplösningen varierar; en del bilder uppskalade, inga genererade foton. CC BY-SA-bearbetningar behåller respektive licens. Varje post i [foto- och licensmanifestet](../content/candidates/gastronomy-core-0.5.0/photo-credits.json) innehåller källa, upphovsperson, version, originalfilens SHA-1, nedladdad filvariant och SHA-256, bearbetning och slutfilens SHA-256. Tidigare 48 foton och två diagram är byte-identiska med föregående kandidat; tidigare fotokrediter är exakt oförändrade. Neutral alttext; motivförklaring och klickbar kredit efter svar.

## Verifiering

- Release-validator: 0 fel och 0 varningar, inklusive övergång från 0.4.0.
- Exakt additivt: gamla begrepp, frågor, ämnen, källposter, revisionsnummer, pensioneringar, bilder och fotokrediter oförändrade.
- Alla 124 koncept kan nås genom biblioteket. Alla 554 frågor har källor, förklaringar och svarsalternativ; de 112 nya korrekta svaren fördelas exakt 28/28/28/28. Ny korrekt svarstext är i genomsnitt 32,37 tecken mot distraktorernas 31,78; unikt längst i 30/112 och unikt kortast i 21/112. Detta är diagnostik, inte empirisk svårighetskalibrering.
- Syntetisk intensivträning besvarar alla 554 unika frågor, 124 koncept, 66 visuella poster och ytterligare 30 svar utan daglig kvot. Tidigare projektioner från blandad 0.1.1-, 0.2.0-, 0.3.0- och 0.4.0-historik lika före/efter replay. Skadad ny bild avvisas. Fortsatt scope-spärr: 0.5.0 öppnar inte befintlig 0.4.0-lagring utan migration (syntetiskt test; 0.4.0 har aldrig aktiverats).
- 178/178 lokala kärntester, oberoende JSON Schema och TypeScript utan fel. Aktiv Androidapp och motor är oförändrade.
- Fristående offlineförhandsvisning: 16/16 nya fotografier avkodade i quiz, facit och bildkredit först efter låst svar, 554 frågor/124 begrepp i hela katalogen, korrekt sökning på originaltermer, 320 px bredd och förstorad text, inga nätverksanrop eller JavaScript-fel. Förhandsvisningen är inte själva studiemotorn och sparar inte träningshistorik.
- Bygg förhandsvisning: `node scripts/build-bank-preview.mjs output.html 0.5.0`.

## Avgränsning och nästa steg

Endast kandidatbank, dokumentation och verifierings-/förhandsvisningskod; ingen ändring av aktiv Androidbank, appversion, studiealgoritm, runtimekod eller lokal databas. Ingen APK. 5G–5J utökar banken i steg mot minst 1 000 frågor; 5K samlar den slutliga redaktionella granskningen; 5L hanterar en samlad säker aktivering och Androiduppdatering. 5E:s ursprungliga plan för aktivering i 5F är därmed överspelad.
