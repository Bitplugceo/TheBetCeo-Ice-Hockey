/* PART of index.html. */


/* LOCKED INPUT hockeyPeriodGoals: owner order, do not change. */
function hockeyPeriodGoals(scoreObj) {
  const num = function (v) { if (v === null || v === undefined || v === "") return NaN; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : NaN; };
  const o = scoreObj && typeof scoreObj === "object" ? scoreObj : {};
  const p = [num(o.period1), num(o.period2), num(o.period3)];
  const ot = num(o.overtime);
  const so = num(o.penalties);
  const periodsComplete = p.every(Number.isFinite);
  let regulation = periodsComplete ? p[0] + p[1] + p[2] : num(o.normaltime);
  return { p: p, ot: ot, shootout: so, periodsComplete: periodsComplete, regulation: regulation };
}
/* END LOCKED INPUT */

const SR_GISMO_BASE = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
const SR_HOCKEY_SPORT_ID = 4;
const _srCache = new Map();
const _srInflight = new Map();
const SR_CACHE_MAX = 250;
function srGismoErrorMessage(status, body, fallback) {
  const raw = String(body || "").trim();
  if (raw.charAt(0) === "<" || /<!doctype html|<html/i.test(raw.slice(0, 300))) return "Sportradar returned an HTML challenge/page instead of JSON (HTTP " + status + ").";
  if (status === 429) return "Sportradar rate-limited the request (HTTP 429). Retry after a short pause.";
  if (status >= 500) return "Sportradar server error (HTTP " + status + ").";
  return fallback || ("Sportradar HTTP " + status);
}
/* LOCKED INPUT srGet: owner order, do not change. */
async function srGet(path, maxAgeMs, timeoutMs) {
  path = String(path || "").replace(/^\/+/, "");
  if (!path || /(?:^|\/)undefined(?:\/|$)|(?:^|\/)null(?:\/|$)/i.test(path) || /[?#\s]/.test(path)) throw new Error("Sportradar request blocked: invalid endpoint path.");
  const ttl = Number.isFinite(Number(maxAgeMs)) ? Math.max(0, Number(maxAgeMs)) : 120000;
  const hit = _srCache.get(path);
  if (ttl > 0 && hit && Date.now() - hit.at < ttl) return hit.data;
  /* a running request is shared only within the same action: stopping one action never stops the other */
  const running = _srInflight.get(path), action = window.__abortSignal || null;
  if (running && running.action === action) return running.request;
  const request = (async function () {
    let lastError = null;
    const maxAttempts = 3;
    const operationSignal = action;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (operationSignal && operationSignal.aborted) {
        const canceled = new Error("Sportradar request cancelled because the selected match or fetch operation changed.");
        canceled.name = "AbortError";
        throw canceled;
      }
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeout = Number(timeoutMs) > 0 ? Number(timeoutMs) : 15000;
      let timedOut = false, externallyAborted = false;
      const timer = ctrl ? setTimeout(function () { timedOut = true; ctrl.abort(); }, timeout) : null;
      let outerAbort = null;
      try {
        if (operationSignal && ctrl) {
          outerAbort = function () { externallyAborted = true; ctrl.abort(); };
          operationSignal.addEventListener("abort", outerAbort, { once: true });
        }
        const response = await fetch(SR_GISMO_BASE + path, {
          signal: ctrl ? ctrl.signal : undefined,
          cache: "no-store",
          headers: { Accept: "application/json" },
          credentials: "omit"
        });
        const body = await response.text();
        if (!response.ok) {
          const e = new Error(srGismoErrorMessage(response.status, body));
          e.status = response.status;
          const retryAfter = Number(response.headers && response.headers.get ? response.headers.get("Retry-After") : NaN);
          if (Number.isFinite(retryAfter) && retryAfter > 0) e.retryAfterMs = Math.min(10000, retryAfter * 1000);
          throw e;
        }
        let payload;
        try { payload = JSON.parse(body); }
        catch (_parseError) { throw new Error(srGismoErrorMessage(response.status, body, "Sportradar returned invalid JSON.")); }
        const doc = payload && Array.isArray(payload.doc) ? payload.doc[0] : null;
        if (!doc || doc.event === "exception") {
          const providerMessage = doc && doc.data && (doc.data.message || doc.data.error);
          throw new Error("Sportradar response did not contain usable Gismo data" + (providerMessage ? ": " + String(providerMessage) : "."));
        }
        const data = doc.data;
        if (data == null) throw new Error("Sportradar returned an empty data payload for " + path + ".");
        if (ttl > 0) {
          _srCache.set(path, { at: Date.now(), data: data });
          if (_srCache.size > SR_CACHE_MAX) {
            const oldest = Array.from(_srCache.entries()).sort(function (a, b) { return a[1].at - b[1].at; });
            for (let i = 0; i < Math.max(1, _srCache.size - SR_CACHE_MAX); i++) _srCache.delete(oldest[i][0]);
          }
        }
        try {
          window.__ihSportradarRequestState = window.__ihSportradarRequestState || {};
          window.__ihSportradarRequestState[path] = { ok: true, at: Date.now(), attempt: attempt + 1, cached: false };
        } catch (_diagError) {}
        return data;
      } catch (err) {
        if (externallyAborted || (operationSignal && operationSignal.aborted)) {
          const canceled = new Error("Sportradar request cancelled because the selected match or fetch operation changed.");
          canceled.name = "AbortError";
          throw canceled;
        }
        if (timedOut || (err && err.name === "AbortError")) {
          const timeoutError = new Error("Sportradar request timed out after " + timeout + " ms: " + path);
          timeoutError.name = "TimeoutError";
          lastError = timeoutError;
        } else lastError = err;
        const retryable = lastError && (lastError.status === 429 || lastError.status >= 500 || lastError.name === "TypeError" || lastError.name === "TimeoutError");
        if (!retryable || attempt === maxAttempts - 1) break;
        const delay = lastError.retryAfterMs || Math.min(5000, 400 * Math.pow(2, attempt));
        await new Promise(function (resolve) { setTimeout(resolve, delay); });
      } finally {
        if (timer) clearTimeout(timer);
        if (outerAbort && operationSignal) operationSignal.removeEventListener("abort", outerAbort);
      }
    }
    try {
      window.__ihSportradarRequestState = window.__ihSportradarRequestState || {};
      window.__ihSportradarRequestState[path] = { ok: false, at: Date.now(), error: String(lastError && lastError.message || lastError || "request failed") };
    } catch (_diagError) {}
    throw lastError || new Error("Sportradar request failed without a usable response.");
  })();
  const mine = { request: request, action: action };
  _srInflight.set(path, mine);
  try { return await request; }
  finally { if (_srInflight.get(path) === mine) _srInflight.delete(path); }
}
/* END LOCKED INPUT */

function srHockeyStatusText(m) {
  const vals = [];
  const add = function (v) {
    if (v == null) return;
    if (typeof v === "string" || typeof v === "number") vals.push(String(v));
    else if (typeof v === "object") [v.name, v.description, v.short_name, v.shortName, v.value, v.status, v.type].forEach(add);
  };
  add(m && m.status); add(m && m.matchstatus); add(m && m.status_name);
  return vals.join(" ").toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

function srHockeyNotPlayed(m) {
  if (!m) return false;
  return !!(m.postponed || m.cancelled || m.canceled || m.abandoned || m.walkover) || /postpon|cancel|abandon|walkover/.test(srHockeyStatusText(m));
}

function srHockeyIsEnded(m) {
  if (!m || srHockeyNotPlayed(m) || m.interrupted === true) return false;
  const sid = m.status && typeof m.status === "object" ? Number(m.status._id) : NaN;
  if ([100, 110, 120].indexOf(sid) !== -1) return true;
  const text = srHockeyStatusText(m);
  if (/\b(interrupt|delay|suspend|live|started|in progress|not started|scheduled|created|period|pause|break|intermission)\b/.test(text)) return false;
  const per = m.periods && typeof m.periods === "object" ? m.periods : {};
  const ftHome = per.ft ? Number(per.ft.home) : NaN;
  const ftAway = per.ft ? Number(per.ft.away) : NaN;
  const hasFtScore = Number.isFinite(ftHome) && Number.isFinite(ftAway);
  const resultObj = m.result && typeof m.result === "object" ? m.result : {};
  const hasWinner = resultObj.winner === "home" || resultObj.winner === "away";
  const resultPeriod = String(resultObj.period || "").toLowerCase();
  if (hasFtScore && (hasWinner || resultPeriod === "nt" || resultPeriod === "ot" || resultPeriod === "ap" || resultPeriod === "aet" || resultPeriod === "p")) return true;
  if (String(m.matchstatus || "") === "result") return true;
  return /\b(ended|closed|complete|completed|finished|final|result|after overtime|after ot|after penalties|aot|aet)\b/.test(text);
}

/* LOCKED INPUT srMatchToHockeyEvent: owner order, do not change. */
function srMatchToHockeyEvent(m) {
  if (!m || !m.teams || !m.teams.home || !m.teams.away) return null;
  const matchId = [m._id, m.id].find(function (value) { return value != null && String(value).trim() !== "" && !/^(undefined|null)$/i.test(String(value).trim()); });
  if (matchId == null) return null;
  const res = m.result || {}, per = m.periods || {};
  const num = function (v) { if (v === null || v === undefined || v === "") return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };
  const ended = srHockeyIsEnded(m), notPlayed = srHockeyNotPlayed(m);
  const text = srHockeyStatusText(m);
  const periodNo = Number(m.p) || 0;
  const live = !ended && !notPlayed && (String(m.matchstatus || "") === "live" || periodNo > 0 || /period|pause|break|intermission|overtime|penalt/.test(text));
  const scoreOf = function (k) {
    const g = function (key) { return per[key] ? num(per[key][k]) : null; };
    const p1 = g("p1"), p2 = g("p2"), p3 = g("p3");
    const ftReg = g("ft"), otRun = g("ot"), apRun = g("ap");
    let ot = null, so = null;
    if (otRun !== null && ftReg !== null) ot = Math.max(0, otRun - ftReg);
    if (apRun !== null) so = Math.max(0, apRun - (otRun !== null ? otRun : (ftReg !== null ? ftReg : 0)));
    Object.keys(per).forEach(function (key) {
      if (otRun === null && /^(ot\d+|p[4-9])$/.test(key)) { const v = g(key); if (v !== null) ot = (ot || 0) + v; }
      else if (apRun === null && /^(so|pt|pen|penalties)$/.test(key)) { const v = g(key); if (v !== null) so = v; }
    });
    let cur = num(res[k]);
    if (cur === null && per.ft) cur = num(per.ft[k]);
    const sc = { current: cur, display: cur, period1: p1, period2: p2, period3: p3 };
    if (ot !== null) sc.overtime = ot;
    if (so !== null) sc.penalties = so;
    if (p1 !== null && p2 !== null && p3 !== null) sc.normaltime = p1 + p2 + p3;
    else if (ftReg !== null && (otRun !== null || apRun !== null || String(res.period || "").toLowerCase() === "nt")) sc.normaltime = ftReg;
    return sc;
  };
  const hs = scoreOf("home"), as = scoreOf("away");
  const wentSO = hs.penalties != null || as.penalties != null || /penalt|shootout/.test(text);
  const wentOT = wentSO || hs.overtime != null || as.overtime != null || /overtime|after ot|aot|aet/.test(text);
  const periodText = /pause|break|intermission/.test(text) ? "Pause" : periodNo === 1 ? "1st period" : periodNo === 2 ? "2nd period" : periodNo === 3 ? "3rd period" : periodNo >= 4 ? "Overtime" : (m.status && m.status.name) || "";
  const type = notPlayed ? (/cancel|abandon/.test(text) || m.cancelled || m.canceled || m.abandoned ? "canceled" : "postponed") : ended ? "finished" : live ? "inprogress" : "notstarted";
  const description = ended ? (wentSO ? "Ended after penalties" : wentOT ? "Ended after overtime" : "Ended") : live ? periodText : notPlayed ? type : "Not started";
  const ti = m.timeinfo || {};
  const played = Number(ti.played);
  const plen = (Number(m.periodlength) || 20) * 60;
  let periodStart;
  if (live && Number.isFinite(played) && ti.played != null && periodNo > 0 && !/pause|break|intermission/.test(text)) {
    const elapsed = Math.max(0, played - Math.min(periodNo - 1, 3) * plen);
    periodStart = Math.floor(Date.now() / 1000 - elapsed);
  }
  const tm = function (t) {
    const teamId = [t.uid, t._id, t.id].find(function (value) { return value != null && String(value).trim() !== "" && !/^(undefined|null)$/i.test(String(value).trim()); });
    return { id: teamId == null ? "" : String(teamId), name: t.mediumname || t.name || "", shortName: t.name || "", nameCode: t.abbr || "" };
  };
  const venueRaw = m.venue || m.stadium || m.arena || {};
  const ev = {
    id: String(matchId), startTimestamp: Number(m.time && m.time.uts) || 0,
    status: { type: type, description: description, finished: ended },
    tournament: { name: m._tournamentName || "", category: { name: "", sport: { slug: "ice-hockey" } }, uniqueTournament: { id: m._utid != null ? String(m._utid) : "", name: m._tournamentName || "" } },
    homeTeam: tm(m.teams.home), awayTeam: tm(m.teams.away), homeScore: hs, awayScore: as,
    seasonId: m._seasonid != null ? String(m._seasonid) : "",
    neutral: m.neutralground === true,
    winnerSide: m.result && (m.result.winner === "home" || m.result.winner === "away") ? m.result.winner : null,
    venue: typeof venueRaw === "string" ? { name: venueRaw } : { name: venueRaw.name || venueRaw.fullName || "", stadium: { name: venueRaw.name || "" }, city: { name: (venueRaw.city && venueRaw.city.name) || venueRaw.city || "" }, country: { name: (venueRaw.country && venueRaw.country.name) || venueRaw.country || "" } },
  };
  if (periodStart) ev.time = { currentPeriodStartTimestamp: periodStart };
  return ev;
}
/* END LOCKED INPUT */

function hockeyEventToCompetition(ev) {
  if (!ev || typeof ev !== "object") return null;
  const type = String(ev.status?.type || "").toLowerCase();
  const desc = String(ev.status?.description || "");
  const dl = desc.toLowerCase();
  const finished = type === "finished" || ev.status?.finished === true;
  const live = type === "inprogress";
  const cancelled = type === "canceled" || type === "cancelled";
  const postponed = type === "postponed";
  const state = finished || cancelled ? "post" : live ? "in" : "pre";
  const mk = function (sideKey, teamKey, homeAway) {
    const sc = ev[sideKey] || {};
    const pg = hockeyPeriodGoals(sc);
    const lines = [];
    const _pgLast = pg.p.map(function (v) { return Number.isFinite(v); }).lastIndexOf(true), _pgGap = pg.p.slice(0, _pgLast + 1).some(function (v) { return !Number.isFinite(v); });
    if (!_pgGap) pg.p.forEach(function (v) { if (Number.isFinite(v)) lines.push({ value: v }); });
    if (lines.length === 3 && Number.isFinite(pg.ot)) lines.push({ value: pg.ot });
    const cur = hockeyFinalGoals(sc);
    const t = ev[teamKey] || {};
    return {
      homeAway: homeAway, winner: undefined,
      score: Number.isInteger(cur) ? String(cur) : "",
      linescores: lines,
      team: { id: String(t.id == null ? "" : t.id), displayName: t.name || "", shortDisplayName: t.shortName || t.name || "", name: t.name || "", abbreviation: t.nameCode || "" },
    };
  };
  const home = mk("homeScore", "homeTeam", "home"), away = mk("awayScore", "awayTeam", "away");
  if (finished && home.score !== "" && away.score !== "" && Number.isInteger(Number(home.score)) && Number.isInteger(Number(away.score))) {
    home.winner = Number(home.score) > Number(away.score); away.winner = Number(away.score) > Number(home.score);
  }
  if (finished && ev.winnerSide) { home.winner = ev.winnerSide === "home"; away.winner = ev.winnerSide === "away"; }
  let period = 0;
  if (/1st/.test(dl)) period = 1; else if (/2nd/.test(dl)) period = 2; else if (/3rd/.test(dl)) period = 3; else if (/overtime|extra/.test(dl)) period = 4;
  /* Design: the number of periods in the list says nothing, a feed may send zeros for periods not played yet. Without a period word it is the last period with goals. */
  const intermission = live && /pause|break|intermission/.test(dl);
  if (!period && live) { period = 1; [home, away].forEach((s) => s.linescores.forEach((x, i) => { if (x.value > 0 && i + 1 > period) period = i + 1; })); }
  const shootout = /penalt|shootout/.test(dl);
  const name = cancelled ? "STATUS_CANCELED" : postponed ? "STATUS_POSTPONED" : finished ? (shootout ? "STATUS_FINAL_SO" : /overtime|aot|extra/.test(dl) ? "STATUS_FINAL_OT" : "STATUS_FINAL") : live ? (intermission ? "STATUS_END_PERIOD" : "STATUS_IN_PROGRESS") : "STATUS_SCHEDULED";
  const ts = Number(ev.startTimestamp) || 0;
  return {
    id: String(ev.id == null ? "" : ev.id),
    date: ts ? new Date(ts * 1000).toISOString() : "",
    competitors: [home, away],
    completed: finished,
    status: { period: period, displayClock: (function () {
      const st = Number(ev.time?.currentPeriodStartTimestamp);
      if (!live || intermission || !Number.isFinite(st) || st <= 0) return "";
      const el = Math.max(0, Math.min(period >= 4 ? 5 * 60 : 20 * 60, Math.floor(Date.now() / 1000 - st)));
      return String(Math.floor(el / 60)).padStart(2, "0") + ":" + String(el % 60).padStart(2, "0");
    })(), type: { state: state, completed: finished, name: name, description: desc, detail: desc, shortDetail: desc } },
    _hockeyFeed: true,
    competitionId: ev.tournament?.uniqueTournament?.id ?? null,
    competitionName: ev.tournament?.uniqueTournament?.name || ev.tournament?.name || "",
  };
}

/* a finished game whose own page has the score but no periods (seen in basketball on 27 December 2026 after an overtime): the match card has them. Only the same game with the same score counts */
function srHasPeriods(m) { return ["p1", "p2", "p3"].every(function (k) { const p = m && m.periods && m.periods[k]; return !!p && [p.home, p.away].every(function (v) { return v != null && String(v).trim() !== "" && Number.isFinite(Number(v)); }); }); }
async function srPeriodsFromCard(m, id) {
  const d = await srGet("stats_match_get/" + encodeURIComponent(id), 60000).catch(function () { return null; }), r = m.result || {}, x = d && d.result || {};
  const same = function (k) { return r[k] == null || Number(r[k]) === Number(x[k]); };
  return d && String(d._id) === id && srHasPeriods(d) && x.home != null && x.away != null && same("home") && same("away") ? Object.assign({}, m, { result: Object.assign({}, r, x), periods: d.periods }) : m;
}
/* LOCKED INPUT fetchHockeyCompetitionForEvent: owner order, do not change. */
async function fetchHockeyCompetitionForEvent(eventId) {
  const id = String(eventId == null ? "" : eventId).trim();
  if (!/^\d+$/.test(id)) return null;
  const d = await srGet("match_info/" + encodeURIComponent(id), 10000);
  let m = d && (d.match || d);
  if (!m || String(m._id) !== id) return null;
  try {
    const ended = srHockeyIsEnded(m); if (ended && !srHasPeriods(m)) m = await srPeriodsFromCard(m, id);
    const r = m.result || {};
    if ((r.home == null || r.away == null || !srHasPeriods(m)) && ended && m._seasonid != null) {
      const fx = await srGet("stats_season_fixtures2/" + m._seasonid + "/1", 120000).catch(function () { return null; });
      const hit = fx && Array.isArray(fx.matches) ? fx.matches.find(function (x) { return String(x && x._id) === id; }) : null;
      if (hit && hit.result && ["home", "away"].every(function (k) { return r[k] == null || Number(r[k]) === Number(hit.result[k]); })) return hockeyEventToCompetition(srMatchToHockeyEvent(Object.assign({}, m, { result: hit.result, periods: hit.periods || m.periods })));
    }
  } catch (_fb) {}
  return hockeyEventToCompetition(srMatchToHockeyEvent(m));
}
/* END LOCKED INPUT */
