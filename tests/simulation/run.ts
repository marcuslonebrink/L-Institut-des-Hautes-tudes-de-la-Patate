import { writeFile } from "node:fs/promises";
import { pilotCatalog, largeFixtureCatalog, simulate } from "./simulator.ts";
import { profiles } from "./profiles.ts";
import { STUDY_SELECTION_VERSION } from "../../core/study/session.ts";
import { STUDY_MODEL_VERSION } from "../../core/study/types.ts";
const args=process.argv.slice(2);
let output:string|undefined,selected:string[]=[];
for(let i=0;i<args.length;i++){
  if(args[i]==="--out"&&args[i+1])output=args[++i];
  else if(args[i]==="--profile"&&args[i+1])selected.push(args[++i]);
  else throw Error("Usage: node tests/simulation/run.ts [--profile <id> ...] [--out <path>]");
}
const scenarios=selected.length?profiles.filter(p=>selected.includes(p.id)):profiles;
if(scenarios.length===0||selected.some(id=>!profiles.some(p=>p.id===id)))throw Error("Unknown profile");
const pilot=await pilotCatalog(),large=scenarios.some(p=>p.bank==="large-fixture")?await largeFixtureCatalog():null;
const results=[];
for(const p of scenarios){
  console.error("Running",p.id,p.days,"synthetic days");
  const r=simulate(p.bank==="pilot"?pilot:large!,p);results.push(r);
  console.error("Completed",r.id,r.outcome.answers,"answers; end mastered",r.outcome.endMastered,"peak start due",r.outcome.peakDueAtStart);
}
const report={notice:"Only synthetic choices and aggregate results, no real learners. Probabilities are scenario assumptions, not estimated learning effect.",
  model:STUDY_MODEL_VERSION,selectionPolicy:STUDY_SELECTION_VERSION,pilotContentVersion:pilot.contentVersion,questionBudget:"voluntary requested user answers, no engine quotas",
  dailyColumns:["day","requested","answered","right","dueAtVisitStart","dueAtVisitExit","masteredAtVisitExit","studiedConcepts","seenQuestions","oldestDueDaysAtVisitExit"],results};
const json=JSON.stringify(report)+"\n";
if(output)await writeFile(output,json,"utf8");else process.stdout.write(json);
