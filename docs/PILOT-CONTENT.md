# Redaktionellt pilotpaket: gastronomiska grunder

**Paket:** [pack.gastronomy-core 0.1.1](../content/packs/gastronomy-core/pack.json), daterat 2026-12-28. Svenska med gastronomiska originaltermer.

## Urval

| Område | Koncept | Frågor |
|---|---:|---:|
| Mise en place och knivteknik | 3 | 11 |
| Tillagningsmetoder | 5 | 15 |
| Fonder och såser | 4 | 12 |
| Matens kemi | 5 | 15 |
| Råvarukunskap | 1 | 3 |
| Smak och matkultur | 2 | 6 |
| Totalt | 20 | 62 |

20 olika kunskapsmål. Varje koncept har minst tre frågevarianter som prövar minst tre varianttyper. Två bildfrågor kompletterar textfrågorna om julienne och brunoise, med neutrala alternativtexter som beskriver geometrin utan att nämna facit. De är originalritade geometriska exempel, inte fotograferade råvaror eller återgivna källbilder, och är inte måttsatta. De två lokala PNG-filerna ingår i paketet med hash, attribution och rättighetsmetadata.

## Redaktionell arbetsgång

1. Välj ett tydligt, avgränsat lärandemål. Håll isär liknande begrepp (exempelvis Maillard och karamellisering; reduktion och roux).
2. Välj relevanta, identifierbara källor. Ursprungspaketet hade 16; 0.1.1 har 19: kulinariska utbildningsmaterial, offentliga utbildningsmaterial, universitet/förlängningsverksamhet, fackkällor och Japans jordbruksministerium. För varje post sparas källa, titel, utgivare, avsnitt, URL och granskningsdatum.
3. Skriv begreppsförklaring och frågor på svenska självständigt; använd originaltermer utan att kopiera löpande text från källmaterialet. Undvik tveksamt exakta mått, branschvariationer som framställs som universella, och ogrundade historiska påståenden. En källa kan vara relevant på ett avsnitt men felaktig eller förenklad på andra; MAFF:s washoku-häfte används för dashi-ingredienser, inte dess smakklassificering.
4. Frågefamilj: vad är det, när/vilket val passar, hur/varför fungerar det? Fyra rimligt jämförbara alternativ; ett försvarbart facit inom angivna villkor. Frågan ska inte kräva ordagrann återgivning av föregående fråga. Förklaring efter svar ska tydliggöra begreppsgränsen. Undvik ledtrådar via alternativens fasta ordning; alla frågor tillåter blandning. Vissa distraktorer är enklare än önskat: svårighetsgrad behöver pilottestas, inte bara bedömas intuitivt.
5. Kontrollera alla referenser, facit, svenska formuleringar, originaltermer, illustrationer, alternativtexter och fysiska bildfiler. Kör schema- och releasevalidator samt anslut faktisk pilotbank till studiemotorn.
6. Före installerbar release: genomför en oberoende sak-/språkgranskning och praktisk pilot, samla felrapporter, revidera med stabila ID:n och höjd revision vid ändringar. Utvärdera svårighetsgrad, tvetydighet och faktisk överföring till nya varianter.

## Granskningsstatus

Alla poster har genomgått en AI-redaktionell sak- och formuleringkontroll mot angivna källor. `approved` betyder här godkänt **pilotmaterial för teknisk integrering och intern genomgång**, inte oberoende kock-/livsmedelsvetenskaplig granskning eller beslut om offentlig APK-release. Den automatiska validatorn verifierar format och integritet, inte faktasanning. Inga säkerhetskritiska hygien- eller temperaturfrågor ingår ännu: det ämnet kräver en egen aktuell auktoritativ källgranskning, säkerhetsmetadata och särskild kontroll. Källornas webbsidor kan förändras.

Passet är obegränsat i kärnan men denna bank är ändlig. På samma studiedag blir fortsatta frågor till slut repetition av tidigare sedda varianter; fler svar betyder inte automatiskt bättre retention. 2D ska undersöka detta tillsammans med förfall, variation och långa pass.

## Lokala kommandon

```bash
npm run validate:pilot
npm run test:schema
npm test
```

## Redaktionell komplettering 3C

[Granskning 0.1.1](PILOT-EDITORIAL-AUDIT-3C.md) går igenom alla 62 frågor, stärker och korrigerar källa/metadata, balanserar alternativ, och dokumenterar kvarstående externa godkännanden. Det ursprungliga 0.1.0-paketet finns i Git-historiken.
