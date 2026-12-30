# 5F.2 – Konkret referens och pedagogiskt bildstöd

2026-12-30 · Kandidat 0.5.2 · Ingen aktivering

Efter återkoppling från fysisk användning förtydligas en botanisk fråga om kålrabbi. Även [redaktionell standard](EDITORIAL-STANDARD.md) får permanenta regler om skillnaden mellan svår kunskap och svår frågeformulering samt pedagogiskt, neutralbeskrivet bildstöd även i andra frågetyper än bildidentifiering.

## Frågeändring

- Fråge-ID: `question.kohlrabi-01`, revision 2 → 3.
- Tidigare: ”Vilken växtdel är den runda knölen på en kålrabbi?”
- Nu: ”Är den runda, ätliga delen av kålrabbin på bilden en rot, en stam, en blomma eller en samling blad?”
- Alternativ: En samling blad, En rot, En blomma, En stam.
- Rätt svar: En stam (oförändrat alternativ-ID `option.d`).
- Ny återkoppling: ”Trots att kålrabbin liknar en rotfrukt är den egentligen en kålväxt vars stam har vuxit sig tjock och rund ovanför marken. Lägg märke till hur bladstjälkarna utgår från den runda delen.”
- Befintligt foto `asset.kohlrabi-photo` återanvänds; det visar tydligt den sfäriska violetta delen och bladstjälkarna. Det är ett tidigare verifierat fotografi av Paul Asman and Jill Lenoble, [Red kohlrabi (9878517126).jpg](https://commons.wikimedia.org/wiki/File:Red_kohlrabi_(9878517126).jpg), CC BY 2.0, redan beskuret till 4:3. Foto, licens, neutral alttext, metadata och kredit bevaras exakt.
- Frågetypen förblir mekanism, inte bildidentifiering. Koncept- och alternativ-ID samt facit-ID bevaras. Den separata bildidentifieringsfrågan och tre bildfria varianter är oförändrade.

0.5.2 omfattar exakt 554 frågor, 124 koncept, 164 källor och 66 unika bilder, nu 67 frågor med bildstöd. Endast en fråga ändras från 0.5.1; tidigare snapshots oförändrade. 5F.1:s revisionslogg är historisk och ändras inte för att skriva om det som granskades då.

## Verifiering

Releasevalidator, oberoende schema, typkontroll, enhetstest som jämför hela ögonblicksbilden med föregångaren, bildfilernas bytes och krediter. Offlineförhandsvisningen startar med den ändrade frågan; rätt/fel svar, bild före svar, förklaring och kredit först efter svar kontrolleras. Ingen förändring av aktiv bank, Androidkod, APK eller historik. Även denna revision måste hanteras enligt 5F.1:s revisionsmedvetna migrationskrav i 5L; bildstöd kan förändra svårighetsgrad och ska inte automatiskt accepteras som evidensekvivalent.

Nästa expansion 5G utgår från 0.5.2.
