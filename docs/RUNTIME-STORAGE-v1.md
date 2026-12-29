# Appnära studiemotor och lagringskontrakt v1 (2E)

## Gränssnitt

`openStudyRuntime(pack, {store, readAsset})` validerar innehåll och tillgångar i release-läge och äger en privat katalog. Test-fixtures kräver explicit `mode: "fixture"`. Alla plan-, svars-, status- och snapshotanrop serialiseras inom instansen. Andra instanser kan använda samma logg: lagringslagret, inte JS-kön, måste avgöra den samtidiga skrivningen.

- `plan({sessionId, nowMs, logicalStudyDay, settings?})`: samma presentation som referens-API:t, utan facit.
- `submit(input)`: kontrollera exakt plan, stabila identiteter och tidsordning; förbered event; spara atomärt; först därefter returneras bekräftat svar och feedback. Returnerar inte hela historiken.
- `progress(nowMs, logicalStudyDay)`: träningsaktivitet, bankstatus, förfall och kontrolltillgänglighet.
- `snapshot()`: kopia av verifierad projektion; får aldrig ersätta den beständiga loggen.

```ts
const study = await openStudyRuntime(pack, { store, readAsset });
const p = await study.plan({ sessionId, nowMs, logicalStudyDay });
// När en fråga är vald: behåll presentation, eventId, valt alternativ och svarstid
// oförändrade tills transaktionen har bekräftats.
const check = await study.plan({
  sessionId: checkSessionId, nowMs, logicalStudyDay,
  settings: KNOWLEDGE_CHECK_SETTINGS
});
```

Variablerna ovan tillhandahålls av UI-/lagringslagret. Välj olika sessioner för fri träning och frivillig kunskapskontroll. Efter svarsbekräftelse hämtas nästa plan. Ingen dagkvot finns.

## Adapter

`StudyEventStore` i [store.ts](../core/study/store.ts) är ett avgränsat plattformsoberoende kontrakt.

1. Scope är exakt `packId` + `contentVersion`. Fel version, format eller skadad historik ska stoppa öppningen. Ingen implicit migration, reset eller tyst ny historik.
2. `readHead()` läser aktiva scope samt monotont antal och senaste event-ID konsistent.
3. `read()` lämnar en konsistent snapshot med logghuvud och samtliga events i sekvensordning. Varje event verifieras via den ordinarie reducern före användning.
4. `append({expected,event})` gör i **en** transaktion jämförelse av scope och logghuvud, obruten sekvens samt unika event-ID:n och presentations-ID:n; infogar exakt en rad. `committed` får returneras först efter bekräftad commit. Vid jämförelsekonflikt returneras `conflict`, utan förändring. Vid osäker sparstatus kastas fel.
5. Ingen annan kod får ändra eller ta bort loggrader. Cache/projektion är härledd och återuppbyggs vid öppning eller ändrat logghuvud.

Android ska implementera samma kontrakt och köra samma scenario- och feltester mot den valda adaptern. [Node SQLite-referensen](../core/storage/node-sqlite.ts) har transaktioner på disk med `BEGIN IMMEDIATE`, unika nycklar, `synchronous=FULL` och konsistenta lästransaktioner. Den är endast för Node 24, **inte** en Android- eller webbadapter. 3A valde Androids inbyggda SQLite och en egen Capacitor-Java-brygga (se [byggguide](BUILD-ANDROID.md)). 3B implementerar och kompilerar den verkliga appadaptern; beständighet och felbeteende på Android återstår att köra och godkänna.

## Återhämtning

Efter `storage-outcome-unknown` får UI inte påstå att sparningen misslyckats eller lyckats. Försök **samma** svar (presentation, event-ID, alternativ och svarstid) igen: om commit hann ske returneras `already-recorded` utan en ny rad, annars kan samma svar sparas om det fortfarande är aktuellt. Vid `storage-conflict` eller inaktuell presentation läses loggen om; visar motorn att svaret redan registrerats ska ingen extra träning registreras. En annan redan registrerad svarstid/alternativskonflikt får inte skrivas över. Spara inte lokalt en optimistisk "rätt/fel"-status före commit.

