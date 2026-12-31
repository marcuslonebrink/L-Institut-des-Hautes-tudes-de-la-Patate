# 5L.1 – Individuell evidensbedömning före samlad aktivering

Datum: 2026-12-31. Aktiv Androidbank 0.3.0. Slutgranskad men ännu inte aktiverad kandidat 0.9.9: 1 022 frågor, 220 koncept, 300 bildstödda frågor och 228 unika bilder.

## Syfte

Varken ett gemensamt fråge-ID, ett gemensamt facit-ID eller ett ändrat revisionsnummer är i sig en tillförlitlig signal om samma kunskap testas. Vi måste undvika både att kasta bort relevant studiearbete och att tillgodoräkna tidigare svar för frågor som nu testar ett annat delmål.

De tre faktiskt aktiverade bankerna 0.1.1, 0.2.0 och 0.3.0 innehåller exakt additiva, oförändrade prefix av frågor, koncept, ämnen, käll- och bildposter. Detta har kontrollerats strukturellt samt genom de låsta snapshot-fingeravtrycken och bildvalideringen. Därmed täcker en separat bedömning av var och en av de 330 historiska frågorna exakt 610 versions-/frågekombinationer och bedömningen av 76 koncept täcker 148 versions-/konceptkombinationer. De mellanliggande 0.4.0–0.9.8 är inte installerade bankversioner och ingår inte i tillståndslistan.

## Redaktionell beslutsregel

- **exact**: oförändrat fråge- och konceptrevisionspar och identiska poster. Dagens motor kan redan bevara detta.
- **carry**: samma efterfrågade kunskap, samma väsentliga korrekta betydelse, samma varianttyp och alternativ-ID; ändrad men godtagbart jämförbar formulering, återkoppling, illustrativ bild eller distraktor. Gamla svar får vara kandidatgrund för **fortsatt** repetition/evidens i 5L.2. Gamla fel ska förbli fel. Inga nya svar, bemästringar eller förtjänster skapas.
- **repeat**: nytt eller omvänt kunskapskrav, annan varianttyp, mer direkt visuellt test där gamla textledtrådar kunde räcka, väsentligt närmare distraktorer, eller annan tydlig osäkerhet om likvärdigheten. Gammal händelse bevaras men certifierar inte den nya frågan. Frågan ska åter bli aktuell för repetition om den har historiska svar; annars är den fortfarande obesvarad.

Samtliga gamla/nya prompts, korrekta alternativ, ändrade distraktorer, återkopplingar, varianttyper och bildreferenser jämfördes; konceptens egna lärandemål och ändrade förklaringar/förkunskapslänkar bedömdes separat. Illustrationer som bara skildrar redan beskriven råvara, metod eller konsistens gör inte automatiskt att gammal evidens underkänns. Nya krav är däremot inte ekvivalenta bara för att ett foto eller begrepp är gemensamt. Om ett foto som utgjorde det gamla testet ändrades skulle frågan behöva upprepas; samtliga tidigare fotograferade/illustrerade motiv i det historiska frågeurvalet är oförändrade.

Ingen konceptrevision tillåts globalt: varje koncept får beslutet `question-by-question-only`. Samtliga 76 lärandemål är oförändrade; förklaringar kan innehålla ny kunskap (exempelvis kyljäsning, rotsellerins anatomi, fänkålens bladbaser eller silkestofu). Endast bedömda fråge-ID får överföra sina gamla observationer. Ingen av de 330 historiska frågorna är säkerhetskritisk; detta underlag är inte en generell policy för att föra över evidens för säkerhetskritiska frågor.

## Resultat

| Installerad bank | Historiska frågor | Exakt | Ekvivalent (ändrad revision) | Kräver nytt svar | Nya frågor i 0.9.9 |
|---|---:|---:|---:|---:|---:|
| 0.1.1 | 62 | 0 | 56 | 6 | 960 |
| 0.2.0 | 218 | 0 | 185 | 33 | 804 |
| 0.3.0 | 330 | 1 | 263 | 66 | 692 |

