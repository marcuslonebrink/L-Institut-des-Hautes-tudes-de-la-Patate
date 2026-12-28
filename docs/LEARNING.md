# Pedagogisk modell och repetition

Revision 0.4. Pedagogisk modell; en första baslinje är implementerad och tekniskt testad i 2B. Se [exakta motorregler](STUDY-ENGINE-v1.md) och [verifiering](VALIDATION-STAGE-2B.md). Inlärningseffekten är ännu inte validerad. [2D-simuleringen](VALIDATION-STAGE-2D.md) skiljer explicit på tekniska observationer och faktisk överföring.

## Forskningsgrund

- Övning genom kunskapsåterkallning och utspridd träning har god evidens över flera studerade lärandesituationer: Dunlosky et al. (2013), [översiktsartikel](https://doi.org/10.1177/1529100612453266).
- Butler (2010), [experimentell studie](https://pubmed.ncbi.nlm.nih.gov/20804289/), fann förbättrad retention och överföring efter upprepad testning jämfört med upprepad läsning i de undersökta uppgifterna. Detta motiverar variantfrågor; det bevisar inte appens effekt i matlagning.
- Butler & Roediger (2008), [studie om återkoppling efter flervalsprov](https://pubmed.ncbi.nlm.nih.gov/18491500/), visar varför återkoppling krävs även för flervalsfrågor: felaktiga alternativ kan annars läras in.
- Butler, Karpicke & Roediger (2008), [studie om låg tilltro till korrekta svar](https://pubmed.ncbi.nlm.nih.gov/18605878/), motiverar att korrekt återkoppling inte hoppas över.

Forskningen är en grund för designvalen, inte evidens för att vår implementation eller en viss algoritm redan är effektiv.

## Lärandets enhet: koncept

Ett koncept motsvarar ett avgränsat kunskapsmål, exempelvis att känna igen och förstå en emulsion. Det har flera frågevarianter som testar olika aspekter: begrepp, mekanism, identifiering eller tillämpning. En variant är en observation av kunskapen, inte hela kunskapen.

En fyralternativsfråga har en nominell chansnivå på 25 % om alternativen är lika sannolika vid slumpval. Verkliga gissningar kan vara bättre än slumpen (t.ex. genom uteslutning). Ett rätt svar efter en exponering ska därför inte betraktas som säker kunskap.

## Schemaläggning v0.1: transparent baslinje

Första motorn ska vara deterministisk, enkel att granska och testbar med syntetiska studier. Väljs före en mer avancerad probabilistisk algoritm. Resultatet är en heuristik, inte ett kalibrerat minnestest. Modellversion och råhistorik sparas så att scheduler kan ersättas.

1. Varje fråga får individuellt repetitionstillstånd (aldrig studerad, inlärning, repetition, återinlärning), antal försök, senaste svar, intervall och nästa förfall.
2. Separat konceptstatus aggregerar evidens från olika frågor och olika studiedagar. Ett koncept kan vara prioriterat även om en enskild variant nyligen besvarades korrekt.
3. Felaktigt svar ska ge förklarande återkoppling, kortare nästa intervall, och om möjligt en senare alternativ variant som prövar missuppfattningen.
4. Upprepad korrekthet efter längre tidsintervall möjliggör glesare repetition. Samsessionsträff och samma fråga räknas inte som oberoende bevis på begripen kunskap.
5. Minst två olika självständiga varianter, över minst två studiedagar, krävs innan koncept kan klassas som befäst i baslinjen; det senast kvalificerande fördröjda testet måste vara korrekt. Ett senare fel kan återföra allt till behöver övas. 2B har fastställt en första tröskel: minst 24 verkliga timmar sedan föregående konceptexponering för kvalificerande fördröjd observation; nytt fel nollställer aktuell oberoende evidens.
6. En kort nyinlärningsrepetition kan ske senare i samma pass om kön medger det. En sådan rättning höjer inte i sig konceptet till befäst.
7. Förfallna frågor prioriteras; sessionen undviker täta konceptdubbletter. I obegränsat läge studeras förfallna frågor före nya koncept; en kvalificerande återhämtningsvariant kan tillfälligt få samma konceptprioritet men får inte skapa en oändlig prioriterad kedja efter fel på tidiga upprepningar. Frivilligt begränsade pass kan prioritera bort nya koncept när kön fyller passet. Appen ska tåla att användaren missar många dagar.
8. Ingen negativ poäng, livestraff eller missvisande visning av procentsannolikhet. Svarstid kan registreras men används inte ensam i modellens v0.1.
9. Frivillig rapport om att ett korrekt svar var en gissning kan provas senare. Version 0.1 kräver inte extra skattning per fråga; det skulle skapa friktion.

## Studera så länge du vill

Inget dagstak, passmål eller nykonceptstak är förvalt. När förfallna och normala uppföljningsfrågor samt nya koncept inte är valbara får användaren fortsätta med extra varianter och sedan tidigare sedda frågor. Den korta spärren mellan konceptexponeringar gäller även vid extraövning. Ett rätt svar på en extraövning före förfall kan inte höja frågans repetitionsnivå; en ny variant samma dag skapar inte ett nytt oberoende konceptbevis. Ett fel är fortsatt relevant evidens och schemat reagerar. Intensivstudier kan bygga upp en större framtida repetitionskö och täta exponeringar nära förfall kan fördröja oberoende bekräftelse; visa därför kön och kunskapsstatus separat från antalet svar. I 2D fick en syntetisk profil med 19 200 korrekta svar i täta dagliga pass ingen befäst klassificering, medan samma svarsförmåga med 48 timmars startavstånd gav 20/20. Att öva extra är inte fel; de oberoende bevisen är bara ännu otillgängliga. Visa träningsaktivitet, möjlig nästa oberoende kontroll och status separat, utan påtvingade stopp.

## Konceptstatus (visuell etikett, inte betyg)

- **Nytt:** inget självständigt svar.
- **Under inlärning:** tidig eller begränsad evidens.
- **Behöver övas:** aktuell felrespons, otillräcklig variation eller annan uppföljningssignal.
- **Befäst (i frågebanken):** uppfyller i modellen kriterierna ovan; status kan ändras efter ny observation. Observera att 2D:s syntetiska frågememorerare klarade 95,6 % av tidigare sedda frågor men 28,6 % av första osedda uppföljningsvarianterna och ändå slutade med 14/20 befästa koncept enligt modellen. Etiketten får därför inte tolkas som verifierad praktisk kompetens. 2E gör etiketten viktigare genom att skilja den från faktisk kontrollstatistik; se nedan.

Indikatorer för enskilda områden måste visa hur många koncept som faktiskt har studerats. Kunskapsnivå får inte definieras av antalet klick eller avklarade frågor.

## Alternativ: FSRS

[Anki beskriver FSRS](https://docs.ankiweb.net/deck-options.html#fsrs) som en modell med uppskattad minnesstabilitet och schemaläggning utifrån önskad retention. Modellen är en kandidat senare, men appens fyralternativsdata och konceptkoppling skiljer sig från vanliga självskattade flashcards. Att direkt mappa rätt/fel till en FSRS-skala utan kalibrering riskerar att ge för optimistiska intervall.

Behåll rå review-historik, versionsnummer och ett abstrakt scheduler-gränssnitt. Jämför först med en enkel baslinje, var noga med antaganden om gissningar och utvärdera framtida modeller mot faktiskt återkallande.

## Test- och utvärderingsplan för etapp 2

- Ny fråga med rätt/fel; tidsmellanrum; sena svar; flera självständiga varianter; avbrutna pass.
- Knappdubbeltryck och event-ID; invariant att nästa förfall aldrig försvinner för aktiv fråga; ingen tyst historikförlust.
- Syntetiska profiler: stabil kunskap, ofta fel, periodvis osäker, frånvaro i flera veckor, nya koncept efter stor kö.
- Kvalitativ pilot: pröva ny variant, fördröjd uppföljning och praktiska uppgifter som inte är ordagrant lika frågan. Ge möjlighet till återkoppling på felaktig eller tvetydig fråga.
- Ett senare fälttest kan uppskatta faktisk retention, missklassificering efter gissningar och upplevd studiebörda. En simulerad profil bevisar inte en människas inlärning.


## Frivillig kunskapskontroll (2E)

Fri träning förblir obegränsad. En separat kontroll kan väljas när ett aktuellt koncept tidigare har besvarats och minst 24 verkliga timmar gått sedan senaste registrerade svaret på konceptet samt studiedagen har ändrats. Kontrollen väljer endast fråge-ID:n som aldrig har besvarats. Efter ett svar behövs nytt tidsavstånd för nästa kontroll på samma koncept. Den korta spärren i fria träningspass är inte en kvot.

Visa **Befäst i frågebanken**, antal svar och förfall separat från **Första fördröjda svar: x av y korrekta**. Den sista kvantiteten räknas vid replay på aktuella revisioner och omfattar också kvalificerande fria träningssvar: första registrerade svar på fråge-ID:t, efter tidigare aktuell konceptexponering och ≥24 h räknat vid presentation, inte efter att användaren väntat på svarsskärmen. Fel räknas också. Visa antal observationer; 0/0 är frånvaro av observation, inte 0 % skicklighet. Kontroller får ändra schemat precis som övriga svar.

Kontrollen har ingen reserverad bank i 2E: tidigare visning utan svar registreras inte, alla varianter är öppna för fri träning och kan ta slut. Inget osäkert resultat ersätts med en uppfunnen kontrollfråga; visa om det finns frågor att kontrollera senare eller om fler obesvarade varianter saknas. Detta minskar en mätförväxling men varken mäter praktisk kompetens eller utgör ett blint transferprov. En uppsättning nya, oberoende sak- och pedagogiskt granskade kontrollvarianter och verklig validering mot tillämpning är ett senare innehållsarbete.
