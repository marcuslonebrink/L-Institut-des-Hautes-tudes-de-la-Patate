# Redaktionell kvalitetsgrind 3C — pilot 0.1.1

Datum 2026-12-28 · föregångare `pack.gastronomy-core 0.1.0` i Git-historiken.

Detta är en ny AI-redaktionell sak-, käll- och uppgiftsgranskning av alla 20 koncept och 62 fyralternativsfrågor, inklusive de båda originalillustrationerna. Det är inte en oberoende granskning av kock eller livsmedelsvetare, inte ett användarpilottest och inte en empirisk testanalys.

## Resultat

| Mätning | 0.1.0 | 0.1.1 |
|---|---:|---:|
| Koncept | 20 | 20 |
| Frågor | 62 | 62 |
| Källor | 16 | 19 |
| Illustrationer | 2 | 2 |
| Rätt alternativ ensamt längst (antal tecken) | 28 | 9 |
| Rätt alternativ ensamt kortast (antal tecken) | 8 | 13 |
| Alternativ blandas | 62 | 62 |
| Rätt svar ursprunglig position a/b/c/d | 16/16/15/15 | 16/16/15/15 |

Reviderade frågeposter: 48, varav 38 ändrade svarsalternativ (övriga käll-/textrevisioner). Åtta konceptposter reviderade genom källuppdatering. Inga ändrade koncept- eller fråge-ID:n, rätt-alternativ-ID:n, lärandemål eller bildbytes. Två otillgängliga källor är pensionerade; deras ID:n återanvänds aldrig. Fem nya källor. Innehållsversionen höjd till 0.1.1, ändrade poster höjda exakt en revision. Båda snapshoterna och övergången validerade med noll fel/varningar. Frågor och svar är egna svenska formuleringar, inte översatta källcitat.

Längdmåttet är endast en screening av systematiska yttre ledtrådar. Det verifierar inte svårighetsgrad eller validitet. Många frågor är medvetet grundläggande; distraktorer bör senare pilottestas för diskrimination, attraktivitet och möjliga alternativa tolkningar. Utvärdera verklig kunskapsöverföring i nya varianter, inte enbart andel rätt.

## Sakgranskning per område