För en **syntetisk** historik där var och en av de 330 frågorna har besvarats finns alltså som mest 264 frågor vars faktiska svar och schematillstånd kan användas, 66 frågor som behöver ett nytt svar och 692 helt nya frågor. Att 264 är berättigade innebär inte att de är bemästrade, att de svarats rätt, eller att deras repetitionsdatum ligger i framtiden. En verklig användare kan ha besvarat färre, ha flera försök per fråga, och ha många tidigare fel eller förfallna frågor. Ingen verklig användardatabas har lästs.

### Exempel på beslut

| Fråga | Bedömning | Varför |
|---|---|---|
| Knölfänkålens ljusa del (fankal-04) | carry | Förtjockade bladbaser; längdsnittet konkretiserar samma anatomiska fråga. |
| Kålrabbins runda del (kohlrabi-01) | carry | Samma stam kontra rot, blad eller blomma. Foto stödjer det svar som redan efterfrågades. |
| Kyljäsning (jast-03) | repeat | Tidigare skildes gasbildning från glutenutveckling; nu testas påverkan av kyla på jästaktivitet. |
| Tofutyp till dessert (tofu-04) | repeat | Tidigare val av fast tofu för skärbar struktur; nu val av silkestofu för slät kräm. |
| Majonnäs (mayonnaise-02) | repeat | Äggulans funktion ersatt av praktisk räddning av skuren sås. |
| Quinoa på foto (quinoa-05) | repeat | Tidigare gav prompten den andinska regionen; nu testas mer visuell igenkänning. |
| Couscous kulturarv (couscous-02) | exact | Exakt samma fråge- och konceptrevision. |

## Låst beslutsmanifest och verifiering

[EVIDENCE-DECISIONS-5L1.json](EVIDENCE-DECISIONS-5L1.json) innehåller 330 individuella frågebeslut och 76 konceptbedömningar med skäl och förändrade fält, **både gamla och nya fråge-/konceptrevisioner**, varianttyp, korrekt alternativ-ID, eventuella bild-ID/revision/filhash samt exakt tillåten lista av källversioner. Manifestet innehåller dessutom SHA-256 för alla fyra pack.json-filer och verifierbara antal. Manifestets egna byte låses separat i [verifieraren](../scripts/verify-evidence-manifest.ts). Datat kan inte omtolkas utifrån enbart semver eller bara ett facit-ID. Det går inte heller att ändra ett enstaka redaktionellt beslut utan att den separata hashgrinden underkänner underlaget. Detta är integritetskontroll inom ett betrott versionshanterat distributionsunderlag, inte en digital signatur från en oberoende granskare.

Kör `node scripts/verify-evidence-manifest.ts` från projektroten. Testfil: [evidence-stage-5l1.test.ts](../tests/evidence-stage-5l1.test.ts).

Sex riktade testfall kontrollerar täckning/fotofiler, konkreta semantiska undantag, manipulerade beslut, dubletter/saknade poster, fel revisioner/varianter/snapshot/versioner/felformade sammanfattningar samt blandad syntetisk svarshistorik. Deltestet för blandhistorik visar att den nuvarande motorn även fortsatt enbart bevarar exakt revision. Det simulerar inte färdig migrationsmotor. Full kärnsvit: **281 godkända, 0 underkända**. TypeScript: godkänd. Den riktade verifieraren godkände samtliga fyra innehållssnapshots inklusive faktiska bildfiler. Ingen ny browser- eller Androidkörning krävs för ett rent offline granskningsunderlag; runtime är oförändrad.

## 5L.2 – Implementationskontrakt (måste genomföras före aktivering)

