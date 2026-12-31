# Teståterkoppling – svenska språkbenämningar

## Avvikelse och åtgärd

I 0.9.9-rc.1 visades `ka` under Terminologi för Adzjarisk khachapuri. `ka` är georgiska (`az` är azerbajdzjanska). Biblioteket hade tidigare bara fyra explicita etiketter (`fr`, `en`, `ja`, `ja-Latn`); övriga taggar visades ordagrant.

Visningslagret får nu en gemensam svensk ordlista som täcker samtliga 24 taggar i 0.9.9, plus `az` för att undvika sammanblandning. En okänd tagg ger den begripliga reservtexten ”Okänt språk”; testet kräver en explicit etikett för varje ny tagg i den publicerade banken eller dess kandidater. Originaltermer, originalskrift och HTML:s `lang`-attribut bevaras. Ingen förändring av innehållsbank, postrevision, repetitionsmodell, studiedata, byggprofil eller tidigare installerad APK.

## Verifiering

- Regressionstest för georgiska/azerbajdzjanska, translittererad japanska och okända taggar.
- Täckningstest för varje originalterm i den ursprungliga banken och samtliga kandidatbanker.
- Kandidatbundlens befintliga migreringstest kompletterat med faktisk kontroll av Adzjarisk khachapuri, svensk etikett, originalskrift, attributet `lang="ka"` och horisontell överströmning i smal och bred vy.
- Samtliga 293 domäntester, lokal typkontroll och kandidatbygge godkända. Denna miljö saknar ett körbart Chromium, så det fullständiga bundeltestet måste dessutom verifieras i CI. Ingen ny signerad APK i detta moment.
