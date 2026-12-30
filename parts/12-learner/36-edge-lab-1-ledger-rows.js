/* PART of index.html. Inside ihEdgeLabModule, piece 1 of 3. */
(function ihEdgeLabModule() {
  "use strict";
  if (typeof window === "undefined" || window.ihEdgeLab) return;
  window.ihTrackerHistoryMeta = function (st) { return ihTrackerHistoryMeta(st); };
  function ihTrackerHistoryMeta(state) {
    var st = state || (typeof AppState !== "undefined" && AppState.tracker && AppState.tracker.state) || {};
    var archivedCount = Array.isArray(st.archivedPicks) ? st.archivedPicks.length : 0;
    var archiveLimit = (typeof TRACKER_ARCHIVED_LIMIT === "number" && TRACKER_ARCHIVED_LIMIT) || 3000;
    var ledger = st.lifetimeLedger && typeof st.lifetimeLedger === "object" ? st.lifetimeLedger : {};
    var entries = ledger.entries && typeof ledger.entries === "object" ? Object.keys(ledger.entries).length : 0;
    return { historyScope: "retained_pool_plus_lifetime_ledger", historyComplete: ledger.baseline === "fresh", lifetimeCoverageSince: ledger.since || null,
      ledgerBaseline: ledger.baseline || "", ledgerEntries: entries, archiveLimit: archiveLimit, archivedRetained: archivedCount,
      archiveAtLimit: archiveLimit > 0 && archivedCount >= archiveLimit };
  }
  var DAY = 86400000;
  var CLV_WINDOW_MIN = 90, CLV_MIN_GAP_MS = 4 * 60000, CLV_MAX_EVENTS = 4, CLV_FRESH_MIN = 45;
  var CFG = {
    z: 1.645, minWin: window.IH_MIN_WIN_RATE,
    lm: { min: 20, recent: 20, recentMax: 0.35 },
    gm: { min: 40, recent: 30, recentMax: 0.37 },
    lg: { min: 30, recent: 20, recentMax: 0.35, noCooldown: true },
    resumeMin: 20, resumeFloor: 0.55, resumeMargin: 0.02, cooldownDays: 28
  };
  /* Design: A league on trial. It is predicted and judged in the background, but nothing of it is played until its own new games prove it: enough different
     games, and a win share that stays above what the usual price needs even without one share of luck. Looked at after 300 games and after every 100 more. */
  var TRIAL = { ih_234: { name: "NHL", from: Date.UTC(2026, 11, 23, 4), games: 300, step: 100, won: 0.524 } };
  var CLV_FIELD = { ft: "225", p1: "__qx_p1", team_a: "227", team_b: "228", q1: "__qx_p1", q1_team_a: "__qx_p1a", q1_team_b: "__qx_p1b", q2: "__qx_p2", q3: "__qx_p3", q4: "__qx_ot", hq: "__qx_hq", lq: "__qx_lq" };
  var CLV_SWAP = { "227": "228", "228": "227", "__qx_p1a": "__qx_p1b", "__qx_p1b": "__qx_p1a" };
  function num(v) { if (typeof v === "number") return isFinite(v) ? v : null; if (typeof v === "string" && v.trim() !== "") { var n = Number(v); return isFinite(n) ? n : null; } return null; }
  function lc(v) { return String(v == null ? "" : v).toLowerCase().trim(); }
function esc(s) {
return String(s == null ? "" : s).replace(/[&<>"']/g, function(c) {
return {
"'": "&#39;", "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function pct(x, d) { return x == null || !isFinite(x) ? "NaN" : (x * 100).toFixed(d == null ? 1 : d) + "%"; }
  function fx(x, d) { return x == null || !isFinite(x) ? "NaN" : Number(x).toFixed(d == null ? 2 : d); }
  function sgn(x, d) { return x == null || !isFinite(x) ? "NaN" : (x > 0 ? "+" : "") + Number(x).toFixed(d == null ? 2 : d); }
  function $(id) { return document.getElementById(id); }
  function label(key) {
    var map = { ft: "FT Total", p1: "P1 Total", team_a: "Team A Total", team_b: "Team B Total", q1: "P1 Total", q2: "P2 Total", q3: "P3 Total", q4: "OT Total", q1_team_a: "Team A P1", q1_team_b: "Team B P1", hq: "Highest Period", lq: "Lowest Period", winner: "Winner", handicap: "Handicap" };
    return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : String(key || "?");
  }
  function wilson(w, n, z) {
    if (!n) return { lo: 0, hi: 1 };
    var p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return { lo: (c - s) / d, hi: (c + s) / d };
  }
  function tally(rows) {
    var t = { n: rows.length, w: 0, l: 0, p: 0, pSum: 0, pN: 0 };
    rows.forEach(function (r) {
      if (r.result === "WIN") t.w++; else if (r.result === "LOSS") t.l++; else t.p++;
      if (r.p != null && r.result !== "PUSH") { t.pSum += r.p; t.pN++; }
    });
    t.dec = t.w + t.l;
    t.wr = t.dec ? t.w / t.dec : null;
    t.avgP = t.pN ? t.pSum / t.pN : null;
    return t;
  }
  function alState() { try { return window.ihALGetState ? window.ihALGetState() : null; } catch (e) { return null; } }
  function pregameOk(b) { return !!(b && num(b.eventDateMs) && num(b.capturedAtMs) && num(b.capturedAtMs) < num(b.eventDateMs) && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning && b.eventId); }
  function settledOk(m) { return !!(m && m.settledAt && isFinite(Date.parse(m.settledAt)) && num(m.actualValue) != null && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))); }
  function normGrade(g) { var s = String(g == null ? "" : g).toUpperCase().trim(); return /^[ABC]/.test(s) ? s.charAt(0) : "NaN"; }
  /* the result of a record, worked out from side, line and score; Winner & Total has two parts and keeps its stored one */
function judged(m, mk) {
var side = String(m.side || "").toUpperCase(), line = num(m.line), v = num(m.actualValue), was = String(m.result).toUpperCase();
if (mk === "w_ou") return was;
if (v == null || (mk !== "winner" && line == null)) return null;
if (side === "OVER" || side === "UNDER") return Math.abs(v - line) < 1e-9 ? "PUSH" : (v > line) === (side === "OVER") ? "WIN" : "LOSS";
if ((side === "TEAM_A" || side === "TEAM_B") && (mk === "winner" || mk === "handicap")) { v += mk === "handicap" ? line : 0; return Math.abs(v) < 1e-9 ? "PUSH" : (v > 0) === (side === "TEAM_A") ? "WIN" : "LOSS"; }
return null;
}
function ledgerRows(state) {
    var bs = state && Array.isArray(state.batches) ? state.batches : [], map = new Map();
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i]; if (!pregameOk(b)) continue;
      var ms = b.markets || [];
      for (var j = 0; j < ms.length; j++) {
        var m = ms[j]; if (!settledOk(m)) continue;
        var play = String(m.decision || "").toUpperCase() === "PLAY";
        var shadow = String(m.gateClass || "") === "AUTO_PAUSE";
        if (!play && !shadow) continue;
        if (!String(m.side || "")) continue;
        var mk = lc(m.marketKey); if (!mk) continue;
        var key = (b.eventKey || b.eventId) + "|" + mk, cap = num(b.capturedAtMs) || 0, old = map.get(key);
        if (old && old.cap >= cap) continue;
var res = judged(m, mk);
if (!res) continue;
map.set(key, { game: String(b.eventKey || b.eventId), own: window.ihOwnFormula(m), league: lc(b.league) || "unknown", market: mk, grade: normGrade(m.confidence), result: res,
p: num(m.winProbability), pushProbability: num(m.pushProbability), edge: num(m.edge), t: num(b.eventDateMs) || 0, settled: Date.parse(m.settledAt), cap: cap, play: play, shadow: shadow });
      }
    }
    var outRows = Array.from(map.values()), rel = releaseEpoch();
    if (rel > 0) outRows = outRows.filter(function (r) { return (r.settled || 0) >= rel; });
    var relScopes = relStore().scopes, relKeys = Object.keys(relScopes);
    if (relKeys.length) outRows = outRows.filter(function (r) {
      var lg = lc(r.league) || "unknown", mk = String(r.market || "");
      var eLm = Number(relScopes["lm|" + lg + "|" + mk]); if (eLm > 0 && (r.settled || 0) < eLm) return false;
      var eGm = Number(relScopes["gm||" + mk]); if (eGm > 0 && (r.settled || 0) < eGm) return false;
      var eLg = Number(relScopes["lg|" + lg + "|"]); if (eLg > 0 && (r.settled || 0) < eLg) return false;
      return true;
    });
    return outRows;
  }
  /* Design: A market is judged by the picks of the formula that plays now. The record keeps every pick. */
  function ownRows(state) { return ledgerRows(state).filter(function (r) { return r.own; }); }
  function winReset(st) { st.win = []; st.wDec = []; st.wW = 0; }
  function winPush(st, r) {
    st.win.push(r);
    if (r.result !== "PUSH") {
      st.wDec.push(r);
      if (r.result === "WIN") st.wW++;
    }
  }
  function triggerFromState(st, cfg) {
    var n = st.wDec.length; if (n < cfg.min) return "";
    var w = st.wW, ci = wilson(w, n, CFG.z);
    if (ci.hi < CFG.minWin) return "won " + w + " of " + n + " (" + pct(w / n, 0) + "), statistically below the minimum win rate (" + pct(CFG.minWin, 0) + ")";
    if (n >= cfg.recent) {
      var last = st.wDec.slice(-cfg.recent), lw = 0;
      for (var i = 0; i < last.length; i++) if (last[i].result === "WIN") lw++;
      if (lw / cfg.recent <= cfg.recentMax) return "only " + lw + " of the last " + cfg.recent + " won";
    }
    return "";
  }
  function triggerCheck(win, cfg) {
    var st = { win: [], wDec: [], wW: 0 };
    win.forEach(function (r) { winPush(st, r); });
    return triggerFromState(st, cfg);
  }
  function recoverCheck(sh) {
    var dec = sh.filter(function (r) { return r.result !== "PUSH"; });
    if (dec.length < CFG.resumeMin) return false;
    var last = dec.slice(-CFG.resumeMin), w = last.filter(function (r) { return r.result === "WIN"; }).length;
    var need = Math.max(CFG.resumeFloor, CFG.minWin + CFG.resumeMargin);
    return w / last.length >= need;
  }
  function replayScope(rows, cfg, nowMs) {
    var st = { status: "ACTIVE", pausedAt: null, reason: "", pauses: 0, sh: [], decidedTotal: 0, note: "" };
    winReset(st);
    var coolMs = CFG.cooldownDays * DAY;
    rows.forEach(function (r) {
      if (r.result !== "PUSH") st.decidedTotal++;
      if (st.status === "PAUSED" && !cfg.noCooldown && r.settled - st.pausedAt > coolMs) { st.status = "ACTIVE"; winReset(st); st.sh = []; st.note = "probation after " + CFG.cooldownDays + " days"; }
      if (st.status === "ACTIVE") {
        winPush(st, r);
        var why = triggerFromState(st, cfg);
        if (why) { st.status = "PAUSED"; st.pausedAt = r.settled; st.reason = why; st.pauses++; st.sh = []; st.note = ""; }
      } else {
        st.sh.push(r);
        if (st.sh.length >= CFG.resumeMin && recoverCheck(st.sh.slice(-(CFG.resumeMin * 3)))) { st.status = "ACTIVE"; winReset(st); st.sh = []; st.note = "recovered"; st.reason = ""; }
      }
    });
    if (st.status === "PAUSED" && !cfg.noCooldown && nowMs - st.pausedAt > coolMs) { st.status = "ACTIVE"; winReset(st); st.sh = []; st.note = "probation after " + CFG.cooldownDays + " days"; }
    delete st.wDec;
    return st;
  }
  function computeScopes(rows, nowMs) {
    var groups = new Map();
    rows.forEach(function (r) {
      var a = "lm|" + r.league + "|" + r.market, b = "gm||" + r.market, c = "lg|" + r.league + "|";
      if (!groups.has(a)) groups.set(a, { type: "lm", league: r.league, market: r.market, rows: [] });
      if (!groups.has(b)) groups.set(b, { type: "gm", league: "", market: r.market, rows: [] });
      if (!groups.has(c)) groups.set(c, { type: "lg", league: r.league, market: "", rows: [] });
      groups.get(a).rows.push(r); groups.get(b).rows.push(r); groups.get(c).rows.push(r);
    });
    var out = new Map();
    groups.forEach(function (g, key) {
      g.rows.sort(function (x, y) { return x.settled - y.settled || x.t - y.t || x.cap - y.cap; });
      var st = replayScope(g.rows, g.type === "lm" ? CFG.lm : g.type === "lg" ? (CFG.lg || CFG.lm) : CFG.gm, nowMs);
      st.type = g.type; st.league = g.league; st.market = g.market; st.key = key;
      st.label = g.type === "lm" ? (g.league.toUpperCase().replace(/_/g, " ") + " · " + label(g.market)) : g.type === "lg" ? (g.league.toUpperCase().replace(/_/g, " ") + " (whole league)") : (label(g.market) + " (all leagues)");
      st.stats = tally(st.status === "PAUSED" ? st.win : st.win.length ? st.win : g.rows.slice(-20));
      st.shadowStats = tally(st.sh);
      delete st.win; delete st.sh;
      out.set(key, st);
    });
    return out;
  }
  var RELEASE_KEY = "IH_EDGELAB_RELEASE_ALL_V1";
  var RELEASE_ALL_EPOCH = 1796155200000;
  var SCOPE_REL_KEY = "IH_EDGELAB_RELEASE_SCOPES_V1";
  var relChooserOpen = false, relMsg = "";
  function releaseEpoch() { var n = 0; try { n = Number(localStorage.getItem(RELEASE_KEY)) || 0; } catch (e) {} return Math.max(n, RELEASE_ALL_EPOCH); }
  function relStore() { var o = { rev: 0, scopes: {} }; try { var raw = JSON.parse(localStorage.getItem(SCOPE_REL_KEY) || "null"); if (raw && typeof raw === "object" && raw.scopes && typeof raw.scopes === "object") { o.rev = Number(raw.rev) || 0; o.scopes = raw.scopes; } } catch (e) {} return o; }
  function releaseScope(key) { var s = relStore(); s.scopes[String(key)] = Date.now(); s.rev = (Number(s.rev) || 0) + 1; try { localStorage.setItem(SCOPE_REL_KEY, JSON.stringify(s)); } catch (e) {} scopeCache = { sig: "", at: 0, map: new Map() }; return s.scopes[String(key)]; }
  var sigMemo = null;
function scopeSig() {
var s = alState(), batches = s && Array.isArray(s.batches) ? s.batches : [];
if (!(sigMemo && sigMemo.of === batches && sigMemo.n === batches.length && Date.now() - sigMemo.at >= 0 && Date.now() - sigMemo.at < 1000)) sigMemo = { of: batches, n: batches.length, at: Date.now(), sig: scopeSigNow(batches) };
return sigMemo.sig + "@" + releaseEpoch() + "@" + relStore().rev;
}
function scopeSigNow(batches) {
    var tokens = [];
    batches.forEach(function (b) {
      if (!b) return;
      var ms = Array.isArray(b.markets) ? b.markets : [];
      ms.forEach(function (m) {
        if (!m) return;
        tokens.push([ b.league, b.eventDateMs, b.eventDateVerified, b.eventIdVerified, b.eventIdentityVerified, b.homeAwayReversedWarning, m.line, m.pushProbability, m.confidence, m.edge, b.eventKey || b.eventId || "", m.marketKey || "", m.decision || "", m.gateClass || "", m.side || "",
          m.result || "", m.settledAt || "", m.actualValue == null ? "" : m.actualValue,
          m.winProbability == null ? "" : m.winProbability, b.capturedAtMs || ""].map(String).join("|") );
      });
    });
    tokens.sort(); var hash = 2166136261, body = tokens.join("\n");
    for (var i = 0; i < body.length; i++) { hash ^= body.charCodeAt(i); hash = Math.imul(hash, 16777619); }
    return batches.length + "@" + (hash >>> 0).toString(16) + "@" + releaseEpoch() + "@" + relStore().rev;
  }
  function releaseAll() {
    var at = Date.now();
    try { localStorage.setItem(RELEASE_KEY, String(at)); } catch (e) {}
    scopeCache = { sig: "", at: 0, map: new Map() };
    return at;
  }
  var scopeCache = { sig: "", at: 0, map: new Map() };
  var asyncRefresher = null;
  function scopes(force) {
    var s = alState(), sig = scopeSig(), now = Date.now();
    if (!force && scopeCache.sig === sig && now - scopeCache.at < 90000) return scopeCache.map;
    var had = parseInt(scopeCache.sig, 10) || 0, has = parseInt(sig, 10) || 0;
    if (!force && scopeCache.at && asyncRefresher && had * 10 >= has * 9) { try { asyncRefresher(); } catch (_e) {} return scopeCache.map; }
    var map = new Map();
    try { map = computeScopes(ownRows(s), now); } catch (e) { try { console.warn("edge-lab scopes failed", e); } catch (_e) {} scopeCache = { sig: "", at: 0, map: scopeCache.good ? scopeCache.map : new Map(), good: scopeCache.good === true, error: true }; return scopeCache.map; }
    scopeCache = { sig: sig, at: now, map: map, good: true };
    return map;
  }
  function trialOf(lg, rows) {
    var T = TRIAL[lg]; if (!T) return null;
    var list = rows.filter(function (r) { return r.league === lg && r.settled >= T.from && r.result !== "PUSH"; }).sort(function (a, b) { return a.settled - b.settled || a.t - b.t; }), seen = {}, games = 0, won = 0, open = false, next = T.games;
    list.forEach(function (r, i) {
      if (!seen[r.game]) { seen[r.game] = 1; games++; } if (r.result === "WIN") won++;
      if (!open && games >= next && (i + 1 === list.length || list[i + 1].game !== r.game)) { if (won / (i + 1) - 0.5 / Math.sqrt(games) >= T.won) open = true; else next = games + T.step; }
    });
    return { league: lg, name: T.name, open: open, games: games, need: next, n: list.length, won: won, share: list.length ? won / list.length : null, from: T.from,
      reason: "on trial until its own games prove it: " + games + " of " + next + " new games judged" + (list.length ? ", " + pct(won / list.length) + " of " + list.length + " picks won" : "") + "; clearly more than " + pct(T.won) + " is needed" };
  }
