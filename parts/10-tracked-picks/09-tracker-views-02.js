/* PART of index.html. */
function extractSourceEventTimestamp(eventLike) {
  const e = eventLike || {};
   
  const candidates = [
    ["startTimestamp", e.startTimestamp],
    ["timestamp", e.timestamp],
    ["startTime", e.startTime],
    ["eventDate", e.eventDate],
    ["date", e.date],
    ["gameDate", e.gameDate],
    ["playedAt", e.playedAt]];
   
  for (const [field, raw] of candidates) {
    if (raw === null || raw === undefined || raw === "") continue;
     
    try {
if (typeof raw !== "number" && typeof raw !== "string") continue;
const day = /^(\d{4})(\d\d)(\d\d)$/.exec(String(raw).trim());
if (day) {
const d = new Date(Date.UTC(+day[1], day[2] - 1, +day[3]));
if (d.getUTCMonth() === day[2] - 1 && d.getUTCDate() === +day[3]) return { value: d.toISOString(), sourceField: field };
continue;
}
const n = Number(raw);
if (Number.isFinite(n) && !(n >= 1e9 && n < 1e11 || n >= 1e12 && n < 4102444800000)) continue;
if (Number.isFinite(n) && n > 0) {
        const ms = n < 100000000000 ? n * 1000 : n;
        const d = new Date(ms);
        if (Number.isFinite(d.getTime())) return { value: d.toISOString(), sourceField: field };
      }
    } catch (_n) {}
    const d = new Date(String(raw));
    if (Number.isFinite(d.getTime())) return { value: d.toISOString(), sourceField: field };
  }
  return { value: null, sourceField: null };
}
