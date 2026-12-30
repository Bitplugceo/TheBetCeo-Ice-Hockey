/* PART of index.html. */

 
 
let _liveTickTimer = null;
 
function parseClockToSeconds(clockStr) {
  if (!clockStr || clockStr === "HALF") return null;
const t = String(clockStr).trim(), two = /^(\d+):([0-5]?\d(?:\.\d+)?)$/.exec(t);
if (two) return Number(two[1]) * 60 + Math.floor(Number(two[2]));
return /^\d+(?:\.\d+)?$/.test(t) ? Number(t) : null;
}
 
function secondsToClock(secs) {
  const safe = Number.isFinite(Number(secs)) ? Math.max(0, Math.floor(Number(secs))) : 0;
const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
 
 
const g_ihLiveQ = new Map();  

 
 
function ihLiveRemember(eid, comp) {
   
  try {
    const cs = (comp && comp.competitors) || [];
const nh = cs.find(c => c.homeAway === "home"), na = cs.find(c => c.homeAway === "away");
if (!!nh !== !!na) return;
const h = nh || cs[0], a = na || cs[1];
const v = x => { const n = parseFloat(x && typeof x === "object" ? (x.value ?? x.displayValue) : x); return Number.isFinite(n) ? n : null; };
    const qh = ((h && h.linescores) || []).map(v), qa = ((a && a.linescores) || []).map(v);
    const old = g_ihLiveQ.get(String(eid)) || {}, keep = (now, was) => Array.from({ length: Math.max(now.length, (was || []).length) }, (_x, i) => now[i] != null ? now[i] : was && was[i] != null ? was[i] : null);
if (qh.length || qa.length) g_ihLiveQ.set(String(eid), {
home: keep(qh, old.home),
away: keep(qa, old.away)
});
  } catch (_e) {}
}

 
 
 
function ihLeagueDisplayName(key) {
  const k = String(key || "");
  try {
    const o = document.querySelector('#leagueSelect option[value="' + k.replace(/"/g, '') + '"]');
    if (o && o.textContent) return o.textContent.trim();
    const c = JSON.parse(localStorage.getItem("IH_SR_HOCKEY_LEAGUES_V1") || "null");
    const row = c && Array.isArray(c.rows) ? c.rows.find(function (r) { return "ih_" + r.id === k; }) : null;
    if (row) return row.category + " — " + row.name;
    if (typeof ihLeagueNameFallback === "function") { const nm = ihLeagueNameFallback(k); if (nm) return nm; }
  } catch (_e) {}
  return k;
}

function ihLiveEffectivePeriod(info) {
  const regP = getLeagueRegulationPeriods((info && info.league) || "");
  if (regP !== 3) return 0;
  const raw = Number(info && info.period || 0);
  if (Number.isInteger(raw) && raw > 0 && raw <= regP + 100) return raw;
  const qs = g_ihLiveQ.get(String(info && info.eventId || "")) || info && info.qScores || {};
  const h = Array.isArray(qs.home) ? qs.home : [], a = Array.isArray(qs.away) ? qs.away : [];
  const n = Math.max(h.length, a.length);
  return n > 0 && n <= regP + 100 ? n : 0;
}
 
 
/* the live score is saved home team first; both screens name the match Team A first */
function ihLiveTeamAIsAway(p) {
  const fm = p && p.snapshot && p.snapshot.fixtureMeta;
  return !!fm && fm.homeAwayReversedWarning === true && !!p.homeId && String(p.homeId) === String(fm.awayId || "");
}
function ihLiveNormalizeInfo(info) {
  if (!info || typeof info !== "object") return info;
  const league = normalizeLeagueKey(info.league || "");
  return league === info.league ? info : { ...info, league };
}
 
 
function ihLiveOvertimeLabel(overtimeNumber) {
  const n = Number(overtimeNumber);
  if (!Number.isInteger(n) || n < 1) return "";
  return n === 1 ? "OT" : `${n}OT`;
}
