# Designsystem

## Karaktär

En gammal fransk kokbok möter ett förnämt gastronomiskt sällskap. Elegant, lugnt, funktionellt. Namnet får vara roligt; studieinnehållet får inte bli fars.

| Token | Färg | Användning |
|---|---|---|
| Forest | #173B32 | Huvudbakgrund, institutionell identitet |
| Deep | #102820 | Sekundär mörk bakgrund, huvudtext på elfenben |
| Ivory | #F3EBDD | Lässida, frågekort |
| Gold | #BCA16B | Diskreta detaljer på mörk grund |
| Paper | #FFF9ED | Svarskort/ytor |
| Correct | #216446 | Korrekt status med kompletterande text |
| Error | #9A3C39 | Felstatus med kompletterande text |

Guld är accent mot mörk bakgrund; inte normal liten text på elfenben. Typografi: klassisk serif i rubriker, saklig sans-serif i fråga/svar. Systemtypsnitt i prototypen; ev. bundlade typsnitt ska ha lämplig licens. Använd 8–16 px basrytm, minst 44 CSS-px tryckyta i prototyp och verifiera Androidkrav i appen.

## Huvudvyer

- **Institutet:** nästa studiepass och vägen till bibliotek och Mina studier.
- **Examination:** fråga, framdrift i session, fyra val, bekräftelseknapp, förklarande feedback och nästa fråga. Avsiktligt få samtidiga funktioner.
- **Bibliotek:** sökbar konceptbank med ämnen, originaltermer, bild och källor.
- **Mina studier:** transparent konceptstatus och antal förfallna repetitioner.
- **Inställningar:** studietakt, ämnesval och datahantering.

Se [study-prototype.html](../design/study-prototype.html). Prototypen visar startsidan, en exempelfråga, bekräftelse, förklarande återkoppling och nästa exempel. Navigering till bibliotek och progression är inte implementerad i denna avgränsade prototyp; ingen scheduler, verklig frågedatabas eller beständig historik finns ännu. Exempelfrågorna upprepas i en demonstrationsslinga tills användaren väljer Avsluta passet. Räknaren visar besvarade frågor utan ett påtvingat mål. Den riktiga studiemotorn styr urvalet i kommande app, inte denna slinga.

## Tillgänglighetskrav

- Kontrast och fokus ska fungera i både mörka och elfenbensfärgade ytor; feedback får inte enbart uttryckas i färg.
- Testa lång svensk frågetext, stora systemtypsnitt och små skärmar.
- Använd semantiska formulärelement och tydliga val; TalkBack och tangentbordsnavigering testas i riktiga appskalet.
- Använd inte nätbilder för illustration av frågor; bundla godkända bildfiler och rättighetsmetadata.


## Status och kontroll (2E)

Startvyn prioriterar **Fortsätt träna** utan dagkvot och gör **Kunskapskontroll** till ett separat frivilligt val. Visa "Inga obesvarade kontrollvarianter" när banken inte har flera sådana, eller nästa möjliga kontrolltid när tillgänglighet bara beror på tidsavstånd. Inga påhittade kontrollresultat, spärrar mot fri träning eller obestyrkta kompetensprocent. I Mina studier ska "Befäst i frågebanken", antal svar, förfall och "Första fördröjda svar: x av y korrekta" hållas isär; vid y=0 visa att observationer saknas. Skapa tydlig sparstatus och behåll svar för säker retry vid osäker commit. Den uppdaterade HTML-demon har endast ett separat, uttryckligen märkt kontrollexempel och ingen verklig historik.


## Byggskal 3A

React-vyn i `app/` använder samma skoggröna, elfenbensfärgade och serifbaserade identitet. Den visar en tydligt märkt utvecklingsstatus för det faktiska lokalt validerade pilotpaketet; inga skenbart fungerande studieknappar före vertikal integration. Nativeprojektet har egen enkel P-monogramikon och skoggrön splash. Startvyn har provats och inspekterats i 390 px bred Chrome-vy; Androidlayout, verklig launcherikon och tillgänglighet på enhet återstår.

## Vertikal studiecykel 3B

Den verkliga Androidvyn använder samma färg- och typografifamilj: studiesida, fyra semantiska radioalternativ, explicit bekräftelse, facit med motivering och frivilligt avslut. Ämnesrubrik, rätt svar och avslöjande bildtext döljs före sparning. Visa neutral alternativtext på frågebilden och förklarande bildtext först efter svar. Startsidan skiljer förfall, antal besvarade och första fördröjda svar från bankklassificering. Visa inte prestationsprocent när observationer saknas. Kontroll är frivillig och visar bara tillgänglig faktisk evidens. Ett obekräftat sparbesked låser valen och erbjuder ny kontroll av samma svar, inte en extra registrering. Bibliotek, full progression, inställningar och enhets-/TalkBack-acceptans är ännu kommande arbete.

## Launcherikon – Patate qui fait un bisou

På användarens begäran ersätts P-monogrammet i Androids launcher och startskärm av ett originalgenererat potatisporträtt: glansiga, vattniga ögon och pussmun. Porträttet är avsiktligt humoristiskt, medan studiegränssnittet behåller den akademiska identiteten. Skogsgrönt (#173B32) är ikonens bakgrund. Porträttet ligger inom mittområdet i en 108 dp adaptiv ikon (432 px källa för xxxhdpi); separat 48 dp/192 px transparenslager används för äldre Androids fyrkantiga och runda launchers. Ingen tredjepartsbild, inget textinnehåll i ikonen. Visuell förhandskontroll vid 48 px och rund form; faktiskt launcherutseende på fysisk telefon återstår.


## Läsesalen (4A)

Biblioteket är en läsvy i samma skoggröna och elfenbensfärgade designfamilj. Startknappen för träning förblir central. Sök och ämnesdropdown är semantiska formulärkontroller; visa resultatantal och ett aktivt återställningsval vid noll träffar. Begreppskort visar titel, relevant originalterm och ämne; artikel visar förklaring, lokala bilder, lärandemål, terminologi, klickbara förkunskaper och källor. Visa fullständig bildtext i biblioteket men förhandsavslöja inte facit i examination. Länkar till externa källor märks uttryckligen med internetkrav. Biblioteksbesök orsakar inga studieevents. Tillbaka bevarar filter och fokus; inga biblioteksgenvägar under pågående examination eller obekräftat svar. Fysisk telefon/TalkBack återstår.

## Gränssnitt och enhetsacceptans (4C)

Androids systemtillbaka följer appens navigationshierarki, även i förgrundsvyn utan webbhistorik. Pågående pass har en bekräftelsedialog med säkert fortsättval, och en pågående skrivning blockeras från avbrott. Översiktsvyer utnyttjar större skärmar med responsiva kolumner; fråga och artikel behåller begränsad radlängd. Systemets textförstoring kopplas till WebView, text får brytas och vertikal scroll får växa. Systemfälten och safe-area beaktas explicit. Meningsfullt fokus och synlig fokusindikering även efter tillbaka. Etiketter och modalbeteende har automatiska browserprov; verklig TalkBack och fysiska enheter kräver separat acceptans.