En runtime som upptäcker förändrad logg verifierar hela snapshoten, inklusive tidigare verifierad prefixhistorik; bortfall och ändringar vägras. Referensen förutsätter en betrodd lokal adapter och är inte ett skydd mot godtycklig extern manipulation av databasfilen. Full verifiering vid start och vid konkurrerande ändringar kostar linjär tid. Den snabba vägen undviker full replay på vanliga svar men gör fortfarande historikskanningar för urval och identitet. Spara inga materialiserade cachebilder som kan dölja förlorad logg. En verklig katastrofåterställnings-/migreringsprocess och applikationskill-test på Android återstår.

Äldre paketrevisioner kan läsas av den rena referensmotorn enligt innehållsövergångens regler, men denna första beständiga adapter låser en aktiv innehållsversion. Instruktioner och test för transaktionell aktivering av nästa version krävs innan innehållsuppdateringar levereras till användare.

## Androidimplementation (3B)

- Native `StudyDatabase` öppnar en appprivat fil med schema- och scopevalidering, unika presentation- och event-ID:n, sekvens och en transaktion per append. Kontrollerar full synkronisering (`PRAGMA synchronous=FULL`). Inga generella SQL-, raderings- eller resetmetoder. Avvikande schema, scope eller skadad fil stoppar flödet; en särskild korruptionshanterare förhindrar Androids standardförsök att radera en skadad databas.
- `PatateStudyStorePlugin` exponerar endast `open`, `readHead`, `read` och `append`. TypeScript-adaptern i `app/android-store.ts` validerar bryggsvar och behandlar osäker lagringsstatus enligt kontraktet. Alla events verifieras av den ordinarie studiemotorn.
- UI behåller exakt väntande svar i minnet och låser val vid obekräftat sparbesked. En frivilligt avbruten session räknar endast bekräftade svar. När appen öppnas igen är den beständiga loggen auktoritativ; ett ännu ej committat svar går förlorat vid processavslut. Ingen extra separat kö på disk.
- Endast öppningsanropet får initiera en från början saknad fil. En filförlust medan appen körs ska inte tyst ersättas. Om appens data raderats utanför appen mellan processstarter kan en saknad fil inte skiljas från en ny installation; det behövs en senare återställningspolicy.
- Browserintegrationstester använder den riktiga produktionsbundlen och Node SQLite-referensen bakom en testbrygga. De testar kontraktet och användarflödet, inte Androids OS-SQLite eller WebView. Den riktiga Java-bryggan och dess native tester är kompilerade; instrumentering, mobilprestanda, verkligt ström-/processavbrott och enhetskompatibilitet återstår i 3C. Webbversionen har ingen aktiv studieadapter ännu.

## Tillägg 5B
Det enda explicita migreringsundantaget är 0.1.1 → 0.2.0 för pack.gastronomy-core (se [5B](VALIDATION-STAGE-5B.md)). Aktiva scope måste fortfarande matcha exakt för normal läsning/append; nytt scope får vid replay läsa historiska 0.1.1-events, men aldrig appended events med den gamla versionen. Ingen generisk migration eller reset.

## Tillägg 5D

Aktivt scope är nu 0.3.0 i 5D-källkoden. Native övergång till detta scope får endast ske från 0.1.1 eller 0.2.0 med snapshot-CAS, aldrig från godtycklig tidigare eller framtida version. Normal läsning från aktiv scope tillåter oförändrade historiska 0.1.1/0.2.0-events, medan append kräver exakt 0.3.0. Vid blandhistorik kontrolleras även pilotprefix mot pilotens katalog före dubbel replay, så att senare fråge-ID:n inte felaktigt godkänns i äldre events. 0.1.1 → 0.2.0 finns kvar i Node-referensen enbart för att återge historisk 5B och verifiera sekventiell uppgradering. Native målet är fast 0.3.0. Se [5D](VALIDATION-STAGE-5D.md).
