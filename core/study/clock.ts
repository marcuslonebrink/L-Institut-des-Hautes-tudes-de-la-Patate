import { StudyError } from "./types.ts";
export const MINUTE_MS=60_000;
export const DAY_MS=86_400_000;
/** Calendar year 9999 minus room for the maximum scheduled interval. */
const MAX_TIME_MS=Date.UTC(9999,11,31)-181*DAY_MS;
export function isTime(ms:unknown): ms is number {
  return typeof ms==="number"&&Number.isSafeInteger(ms)&&ms>=0&&ms<=MAX_TIME_MS;
}
export function requireTime(ms:unknown,label:string):asserts ms is number {
  if(!isTime(ms))throw new StudyError("invalid-time",label+" måste vara ett giltigt UTC-epochvärde (ms).");
}
export function validLogicalStudyDay(day:unknown,atMs:number):day is string{
  if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
  const ms=Date.parse(day+"T00:00:00.000Z");
  return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===day&&Math.abs(Math.floor(atMs/DAY_MS)*DAY_MS-ms)<=DAY_MS;
}
export function assertLogicalDay(day:unknown,atMs:number):asserts day is string{
  if(!validLogicalStudyDay(day,atMs))throw new StudyError("invalid-study-day","Ogiltig eller orimlig lokal studiedag.");
}
export const asciiCompare=(a:string,b:string)=>a<b?-1:a>b?1:0;
export const validId=(s:unknown):s is string=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(s);
export const validEntityId=(s:unknown,prefix:string):s is string=>typeof s==="string"&&s.length<=96&&new RegExp("^"+prefix+"\\.[a-z0-9]+(?:-[a-z0-9]+)*$").test(s);
export const validRevision=(r:unknown):r is number=>typeof r==="number"&&Number.isSafeInteger(r)&&r>=1&&r<=2147483647;
export const validVersion=(s:unknown):s is string=>typeof s==="string"&&/^(0|[1-9][0-9]{0,8})\.(0|[1-9][0-9]{0,8})\.(0|[1-9][0-9]{0,8})$/.test(s);
export function compareVersion(a:string,b:string):number{
  const x=a.split(".").map(Number),y=b.split(".").map(Number);
  for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;
}
