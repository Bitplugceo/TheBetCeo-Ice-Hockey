/* PART of index.html. */
function ihALNormCbEventId(v) {
  const t = String(v == null ? "" : v).trim().replace(/^sr:match:/i, "");
  return /^\d{1,12}$/.test(t) ? t : "";
}
function ihALStashKey(league, eventId, teamAName, teamBName) {
return JSON.stringify([league, eventId, teamAName, teamBName].map(function(s) {
return String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
}));
}

/* Design: the lines of a match come from the fixture list already on the phone, with no request at all while it is less than
   5 minutes old. An older list still tells which game it is, and that one game is asked for. Only a game the list does not
   have makes the page read the list again. */
/* LOCKED INPUT ihAutoResolveSportyEvent: owner order, do not change. */
async function ihAutoResolveSportyEvent(o) {
const now = Date.now(), selection = ihSportySelectionSnapshot(), same = () => ihSportySelectionStillCurrent(selection);
const superseded = { ok: false, superseded: true, reason: "A newer fixture was selected" };
if (o.startMs && o.startMs <= now) return { ok: false, reason: "match already started — no pre-match lines" };
const verify = (res, hit) => {
const d = res && res.data, sh = String(d && d.homeTeamName || ""), sa = String(d && d.awayTeamName || "");
if (!sh || !sa) return null;
const direct = ihStrictTeamNameMatch(o.engA, sh) && ihStrictTeamNameMatch(o.engB, sa), rev = ihStrictTeamNameMatch(o.engA, sa) && ihStrictTeamNameMatch(o.engB, sh);
if (!direct && !rev && !hit.exact) return null;
const ts = Number(d.estimateStartTime) || 0;
if (!(ts > now) || o.startMs && Math.abs(ts - o.startMs) > (hit.exact ? 6 : 2) * 36e5) return null;
return { ok: true, data: d, stale: res.stale === true, quoteAgeMs: res.quoteAgeMs, swapped: ihBookmakerEngineSidesReversed(sh, sa, o.engA, o.engB, false), eventId: String(hit.event.eventId || ""), hit: hit };
};
const fromList = (list, hit, maxAgeMs) => {
const ev = hit.event, at = Number(ev.__at) || Number(list.at) || 0;
if (!Array.isArray(ev.markets) || !ev.markets.length || !(now >= at && now - at <= maxAgeMs)) return null;
/* Design: List lines older than 45 minutes are shown, but a prediction reads fresh ones first. */
const age = Number(ev.linesAt) > 0 ? Math.max(0, now - Number(ev.linesAt)) : 0;
if (age > 45 * 6e4 && maxAgeMs <= IH_SP_LIST_TTL) return null;
const v = verify(ihSportyPageEvent({ data: ev, provider: ev.provider, quoteAgeMs: age, stale: age > 45 * 6e4 }, ev, at), hit);
return v ? Object.assign(v, { how: "list" }) : null;
};
let list = _ihSpListCache, hit = list ? ihListedEvent(list.events, o) : null;
if (!hit) {
try {
list = await ihSportyGetList(ihWorkerBase(), IH_SP_LOOKUP_PAGES, !!list && now - Number(list.at || 0) > 6e4);
} catch (e) {
return same() ? { ok: false, reason: String(e && e.message || e || "line feed request failed").slice(0, 140) } : superseded;
}
if (!same()) return superseded;
hit = ihListedEvent(list.events, o);
if (!hit) {
const sr = String(o.srId || "").replace(/^sr:match:/, "").trim();
if (/^\d{1,12}$/.test(sr)) {
try {
const directHit = { event: { eventId: "sr:match:" + sr }, memKey: "sr|" + sr, exact: true };
const dv = verify(await ihSportyFetchEvent(directHit.event, directHit.memKey), directHit);
if (!same()) return superseded;
if (dv) return Object.assign(dv, { how: "event" });
} catch (_directErr) { if (!same()) return superseded; }
}
return { ok: false, notListed: list.complete === true, reason: list.complete === true ? "this match is not in the line feed yet" : "part of the line feed did not load, and this match was not in the rest" };
}
}
const quick = fromList(list, hit, IH_SP_LIST_TTL);
if (quick) return quick;
let why = "no market lines returned";
try {
const v = verify(await ihSportyFetchEvent(hit.event, hit.memKey), hit);
if (!same()) return superseded;
if (v) return Object.assign(v, { how: "event" });
why = "the listed game does not match these teams";
} catch (e) {
if (!same()) return superseded;
why = String(e && e.message || e).slice(0, 140);
}
return fromList(list, hit, IH_LINES_MAX_AGE_MS) || { ok: false, reason: why };
}
/* END LOCKED INPUT */
