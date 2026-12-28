# Produkt- och kravspecifikation

Revision 0.1 · 2026-12-28 · Förstudie

## Produktbeslut

- Namn: L'Institut des Hautes Études de la Patate.
- Målplattform: Android först (installerbar APK); webben därefter.
- Språk: svenska, med gastronomiska originaltermer och svensk förklaring.
- Lärandemål: varaktig kunskap om råvaror, metoder, smak, kemi, redskap, kultur och hygien; tillämpning i praktiska situationer, inte bara trivia.
- Varje examination har exakt fyra svarsalternativ och ett entydigt bästa svar.
- Innehåll och lokal repetition ska fungera offline, utan inloggning.

## Funktionskrav

| ID | Krav | Acceptanstest |
|---|---|---|
| F01 | Starta dagens individuella studiepass. | Passet visar en fråga, möjliggör svar och lämnar begriplig återkoppling. |
| F02 | Frågeformat: text, fyra alternativ, valfri relevant bild. | Exakt fyra val; korrekt svar kopplas till stabilt alternativ-ID, inte visuell position. |
| F03 | Alla svar ger återkoppling. | Förklaringen visas både vid rätt och fel utan att fråga användaren igen innan nästa självständiga försök. |
| F04 | Individuell repetition. | Upprepad korrekthet med tidsmellanrum och olika varianter möjliggör glesare repetition; fel ger tidigare återkomst. |
| F05 | Kunskapsbibliotek. | Sök på svensk titel, synonymer och originalterm; bläddra per kunskapsområde; visa bild och källförklaring. |
| F06 | Dagsprogression och konceptöversikt. | Skilj nya, under inlärning, behöver övas och väl befästa koncept; visa inte obestyrkta sannolikheter. |
| F07 | Frivilligt avslut och återupptagande. | Efter återstart finns bekräftade svar kvar; ej bekräftade val skapar ingen review. |
| F08 | Anpassad studiebelastning. | Förfallna moment prioriteras; ett tak för nya koncept och passlängd kan ändras. |
| F09 | Innehållspaket kan uppdateras. | Stabil historik bevaras vid tillägg; ändrat kunskapsmål versionshanteras; borttaget koncept skadar inte historiken. |
| F10 | Lokal kunskaps- och studiedata. | Hela kärnflödet fungerar i flygplansläge. Ingen personlig data skickas till nätet. |
| F11 | Export och återställning (senast beta). | Validerad export kan återställas i tom lokal installation, utan kollisioner eller tysta dataförluster. |
| F12 | Bildbaserat lärande. | Bilden är läranderelevant, begripligt beskuren, sakgranskad, rättighetskontrollerad och tillgängligt beskriven utan att avslöja den efterfrågade identiteten. |
| F13 | Upptäck enskilda svagheter. | En missuppfattning kan följas upp med annat scenario eller annan frågevariant; en korrekt gissning kan inte på egen hand markeras som befäst. |

## Studiecykel

1. Startsidan beräknar förfallna frågor och möjlig mängd nytt innehåll.
2. En fråga presenteras; de fyra alternativens ordning blandas när innehållets logik tillåter det. Eventuella bildledtrådar måste stämma med kunskapsmålet.
3. Användaren väljer och bekräftar ett alternativ. Ett första svar registreras; dubbeltryck får inte ge dubbla review events.
4. Appen ger facit och motivering, även vid rätt svar. Valfritt: fördjupning om konceptet efter att svaret har registrerats.
5. Schemaläggaren uppdaterar repetition. Kort, stabil och kontaktfri återkoppling prioriteras framför belöningsanimationer.
6. Nästa lämpliga fråga; felaktigt svar kan följas upp senare, men inte som omedelbart licensierad kunskapsbekräftelse.
7. Efter passet summeras resultat och kommande studier, utan att förväxla quizträffsäkerhet med långsiktig kunskap.

Förslag till standard: 10 frågor per pass, högst 3 nya koncept i ett pass. Detta är en justerbar standard, inte pedagogiskt optimerad; den ska utvärderas i pilot. En stor repetitionskö får minska andelen nylansering.

## Prioriteringar

**0.1:** F01–F04, F07, F10 och den grundläggande delen av F08, F09, F12–F13. Startvy, studiepass, förklaringar, historik, frågor med och utan bild.

**0.2:** F05–F06, inställningar, fullare bild- och innehållsflöden. Test av sökning, tabbnavigering och stora teckenstorlekar.

**Beta:** F11, migreringar, återställning, enhets- och prestandatester.

Utanför första versionen: receptgenerator, social funktionalitet, inloggning, synkronisering, prestationsrankning, betalväggar, AI-generering av frågor i realtid och automatisk uppladdning av studiedata.

## Icke-funktionella krav

- Mobilanpassning, offline, inga annonser, inget konto för kärnfunktionalitet.
- Stöd för textförstoring, tydlig fokusmarkering, stora tryckytor, TalkBack-test på Android, återkoppling via text plus färg.
- Stabil ID-hantering, local-first, versionshanterade innehållspaket och scheman.
- Appen ska kunna uppdateras utan att lokalt sparade review events tappas bort.
- Inga hemligheter, privat studiedata eller olicensierat material i repositoryt.
- Säkerhetskritiska råd måste granskas mot aktuella auktoritativa källor.

## Ej liktydigt med godkänt

Designprototypen är inte en fungerande app. Frågor i prototypen är demonstrationsmaterial. Varken inlärningseffekt, Androidinstallation eller datalagring är ännu verifierad.
