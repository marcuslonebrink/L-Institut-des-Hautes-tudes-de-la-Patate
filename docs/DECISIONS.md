# Tekniska beslut

## ADR-001 – Plattform och språk (fastställt)

Android först, plattformsoberoende kärna för senare webbutgåva. Svenska i gränssnitt och lärandematerial; gastronomiska originaltermer, synonymer och sökning efter dem bevaras.

## ADR-002 – Teknikriktning (föreslagen och vald för förstudien)

TypeScript i en ren domänkärna, React-baserat gränssnitt med webbaserad byggkedja och Capacitor som Androidskal. Motorn, innehållsvalidatorn och dataformaten är oberoende av gränssnittsramverket. Java/Kotlin används vid behov för Androidintegration. En framtida webbversion återanvänder kärna och gränssnitt, men webblagring och installation behöver egna tester.

Motivering:
- Quiz, bibliotek och statistik behöver inte en tung grafikmotor eller plattformsspecifikt rit-API.
- En gemensam webbkompatibel UI-kod undviker en fullständig omskrivning inför webbversionen.
- Android kan paketeras som installerbar app via [Capacitor Android](https://capacitorjs.com/docs/android). Se [officiell dokumentation om miljön](https://capacitorjs.com/docs/getting-started/environment-setup).
- Alternativen native Kotlin/Compose och Flutter bedöms rimliga, men skulle här innebära antingen större webbanpassning eller en annan tung verktygskedja. Utvärdera igen om tekniska blockerare uppstår.

Den exakta kombinationen av versionslåsta beroenden, Android minSdk/targetSdk och pluginbibliotek fastställs när första Androidbygget verifieras. Välj stabila kompatibla versioner, inga betaversioner utan motiv.

## ADR-003 – Beständig lagring

Lokal kunskapsbank + separata transaktionella användardata; inget serverkrav. Androidstudielagring: SQLite via ett verifierat, kompatibelt lager (plugin/licens fastställs vid implementation). Enkel Preferences-lagring kan användas för mindre inställningar, inte studiehistorik (se [Capacitor Preferences](https://capacitorjs.com/docs/apis/preferences)). Webb: separat IndexedDB-adapter med dokumenterad begränsning vad gäller webbläsarens lagringspolicy, möjlighet till export och testad återställning.

Ingen känslig telemetri, inget konto och ingen molnsynkronisering i första versionen. Förstudien har inte ännu valt eller verifierat beroende för SQLite. Detta är ett avgränsat tekniskt beslut inför vertikal Androidskiva, inte bevis på fungerande lagring.

## ADR-004 – Repetitionsmodell

Implementera transparent deterministisk baslinje före mer komplex modell. Använd append-only review events + separat koncept- och frågetillstånd. Detaljer enligt [LEARNING.md](LEARNING.md). Om en modell senare byts, versionera och bevara historiken.

## ADR-005 – Projektstruktur och byggkedja

```
docs/             Krav, pedagogik, datamodell, beslut
design/           Designprototyper (ej produktionskod)
content/          Versionshanterade paket; tillkommer med 2A/2C
core/             Domän, scheduler, validering; tillkommer i etapp 2
tests/            Domän- och acceptanstest; tillkommer i etapp 2
app/              UI och lagringsadapter; tillkommer i etapp 3
android/          Androidskal; tillkommer i etapp 3
.github/workflows/ Bygg- och testautomatisering när projektbygge finns
```

Arbeta lokalt, bevara granskade förändringar i GitHub och testbara loggar. GitHub Releases reserveras för verifierade APK-versioner. Bygg inte falskt en releaseversion innan installerbart bygge har provats.

Kontrollerad förstudie av arbetsmiljön: Git, Node.js, Python och Java finns. Chromium-startkommandot finns, men själva browserbinären saknas. Gradle, adb och Android SDK hittades inte vid kontroll. Därför kan vi utveckla och testa domänkärnan samt designprototypen lokalt, men Androidbygget kräver en tillgänglig Androidverktygskedja eller bekräftat fungerande CI-miljö. GitHub Actions och artefaktdistribution är ännu inte verifierade.

## Öppna beslut (inte blockerande för 2A)

- Exakt Androidverktygskedja, beroendeversioner och SQLite-integrationslager.
- Licens för källkod och innehåll, separat bildrättighetspolicy. Offentligt repository innebär inte automatisk rätt till fri vidareanvändning.
- Study spacing-parametrar och arbetsbelastning: fastställ och simulera i 2B/2D.
- Androidsignering, säker förvaring av nycklar och uppdateringar: innan första distribuerade APK; nycklar får aldrig committas.

## ADR-006 – Innehållskontrakt (implementerat i 2A)

JSON Schema Draft 2020-12 för kompletta snapshots, med en separat TypeScript-validator för referensintegritet, gransknings-/bildregler och versionsövergångar. Återanvänd samma runtime i kommande app, med injicerad läsning av bundlade bildbytes. Node 24 kan köra de erasable TypeScript-filerna direkt; produktionens fulla TypeScript-verktygskedja och byggintegration är ännu inte installerad/verifierad. Se [CONTENT-CONTRACT-v1.md](CONTENT-CONTRACT-v1.md) och [verifiering](VALIDATION-STAGE-2A.md). Inga externa npm-beroenden ännu.

## ADR-007 – Studie- och repetitionsmotor (implementerad i 2B)

Patate-baseline-1 använder 10 min återinlärning och fasta dagintervall 1/3/7/14/30/60/90/120/180, med skilda frågor och verklig 24 h fördröjd evidens i konceptstatus. Det är ett justerbart, versionsbundet heuristiskt första val. Explicit kalenderdag + UTC-epoch-ms. Pure-funktioner, append-only events, återuppbyggbar projektion, idempotent submission och verifierat studiepass. Före Androidpersistens krävs transaktionell append med unika event/presentation-ID:n + logghuvudkontroll. [Studie- och repetitionsmotor v1](STUDY-ENGINE-v1.md), [verifiering](VALIDATION-STAGE-2B.md). Lång replaysvarstid ska adresseras genom verifierbar cache/checkpoints och mobilmätning inför mogen app.


## ADR-008 – Obegränsade studier (2C)

Produktbeslut: inga förvalda dags- eller passtak, inte heller för nya koncept. Förfallna frågor och pedagogiskt prioriterade varianter först; därefter nya koncept och extraövning. Två mellanliggande svar om andra koncept eller tio minuter krävs även för extraövning; svar med kort mellanrum ska inte höja konceptstatus till befäst. Valfria tak och avstängd extraövning stöds i motorn, utan krav på att en inställningsvy byggs redan i 0.1. Gamla review events bevaras; väntande, ej registrerade presentationer skapas om. Se [studie- och repetitionsmotor](STUDY-ENGINE-v1.md) och [2C-verifiering](VALIDATION-STAGE-2C.md).


## ADR-009 – Långtidsstresstest och återhämtningsprioritet (2D)

Baslinjeurvalet kunde fastna vid nästan ständiga fel: efter tre introducerade koncept prioriterades nya tidiga återhämtningsvarianter om och om igen. Korrigering: en tidigare osedd eller vid presentationen förfallen felbesvarad fråga kan utlösa en prioriterad alternativ variant; ett fel på en redan sedd ännu inte förfallen fråga får alltid schema/återkoppling men får inte rekursivt skapa sådan prioritet. Urvals-ID `patate-selection-2d` (skilt från schema/evidens-ID); ej registrerade presentationer återskapas vid byte. Ingen kvot eller begränsning av svar infördes, 24-timmarsregeln och sparformatet är oförändrade.

2D:s inkrementella cursor delar reducer med full replay och används för den syntetiska simulatorn. Den är inte ett nytt produktionsgränssnitt som kringgår planrevalidering eller lagringstransaktion; en säker snabb väg för verklig app, transaktion och återuppbyggnad måste avgränsas i 2E/3. Androidprestanda ännu omätt.

Välj inte mer tillåtande kunskapsgräns endast därför att en perfekt intensiv simulerad profil saknar fördröjd oberoende evidens. Separera träningsmängd, klassificering i frågebank och eventuell oberoende kontroll. Frågememorerarprofilen är ett konkret motexempel mot att tolka "befäst" som praktisk kunskap. 2E ska ta beslut om pedagogiskt ärlig visning och eventuell separat kontrollbank, med bibehållna obegränsade studier. Se [2D-verifieringen](VALIDATION-STAGE-2D.md).


## ADR-010 – Ärlig kontroll och transaktionell runtime (2E)

Behåll historiska scheman och urvalsordningen för fri träning. Namnge befäst som bankklassificering, separat från räknade första fördröjda svar och frivillig kontroll på tidigare obesvarade varianter. Reservera inte frågor från den lilla pilotbanken; säg tydligt att kontroll saknas när banken är uttömd. Det är inte en blind oberoende examination. Behovet av separat ny kontrollbank för pedagogisk validering kvarstår. Urvalsversion `patate-selection-2e`; sparformat oförändrat.

Välj det validerande, serialiserade runtime-API:t och adapterkontraktet i [RUNTIME-STORAGE-v1.md](RUNTIME-STORAGE-v1.md). En diskbaserad Node SQLite-referens visar transaktion och återöppning, inte mobilkompatibilitet. Androidadapter/test och strikt bygg-/typkontroll är nästa steg. Dokumentera den avgränsade 2E-grinden i [VALIDATION-STAGE-2E.md](VALIDATION-STAGE-2E.md).


## ADR-011 – Androidbygggrund och SQLite-brygga (3A)

Lås kompatibla 8.7.2-versioner av Capacitor, React 19.3.1, Vite 7.3.8 och TypeScript 5.9.3 i verklig npm-lockfil. Gradle 8.14.3 och AGP 8.13.0 med JDK 21 och compileSdk/targetSdk 36, minSdk 24; modern system-WebView krävs. En riktig lokal debug-APK och test-APK har byggts. Browserbuild och full typkontroll har körts. Använd lokalt valt paket-ID `se.institutpatate.app` och versionsnamn `0.1.0-dev.0` för utvecklingsskalet; det är inte ett versionssläpp.

Välj Androids OS-SQLite och en avgränsad egen Capacitor-Java-brygga framför ett generellt tredjeparts-SQLite-plugin för enklare, sammanhållen native-transaktionsgräns, ingen extra pluginlicens och inga separata JS-anrop inne i transaktionen. Det diagnostiska minnesprovet är kompilerat men inte kört på enhet. Persistensadapter och dess verifiering ingår i 3B/3C. Webb behöver en separat adapter. Se [byggguiden](BUILD-ANDROID.md) och [3A-verifieringen](VALIDATION-STAGE-3A.md). CI-workflow bygger men publicerar inte APK. Själva användarappen är ännu inte installerad/verifierad på Android.

## ADR-012 – Vertikal studiecykel och native lagring (3B)

Använd den verkliga pilotbanken och 2E-runtime i React-skalet (version `0.1.0-dev.1`, versionCode 2). Lagra review events appprivat i Androids OS-SQLite via `PatateStudyStore`. Absolut ingen optimistisk feedback före bekräftad commit. Hantera exakt retry i minnet, lås alternativ när sparstatus är osäker och återläs loggen innan startsidan uppdateras. Ingen migrations-/resetmetod, ingen generell SQL-brygga och ingen webb-fallback i produktionsappen. Fri träning saknar kvot; kontroll förblir frivillig och separat.

Testa den produktionsbyggda React-vyn med diskbaserad Node SQLite genom en testbrygga; kör även native instrumenterade testfall på Android i ett senare separat verifieringssteg. Detta är inte ett bevis på Androidspecifik beständighet. Ingen ny frågebanksrevision, användardata eller distribuerad APK i 3B. Se [verifiering](VALIDATION-STAGE-3B.md) och [lagringskontrakt](RUNTIME-STORAGE-v1.md).
