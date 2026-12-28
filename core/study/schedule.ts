import { DAY_MS, MINUTE_MS, isTime, requireTime } from "./clock.ts";
import { StudyError } from "./types.ts";
import type { Schedule } from "./types.ts";

export const RECOVERY_MS=10*MINUTE_MS;
export const INTERVAL_DAYS=Object.freeze([1,3,7,14,30,60,90,120,180]);
export const MAX_LEVEL=INTERVAL_DAYS.length;

/**
 * Baseline v1 – transparent heuristic, not a calibrated model of recall.
 * An early correct response never upgrades the interval. Any delayed
 * promotion on a day-level step requires at least one real day since
 * the previous exposure to this question.
 */
export function advanceSchedule(previous:Schedule|null,correct:boolean,answeredAtMs:number):Schedule{
  requireTime(answeredAtMs,"Svarstid");
  if(typeof correct!=="boolean")throw new StudyError("invalid-outcome","Svar måste vara rätt eller fel.");
  if(previous){
    const count=(n:number)=>Number.isSafeInteger(n)&&n>=0;
    const validPhase=previous.phase==="review"?previous.level>=2:previous.phase==="relearning"?previous.level===0:previous.phase==="learning"?previous.level<=1:false;
    if(!Number.isSafeInteger(previous.level)||previous.level<0||previous.level>MAX_LEVEL||!validPhase||!isTime(previous.lastAnsweredAtMs)||
      !Number.isSafeInteger(previous.dueAtMs)||previous.dueAtMs<=previous.lastAnsweredAtMs||!Number.isSafeInteger(previous.intervalMs)||previous.intervalMs<=0||
      !count(previous.reviewCount)||previous.reviewCount===0||!count(previous.incorrectCount)||!count(previous.lapses)||previous.incorrectCount>previous.reviewCount||previous.lapses>previous.incorrectCount||
      !["correct","incorrect"].includes(previous.lastOutcome))throw new StudyError("invalid-schedule","Ogiltigt föregående schematillstånd.");
  }
  if(previous&&answeredAtMs<previous.lastAnsweredAtMs)throw new StudyError("clock-rollback","Svarstid går bakåt.");
  if(!previous){
    const intervalMs=correct?DAY_MS:RECOVERY_MS;
    return {phase:"learning",level:correct?1:0,intervalMs,dueAtMs:answeredAtMs+intervalMs,lastAnsweredAtMs:answeredAtMs,lastOutcome:correct?"correct":"incorrect",reviewCount:1,incorrectCount:correct?0:1,lapses:0};
  }
  const common={lastAnsweredAtMs:answeredAtMs,lastOutcome:(correct?"correct":"incorrect") as Schedule["lastOutcome"],reviewCount:previous.reviewCount+1,incorrectCount:previous.incorrectCount+(correct?0:1),lapses:previous.lapses};
  if(!correct){
    return {...common,phase:previous.phase==="review"||previous.phase==="relearning"?"relearning":"learning",level:0,intervalMs:RECOVERY_MS,dueAtMs:answeredAtMs+RECOVERY_MS,lapses:previous.lapses+(previous.phase==="review"?1:0)};
  }
  if(answeredAtMs<previous.dueAtMs){
    return {...common,phase:previous.phase,level:previous.level,intervalMs:previous.intervalMs,dueAtMs:previous.dueAtMs};
  }
  if(previous.level===0){
    // A successful short recovery starts a new day-level confirmation;
    // it does not jump back to the old long interval.
    return {...common,phase:"learning",level:1,intervalMs:DAY_MS,dueAtMs:answeredAtMs+DAY_MS};
  }
  if(answeredAtMs-previous.lastAnsweredAtMs<DAY_MS){
    // An early exposure near the original due time could otherwise
    // manufacture a promotion. Schedule a fresh independent check.
    return {...common,phase:previous.phase,level:previous.level,intervalMs:DAY_MS,dueAtMs:answeredAtMs+DAY_MS};
  }
  const level=Math.min(MAX_LEVEL,previous.level+1),intervalMs=INTERVAL_DAYS[level-1]*DAY_MS;
  return {...common,phase:"review",level,intervalMs,dueAtMs:answeredAtMs+intervalMs};
}
