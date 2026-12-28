/** Device-local calendar date, not UTC date and not a cached session day.
 * DST and local midnight are evaluated each time a question/answer is issued.
 */
export function localStudyDay(epochMs: number): string {
  const date = new Date(epochMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${String(date.getFullYear()).padStart(4, "0")}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export function studyTime(nowMs = Date.now()) {
  return { nowMs, logicalStudyDay: localStudyDay(nowMs) };
}
export function formatStudyTime(epochMs: number): string {
  return new Intl.DateTimeFormat("sv-SE", { dateStyle: "medium", timeStyle: "short" }).format(epochMs);
}
export function createStudyId(): string {
  // A new UUID per session or newly attempted answer; never generate a fresh
  // ID to retry an unacknowledged answer.
  return globalThis.crypto.randomUUID();
}
