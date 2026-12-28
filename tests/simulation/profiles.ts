/** All users, responses and dates are synthetic. None are human data or calibrated memory models. */
export type ResponseModel="perfect"|"guess"|"mixed"|"memorizer"|"forgetting"|"all-wrong";
export type Profile={
  id:string; label:string; days:number; seed:number; bank:"pilot"|"large-fixture";
  budget:(day:number)=>number; timing:(day:number)=>number; secondsPerAnswer:number;
  response:ResponseModel; extraPractice:boolean; description:string;
};
const daily=(n:number)=>(_day:number)=>n;
const noon=(_day:number)=>12*60;
const base={days:120,bank:"pilot" as const,timing:noon,secondsPerAnswer:25,extraPractice:true};
export const profiles:readonly Profile[]=[
  {...base,id:"perfect-intensive",label:"Intensiv, alltid rätt",seed:101,budget:daily(160),response:"perfect",description:"160 svar varje dag, kl. 12.00; alla svar rätt."},
  {...base,id:"perfect-evening-gaps",label:"Intensiv, vilodagar",seed:102,budget:d=>d%2===1?160:0,response:"perfect",description:"160 svar varannan dag, samma starttid; alla svar rätt."},
  {...base,id:"perfect-due-only",label:"Frivilligt enbart prioriterad träning",seed:103,budget:daily(160),response:"perfect",extraPractice:false,description:"Upp till 160 svar/dag, avstår extraövning; alla svar rätt."},
  {...base,id:"steady",label:"Regelbunden, varierad kunskap",seed:104,budget:daily(24),response:"mixed",description:"24 svar per dag, halva koncepten 90 % och halva 45 % sannolikhet för rätt."},
  {...base,id:"sporadic",label:"Sporadisk",seed:105,budget:d=>[1,4].includes(d%7)?18:0,timing:d=>d%7===1?19*60:9*60,response:"forgetting",description:"18 svar två dagar av sju; varierande tid, antagen glömska efter paus."},
  {...base,id:"memorizer",label:"Frågememorerare utan konceptöverföring",seed:106,budget:d=>d%2===1?40:0,response:"memorizer",description:"40 svar varannan dag; 95 % rätt på tidigare sedda frågor, 25 % på nya varianter."},
  {...base,id:"return-after-absence",label:"En månads frånvaro",seed:107,budget:d=>d<22?(d%2===1?35:0):d<=51?0:d<=58?40:(d%2===0?25:0),response:"forgetting",description:"35 svar varannan dag dag 1–21, paus dag 22–51, 40/dag dag 52–58, därefter 25 varannan dag."},
  ...[201,202,203,204].map(seed=>({...base,id:"guess-"+seed,label:"Ren gissning ("+seed+")",seed,budget:daily(20),response:"guess" as const,description:"20 svar/dag; likformigt slumpval bland fyra alternativ, ingen latent kunskap."})),
  {...base,id:"always-wrong",label:"Extremfall: alltid fel",seed:301,days:14,budget:daily(100),response:"all-wrong",description:"100 felaktiga svar per dag i 14 dagar; mekaniskt stressfall, inte en vanlig användare."},
  {...base,id:"large-load",label:"Större syntetisk bank, intensivstart",seed:401,days:90,bank:"large-fixture",budget:d=>d<=3?140:20,response:"mixed",description:"120 syntetiska koncept, 360 frågor; 140 svar/dag dag 1–3, sedan frivilligt 20/dag."},
];
