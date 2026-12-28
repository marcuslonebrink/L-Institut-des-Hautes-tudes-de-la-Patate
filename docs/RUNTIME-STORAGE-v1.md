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

Android ska implementera samma kontrakt och köra samma scenario- och feltester mot den valda adaptern. [Node SQLite-referensen](../core/storage/node-sqlite.ts) har transaktioner på disk med `BEGIN IMMEDIATE`, unika nycklar, `synchronous=FULL` och konsistenta lästransaktioner. Den är endast för Node 24, **inte** en Android- eller webbadapter. 3A valde Androids inbyggda SQLite och en egen Capacitor-Java-brygga (se [byggguide](BUILD-ANDROID.md)). Endast ett diagnostiskt minnesprov har kompilerats; den verkliga appadaptern och Androids beständighet återstår.

## Återhämtning

Efter `storage-outcome-unknown` får UI inte påstå att sparningen misslyckats eller lyckats. Försök **samma** svar (presentation, event-ID, alternativ och svarstid) igen: om commit hann ske returneras `already-recorded` utan en ny rad, annars kan samma svar sparas om det fortfarande är aktuellt. Vid `storage-conflict` eller inaktuell presentation läses loggen om; visar motorn att svaret redan registrerats ska ingen extra träning registreras. En annan redan registrerad svarstid/alternativskonflikt får inte skrivas över. Spara inte lokalt en optimistisk "rätt/fel"-status före commit.

En runtime som upptäcker förändrad logg verifierar hela snapshoten, inklusive tidigare verifierad prefixhistorik; bortfall och ändringar vägras. Referensen förutsätter en betrodd lokal adapter och är inte ett skydd mot godtycklig extern manipulation av databasfilen. Full verifiering vid start och vid konkurrerande ändringar kostar linjär tid. Den snabba vägen undviker full replay på vanliga svar men gör fortfarande historikskanningar för urval och identitet. Spara inga materialiserade cachebilder som kan dölja förlorad logg. En verklig katastrofåterställnings-/migreringsprocess och applikationskill-test på Android återstår.

Äldre paketrevisioner kan läsas av den rena referensmotorn enligt innehållsövergångens regler, men denna första beständiga adapter låser en aktiv innehållsversion. Instruktioner och test för transaktionell aktivering av nästa version krävs innan innehållsuppdateringar levereras till användare.
