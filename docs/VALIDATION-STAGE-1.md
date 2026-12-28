# Förstudie – verifiering 2026-12-28

## Genomfört

- Krav, datamodell, pedagogik, designprinciper, teknisk riktning, färdplan och prototyp dokumenterade.
- Svenska med originaltermer; Android först, webb på sikt, bekräftade produktval.
- Pedagogiska källor kontrollerade via publikationer; hänvisningar sparade i LEARNING.md.
- Prototypens JavaScript syntaxkontrollerat med Node. Alla använda element-ID:n förekommer och är unika; ingen nätresurs.
- Prototypens studieflöde verifierat via simulerad DOM i Node (kör med `node design/prototype-smoke.cjs` från projektroten): start, fyra alternativ, ej valt svar, rätt/fel, skydd mot dubbelbekräftelse, nästa fråga, sammanfattning, omstart, tillbaka.
- Kontroller av dokumentlänkar och grundläggande färgkombinationer. De kontrollerade centrala färgparen uppnår minst 4,5:1.
- Publiceringskontroll: ingen personlig studiehistorik, hemlighet, privat anteckning eller bildfil i denna leverans.

## Ej verifierat

- Verkligt renderad layout, responsivitet, webbläsarinteraktion och skärmläsarupplevelse. Lokal browserbinär saknas; DOM-simuleringen är inte ett webbläsartest. Prototypen behöver öppnas och granskas visuellt i en riktig webbläsare.
- Android SDK, Gradle, adb, GitHub Actions-bygge, signering eller APK-installation.
- Inlärningsmotorns beteende: ingen scheduler är implementerad i denna etapp.
- Innehållspilot och bilddatabas: prototypens tre frågor är demonstration, inte en granskad frågebank.
- Produktionslagring och definitiv licens.

## Status

Förstudiedokumenten är klara för granskning. Visuell acceptans återstår; det blockerar inte nästa avgränsade moment (2A: datakontrakt/validator) eftersom domänkärnan är oberoende av gränssnittet. Första nativebygget får inte beskrivas som verifierat före faktisk testning.