| Koncept / frågefamiljer | Granskad sakgrund och redaktionellt resultat |
|---|---|
| Mise en place, julienne, brunoise (11 frågor) | [MICHELIN Guide](https://guide.michelin.com/en/article/dining-in/kitchen-language-what-are-the-different-knife-cuts) och [Escoffier School](https://www.escoffier.edu/blog/value-of-culinary-education/why-study-at-a-french-culinary-institute/): förberedelse, jämn tillagning, tunn stav respektive fin kub. Mått varierar — inga millimeterfrågor. Båda illustrationerna visar den efterfrågade geometrin, utan skalpåstående eller läckt facit i alt-text. Förenklade distraktorer om form och tillagning skärpta. |
| Sautering, pochering, ångkokning, bräsering, blanchering (15 frågor) | [Pearson, Utah CTE, strand 5](https://www.pearson.com/content/dam/global-store/en-us/schools/states/Utah/CulinaryArts.pdf) anger även blanchering på PDF-sida 7; [Academy of Nutrition and Dietetics](https://www.eatright.org/food/food-preparation/cooking-tips/culinary-lingo) stöder de fuktiga/torra metoderna. Ny [Gisslen, sautering](https://resources.escoffier.edu/textbooks/gisslen/professional_cooking_15.pdf#page=16) för pannbelastning och värmeåterhämtning samt [NCHFP, blanchering](https://nchfp.uga.edu/how/freeze/freeze-generalinformation/blanching-vegetables/) för snabb kylning. Ingen tid-/temperaturbaserad matsäkerhetsrekommendation. Ångfrågan begränsad till vanlig ångkokning vid atmosfärstryck. Distraktorer uttrycker i första hand andra verkliga tekniker eller begripliga feluppfattningar. |
| Mirepoix, roux, fond, reduktion (12 frågor) | [Escoffier School, fransk terminologi](https://www.escoffier.edu/blog/value-of-culinary-education/why-study-at-a-french-culinary-institute/), [Gisslen, kap. 9](https://resources.escoffier.edu/textbooks/gisslen/professional_cooking_09.pdf) och ny [Escoffier School, stocks](https://www.escoffier.edu/blog/recipes/culinary-stocks-explained/) bekräftar aromatisk bas, rostning av råvaror, ljus/mörk fond, roux, béchamel. Béchamelfrågans nya förklaring skiljer roux från beurre manié och slurry. [The Kitchn](https://www.thekitchn.com/3-ways-to-know-when-your-sauce-has-reduced-226380) och Gisslen: avdunstning; fördubbling bara när ämnets mängd bevaras och volymen halveras. ISBE-PDF:n kunde inte öppnas i kontrollen; pensionerad och ersatt med identifierbar källa. |
| Emulsion, stärkelsegelatinisering, Maillard, karamellisering, gluten (15 frågor) | [Mississippi State Extension](https://cto.extension.msstate.edu/publications/experiments-food-science-laboratory-manual-volume-2) majonnäs/lecitin, [BCcampus Thickening Agents](https://opentextbc.ca/ingredients/chapter/types-of-thickening-agents/) och [Flour in Baking](https://opentextbc.ca/ingredients/chapter/flour-in-baking/) stärkelsesvällning i vatten och hydratiserade veteproteiner. [El Hosry et al. 2025, Foods](https://pubmed.ncbi.nlm.nih.gov/40509409/) stärker Maillardens reaktionsgrupper och beroende av temperatur, tid och vattenaktivitet. [Kansas State Extension](https://www.k-state.edu/news/wild-west-district/articles/2022/08/the-maillard-reaction.html) används för kulinarisk bryning, inte ett absolut temperaturtröskelvärde. [Exploratorium](https://annex.exploratorium.edu/cooking/candy/caramels-story.html) skiljer sockerreaktioner från bryning där aminogrupper deltar. Påståenden om att vatten förvandlas till fett och liknande lätt avfärdade alternativ har ersatts; jämför i stället faktiska fysikaliska och kemiska mekanismer. |
| Potatisstruktur (3 frågor) | [Potatoes USA, The Perfect Potato](https://potatoesusa.com/wp-content/uploads/Foodservice-Guide-to-Fresh-Potatoes.pdf), s. 11–12: mjölig potatis tenderar att falla sönder, fast håller form. Det gäller tillagningskonsistens och sortvariation, inte skalets färg, absolut stärkelsehalt eller hälsopåståenden. Källans titel korrigerad. |
| Umami och dashi (6 frågor) | [MAFF, Dashi & Umami](https://www.maff.go.jp/e/policies/market/washoku-world-challenge/en/learning_03.html) för kombu, katsuobushi och synergi. [Diepeveen et al. 2022, Journal of Food Science](https://pubmed.ncbi.nlm.nih.gov/35301715/) är ny källa för fem grundsmaker och glutamat/nukleotider; ersätter CUP-intervjun som inte gick att öppna. [MAFF, The Washoku Way, s. 38–39](https://www.maff.go.jp/j/shokusan/gaisyoku/pamphlet/pdf/washoku_english.pdf) för kombu, bonito, torkad shiitake. Källans faktiska titel korrigerad; den används **inte** för dess missvisande smakkategorisering. Dashi-frågan preciserar just kombu-katsuobushi-dashi eftersom andra kombinationer också kan ge äkta dashi. |

## Versions- och distributionsgrind

Den gamla snapshoten finns i commit [1dcc3c3](https://github.com/marcuslonebrink/L-Institut-des-Hautes-tudes-de-la-Patate/blob/1dcc3c385e6fc13c318968b535df80befceff6b2/content/packs/gastronomy-core/pack.json). Båda illustrationerna är egenproducerade schematiska geometriska illustrationer; inga källbilder, externa typsnitt, käll-PDF:er eller kopior ingår.

Ingen användar-APK har distribuerats i 3A/3B. Den utvecklingsversion som använder 0.1.1 får därmed ny scope och installeras i en ny syntetisk testmiljö. En befintlig 0.1.0-databas vägras fortfarande säkert; den nollställs inte. Innehållsbyte på en verklig användarinstallation kräver uttrycklig verifierad migration, inte en reset. Den första distribuerade testversionen ska inte ändra scope utan en sådan process. Licens för innehåll och kod samt oberoende sakgranskning kvarstår som tydliga grindar. Inga säkerhetskritiska hygien-/temperaturfrågor har lagts till.