1. **Betrodda, enskilda scopes:** bygget ska binda de exakt godkända snapshots och manifestets pin. Slutbanken måste valideras tillsammans med dess bildfiler. Historiska scope-versioner får bara vara 0.1.1, 0.2.0, 0.3.0 (samt 0.9.9 för nya post-uppgraderingssvar); andra kandidater ska inte accepteras. Kontrollera varje ursprunglig händelse mot exakt rätt källbank, inklusive fråga, koncept, revisionspar, variant, alternativordning, valt alternativ och korrekthet. Ingen historisk revidering eller omrättning.
2. **Två logiska lager, inte dubbla event:** äkta händelser och deras ursprungliga `previousSchedule`/`nextSchedule` verifieras i den historiska kontexten. Härled aktuell projektion från tillåtna mappningar vid uppgraderingsgränsen. För `exact`/`carry` behåll originalets senast giltiga schematillstånd, förfallodatum, fel och tids-/frågeoberoende observationsvillkor. Tidigare fel i sådana rader ska inte räknas om eller försvinna ur den effektiva planen. För `repeat` behåll faktisk tidigare historik men inte aktuell schemauppskattning/positiv evidens; för tidigare svar ska frågan vara revision-review. Tidigare fel på ändrade frågor visas som historik och ger anledning till repetition, inte som en omrättning av nya frågan.
3. **Ingen automatisk bemästring:** evidens får endast komma från faktiska svar på tillåtna frågor. Varje oberoende fördröjd observation räknas enligt befintliga regler och ska förbli knuten till sitt äkta event-ID, tidpunkt och fråge-ID; samma svar får aldrig räknas två gånger över scopes. Inkludera även gamla fel där `carry` gäller och missa inte en senare felhändelse som upphäver tidigare evidens. Ett äldre svar på en `repeat`-rad får aldrig ge aktuell positiv evidens; ett nytt svar måste kunna återupprätta sådan evidens. Ingen ny fråga markeras studerad. Pröva uttryckligen hur ändrade delmål och gamla fel påverkar konceptklassificering så att kvarstående prioriterad repetition inte döljs av en hög klassificering.
4. **Svar efter uppgraderingen:** ny händelse använder den nya bankens riktiga revisionspar och ett `previousSchedule` från den effektivt härledda planen (eller tomt för en fråga utan överförd plan). Vid senare replay måste både den ursprungliga loggen och denna revisionsgräns reproduceras deterministiskt. Förbjud gamla svar efter att en ny scope-händelse registrerats. Förhindra dubbel överföring vid omstart, direktuppgradering eller tidigare stegvis 0.1.1 → 0.2.0 → 0.3.0.
5. **Transaktion och bakåtkompatibilitet:** återanvänd atomär CAS/fingeravtrycksgrind för databasens head och råa händelser; atomärt byte av scope först efter lyckad full kontroll. Bevara samtliga databasrader och revisionsmetadata; vid fel ska ursprungligt scope och logg stå kvar, aldrig nollställas. Kontrollera återöppning, samtidiga svar och avbruten transaktion. Lägg inte till ny generisk semver-acceptans. Testa äldre APK, backup/export och återställning.
6. **Acceptans:** verifiera all-correct/all-wrong/blandade/historiskt fördröjda svar, flera försök och flera scopes, korrekt due-kö, nya frågor och oförändrad obegränsad studietakt; testa avvikande facit, saknade assets, felaktiga options, okänt ID, trasiga revisionspar, syftesändrade frågor, rollback och ny historik efter uppgradering. Androidinstrumentering och verklig uppgradering från tidigare builds ska bevara rå logg; dokumentera projektionsskillnader separat.

## Avgränsning

Detta är en AI-redaktionell jämförbarhetsbedömning, inte en empirisk studie av frågors svårighetsgrad eller psykometrisk ekvivalens. Regeln är medvetet konservativ där ny text, svarsalternativ eller bild kan ändra vad frågan faktiskt mäter; vissa av de 66 frågorna hade kunnat visa sig lika svåra vid en empirisk prövning. Inget har ändrats i själva kunskapsbanken, repetitionsmotorns runtime, användarens data eller Androidversionen. Ingen ny APK i 5L.1. 5L.2 gäller implementation och automatiserad uppgraderingsgrind; därefter 5L.3 releasekandidat, signering och fysisk Androidacceptans.
