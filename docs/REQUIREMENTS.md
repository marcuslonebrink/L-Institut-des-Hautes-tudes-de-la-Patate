# Produkt- och kravspecifikation

Revision 0.3 · 2026-12-28 · Uppdaterad i etapp 2E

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
| F06 | Dagsprogression och konceptöversikt. | Skilj nya, under inlärning, behöver övas och befästa koncept i frågebanken; visa inte obestyrkta sannolikheter. |
| F07 | Frivilligt avslut och återupptagande. | Efter återstart finns bekräftade svar kvar; ej bekräftade val skapar ingen review. |
| F08 | Anpassad studiebelastning. | Förfallna moment prioriteras; inga förvalda pass-/dagskvoter eller tak för nya koncept. Frivilliga tak är möjliga. |
| F09 | Innehållspaket kan uppdateras. | Stabil historik bevaras vid tillägg; ändrat kunskapsmål versionshanteras; borttaget koncept skadar inte historiken. |
| F10 | Lokal kunskaps- och studiedata. | Hela kärnflödet fungerar i flygplansläge. Ingen personlig data skickas till nätet. |
| F11 | Export och återställning (senast beta). | Validerad export kan återställas i tom lokal installation, utan kollisioner eller tysta dataförluster. |
| F12 | Bildbaserat lärande. | Bilden är läranderelevant, begripligt beskuren, sakgranskad, rättighetskontrollerad och tillgängligt beskriven utan att avslöja den efterfrågade identiteten. |
| F13 | Upptäck enskilda svagheter. | En missuppfattning kan följas upp med annat scenario eller annan frågevariant; en korrekt gissning kan inte på egen hand markeras som befäst. |
| F14 | Frivillig fördröjd kunskapskontroll. | Välj endast tidigare obesvarad variant efter 24 h och ny studiedag; visa kontrolltillgänglighet och faktiska nämnare separat från bankstatus. Inget dagstak och inget påstående om blind kontroll. |

## Studiecykel

1. Startsidan visar förfallna frågor och nya koncept som finns tillgängliga.
2. En fråga presenteras; de fyra alternativens ordning blandas när innehållets logik tillåter det. Eventuella bildledtrådar måste stämma med kunskapsmålet.
3. Användaren väljer och bekräftar ett alternativ. Ett första svar registreras; dubbeltryck får inte ge dubbla review events.
4. Appen ger facit och motivering, även vid rätt svar. Valfritt: fördjupning om konceptet efter att svaret har registrerats.
5. Schemaläggaren uppdaterar repetition. Kort, stabil och kontaktfri återkoppling prioriteras framför belöningsanimationer.
6. Nästa lämpliga fråga; felaktigt svar kan följas upp senare, men inte som omedelbart licensierad kunskapsbekräftelse.
7. Vid frivilligt avslut summeras resultat och kommande studier, utan att förväxla quizträffsäkerhet med långsiktig kunskap.

Standard (produktbeslut 2C): obegränsat studiepass och obegränsat antal nya koncept. Användaren väljer själv när passet avslutas; visa antal besvarade utan ett påtvingat totalmål. Prioritera förfallna frågor, uppföljning och nytt innehåll före extraövning. När banken är uttömd fortsätter extraövningar med andra varianter och tidigare sedda frågor, med bibehållen kort avståndsregel. Om alla koncept tillfälligt är spärrade får appen visa ett tillfälligt uppehåll med nästa kontrolltid. Frivilliga passbegränsningar är möjliga, men inte förvalda.

## Prioriteringar

**0.1:** F01–F04, F07, F10 och den grundläggande delen av F08, F09, F12–F14. Startvy, studiepass, förklaringar, historik, frågor med och utan bild.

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

Designprototypen är inte en fungerande app. Frågor i prototypen är demonstrationsmaterial. Inlärningseffekt och fysisk Androidacceptans är ännu inte verifierade. Beständig sparning har testats mot Node SQLite-referensen och appens produktionsbundle. Androidadaptern har körts i native SQLite-test på API 35 (11/11 godkända). Installerad offlinecykel med 70 följdsvar och totalt 72 events efter force-stop och Android-omstart är godkänd i CI. Fysisk enhet återstår att godkänna; se 3C-verifieringen.
