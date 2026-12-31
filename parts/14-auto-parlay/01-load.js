/* PART of index.html. Inside , piece 1 of 7. */




 
(function (root) {
  "use strict";
  var LS_KEY = "IH_AUTOPARLAY_V1";
  var S = null;
  var ctx = { want: false, running: false, wake: null, loadedKey: "", lastErr: "", fullView: false };
  root.__apRunning = function () { return !!ctx.running; };

   
  function $(id) { return document.getElementById(id); }
   
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
   
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
   
  function fin(x) { return (typeof x === "number" && isFinite(x)) || (typeof x === "string" && x.trim() !== "" && isFinite(Number(x))); }
   
  function clampInt(v, lo, hi, d) { var n = parseInt(v, 10); if (!isFinite(n)) return d; return Math.max(lo, Math.min(hi, n)); }
   
  async function waitFor(fn, timeoutMs, stepMs) {
    var t0 = Date.now();
     
    for (;;) {
      var v = null; try { v = fn(); } catch (e) { v = null; }
      if (v) return true;  
      if (Date.now() - t0 > timeoutMs) return false;
      await sleep(stepMs || 150);
    }
  }
   
  function withTimeout(p, ms) { return Promise.race([Promise.resolve(p), sleep(ms).then(function () { return "__timeout__"; })]); }

   
   
  function dayKeyOf(offset) {
    if (typeof getLocalDateKey === "function") return getLocalDateKey(offset);
    var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset);
    return "" + d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
  }
   
  function keyToOffset(key) {
    var m = String(key || "").match(/^(\d{4})(\d{2})(\d{2})$/); if (!m) return NaN;
    var a = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0), b = new Date;
if (a.getMonth() !== Number(m[2]) - 1 || a.getDate() !== Number(m[3])) return NaN;
b.setHours(12, 0, 0, 0);
    return Math.round((a - b) / 86400000);
  }
   
  function startMs(g) {
    var v = g && g.eventDate; if (v == null || v === "") return NaN;
    var t = (typeof ihParseEventTimeMs === "function") ? ihParseEventTimeMs(v) : Date.parse(String(v));
    if (!isFinite(t)) t = Date.parse(String(v).trim().replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2})/, "$1T$2"));  
    return isFinite(t) ? t : NaN;
  }
   
  function hasStarted(g) { var t = startMs(g); return isFinite(t) && t <= Date.now(); }
   
  function fmtTime(g) {
    var t = startMs(g); if (!isFinite(t)) return "NaN";
    try { if (typeof ihFmt12Time === "function") return ihFmt12Time(new Date(t)); } catch (e) {}
    var d = new Date(t), h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
    return (h % 12 || 12) + ":" + m + (h >= 12 ? " PM" : " AM");
  }
   

   
   
/* LOCKED NOTE #27: chosen by the owner, see LOCKED-NOTES.md. */
  function freshCfg() { return { legs: 8, day: 0, allMode: true, leagues: [], minGrade: "B", rankBy: "WIN", ev: "OFF" }; }
   
  function load(srcObj) {
    var s = null;
    if (srcObj && typeof srcObj === "object") s = srcObj;
    else { try { s = JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch (e) { s = null; } }
    if (!s || typeof s !== "object" || s.v !== 1) s = { v: 1 };
    s.cfg = Object.assign(freshCfg(), s.cfg && typeof s.cfg === "object" ? s.cfg : {});
    s.cfg.legs = clampInt(s.cfg.legs, 1, 50, 8);
    s.cfg.day = s.cfg.day === 1 ? 1 : 0;
    if (!Array.isArray(s.cfg.leagues)) s.cfg.leagues = [];
    s.cfg.leagues = s.cfg.leagues.filter(function (v, i, a) { return typeof v === "string" && v && a.indexOf(v) === i; });
    s.cfg.allMode = s.cfg.allMode !== false;
    s.cfg.minGrade = ["C", "B", "A"].indexOf(s.cfg.minGrade) >= 0 ? s.cfg.minGrade : "B";
     
    /* Design: saved predictions have no age limit here; a game is read again only when one of its lines moves */
    delete s.cfg.ttlH; delete s.cfg.diversify; delete s.cfg.skipNegEv; delete s.cfg.onlyPriced; delete s.odds;
    s.cfg.rankBy = s.cfg.rankBy === "TIME" ? "TIME" : "WIN";
    s.cfg.ev = SlipMix.level(s.cfg.ev);
    s.savedMin = Number(s.savedMin) || 0;
    if (!s.games || typeof s.games !== "object" || Array.isArray(s.games)) s.games = {};
    s.run = Object.assign({ active: false, discovered: {}, info: {} }, s.run && typeof s.run === "object" ? s.run : {});
    s.run.active = false;  
    if (!s.run.discovered || typeof s.run.discovered !== "object" || Array.isArray(s.run.discovered)) s.run.discovered = {};
    if (!s.run.info || typeof s.run.info !== "object" || Array.isArray(s.run.info)) s.run.info = {};
     
    var cutoff = dayKeyOf(-1);
    /* what was asked on days that are over goes too */
    [s.run.discovered, s.run.info].forEach(function (o) { Object.keys(o).forEach(function (k) { if (String(k).split("|").pop() < cutoff) delete o[k]; }); });
    Object.keys(s.games).forEach(function (k) { var g = s.games[k]; if (!g || !g.dayKey || String(g.dayKey) < cutoff || String(g.dayKey) > dayKeyOf(1)) delete s.games[k]; else if (["pending", "play", "noplay", "projection", "nodata", "noline", "error", "gone", "started"].indexOf(g.status) < 0) apWaitAgain(g); });
    /* Design: ice hockey plays the middle line only (the owner's order of 22 Dec 2026). Games filled before that and not started yet are filled again, once and by
       themselves when the window opens. No pick is forced: the lowest grade stays B, and a "C" this step had set by itself goes back to it once. */
    if (s.lineRule !== "mid" && s.lineRule !== "mid-b") {
      s.refill = {};
      Object.keys(s.games).forEach(function (k) { var g = s.games[k]; if (["play", "noplay", "projection"].indexOf(g.status) < 0 || hasStarted(g)) return; g.status = "pending"; g.err = ""; g.best = null; g.alts = []; g.projections = []; s.refill[g.dayKey] = 1; });
    } else if (s.lineRule === "mid" && s.cfg.minGrade === "C") s.cfg.minGrade = "B";
    s.lineRule = "mid-b"; apForMode(s);
     
     
    return s;
  }
  /* Design: games filled in the other mode, or before this rule, are filled again: what the table shows always belongs to the mode on the button. Started games stay. */
  /* a game made in the other mode is an ordinary game that waits again */
  function apWaitAgain(g) {
    g.status = "pending"; g.err = ""; g.best = null; g.alts = []; g.projections = []; g.__shadowFastCandidate = true;
    [ "src", "light", "shadowBatchId", "shadowCapturedAtMs", "nPlays", "sidesTurned", "pub", "svAt", "sig", "forgot" ].forEach(function(k) { delete g[k]; });
  }
  function apForMode(s) {
    if (s.rule === engineRule.tag()) return false; s.refill = s.refill || {};
    Object.keys(s.games).forEach(function (k) { var g = s.games[k]; if (!g || ["play", "noplay", "projection"].indexOf(g.status) < 0 || hasStarted(g)) return; apWaitAgain(g); s.refill[g.dayKey] = 1; });
    s.rule = engineRule.tag(); return true;
  }
  document.addEventListener("engine-mode", function () { try { if (S && apForMode(S)) save(); if ($("apModal")) { render(); fillSoon(); } } catch (_m) {} });
   
  

  var IDB_NAME = "IH_AUTOPARLAY_DB", IDB_STORE = "kv", _idbP = null, _idbLatest = null, _idbT = null, _lsFailed = false;
  function idbOpen() {
    if (_idbP) return _idbP;
    _idbP = Promise.resolve(root.__ihNamespaceMigration).then(function () {
      return new Promise(function (res, rej) {
        try {
          var rq = root.indexedDB.open(IDB_NAME, 1);
          rq.onupgradeneeded = function () { try { rq.result.createObjectStore(IDB_STORE); } catch (e) {} };
          rq.onsuccess = function () { rq.result.onclose = function () { _idbP = null; }; res(rq.result); };
          rq.onerror = function () { rej(rq.error || new Error("IndexedDB open failed")); };
          rq.onblocked = function () { rej(new Error("IndexedDB blocked")); };
        } catch (e) { rej(e); }
      });
    });
    _idbP.catch(function () { _idbP = null; });
    return _idbP;
  }
  function idbPut(json) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(json, LS_KEY);
        tx.oncomplete = function () { res(); };
        tx.onerror = tx.onabort = function () { rej(tx.error || new Error("IndexedDB write failed")); };
      });
    });
  }
  function idbGet() {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        var rq = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(LS_KEY);
        rq.onsuccess = function () { res(rq.result == null ? null : rq.result); };
        rq.onerror = function () { rej(rq.error); };
      });
    });
  }
  var _idbDirty = false, _idbTries = 0;
  function idbFlush() {
    _idbT = null;
    var json = _idbLatest; if (json == null) return;
    idbPut(json).then(function () { if (json === _idbLatest) _idbDirty = false; _idbTries = 0; if (_lsFailed && ctx.lastErr === "Could not save memory (storage full?)") ctx.lastErr = ""; },
      function () { if (_lsFailed) ctx.lastErr = "Could not save memory (storage full?)"; if (!_idbT) _idbT = setTimeout(idbFlush, Math.min(6e4, 2e3 * Math.pow(2, _idbTries++))); });
  }
  function save(keepStamp) {
    var json;
    try { if (!keepStamp) S.savedAt = Date.now(); json = JSON.stringify(S); } catch (e) { return; }
    try { localStorage.setItem(LS_KEY, json); _lsFailed = false; } catch (e) { _lsFailed = true; }
    _idbLatest = json;
    _idbDirty = true; _idbTries = 0;
    if (!_idbT) _idbT = setTimeout(idbFlush, 300);
  }
   
  function hydrateFromIdb() {
    idbGet().then(function (json) {
      if (!json || !S || ctx.running) return;
      var o = null; try { o = JSON.parse(json); } catch (e) { o = null; }
      if (!o || typeof o !== "object" || o.v !== 1 || !(Number(o.savedAt) > Number(S.savedAt || 0))) return;
      S = load(o); S.run.active = false; save(true); render();
    }).catch(function () {});
  }
  root.addEventListener && root.addEventListener("pagehide", function () { try { if (_idbT || _idbDirty) { clearTimeout(_idbT); _idbT = null; idbFlush(); } } catch (e) {} });
  document.addEventListener && document.addEventListener("visibilitychange", function () { try { if (document.visibilityState === "hidden" && (_idbT || _idbDirty)) { clearTimeout(_idbT); _idbT = null; idbFlush(); } } catch (e) {} });

   
  var GRADE_RANK = { "A": 8, "B": 5, "C": 1 };
   
  function gradeRank(g) { var k = typeof ihNormalizeGradeLabel === "function" ? ihNormalizeGradeLabel(g) : String(g || "").trim().toUpperCase(); return GRADE_RANK[k] != null ? GRADE_RANK[k] : (/^A[+-]?$/.test(k) ? 8 : /^B[+-]?$/.test(k) ? 5 : 0); }
   
  function usedLine(p) { var ok = typeof ihStrictFinite === "function" ? ihStrictFinite : fin; return ok(p.displayLineUsed) ? Number(p.displayLineUsed) : (ok(p.line) ? Number(p.line) : NaN); }
   
   
  function isFullPlay(p) {
    if (!p || typeof p !== "object") return false;
    var pk = String(p.pick || "").trim().toUpperCase();
    var dp = String(p.displayPick || p.bufferedPickText || p.pick || "").trim().toUpperCase();
    if (!pk || pk === "NO PLAY" || pk === "NAN" || pk === "—" || pk === "–" || pk === "-") return false;
    if (!dp || dp === "NO PLAY" || dp === "NAN" || dp === "—" || dp === "–" || dp === "-") return false;
    if (/^LEAN\b/.test(pk) || /^LEAN\b/.test(dp) || String(p.recommendationTier || "").toLowerCase() === "lean") return false;
    if (p.fullModel === false || p.projectionOnly === true || p.isShadow === true) return false;
     
    if (String(p.validationStatus || "").toUpperCase() === "ERROR") return false;
    if (!fin(p.winProbability) || !(Number(p.winProbability) > 0 && Number(p.winProbability) <= 1) || fin(p.pushProbability) && !(Number(p.pushProbability) >= 0 && Number(p.pushProbability) < 1)) return false; /* a chance lies between 0 and 1 */
    var mkLine = String(p.marketKey || "").toLowerCase();
    if (mkLine === "winner") return false; /* a winner alone is never played here */
    var ln = usedLine(p);
    if (!isFinite(ln) || (mkLine === "handicap" ? false : ln <= 0)) return false;
    return true;
  }
   
  function strength(p) {
    var w = Number(p.winProbability), push = fin(p.pushProbability) ? Number(p.pushProbability) : 0;
        return push >= 0 && push < 1 ? Math.min(1, Math.max(0, w / (1 - push))) : w;
  }
   
  function edgeMult(p) { var e = Math.abs(Number(p.highEdgeMultiple)); return isFinite(e) ? e : 0; }
   
  function cmpPick(a, b) { return (Number(!!b.p.isLock) - Number(!!a.p.isLock)) || (b.s - a.s) || (gradeRank(b.p.confidence) - gradeRank(a.p.confidence)) || (edgeMult(b.p) - edgeMult(a.p)); }
   
  function marketName(p) {
    var n = String(p.name || ""), i = n.indexOf("<span"); if (i >= 0) n = n.slice(0, i);
    return n.replace(/<[^>]*>/g, "").trim() || String(p.marketKey || "").toUpperCase();
  }
   
  function pickText(p, meta) {
    var raw = p.bufferedPickText || p.displayPick || p.pick;
    try { if (typeof formatMarginPickForDisplay === "function") raw = formatMarginPickForDisplay(raw, p.marketKey, (meta && meta.homeTeam) || "Home", (meta && meta.awayTeam) || "Away", p.line); } catch (e) {}
    return String(raw || "").trim();
  }
   
   
  function candFromPick(p, s, meta) {
    var ln = usedLine(p);
     
    return {
      market: marketName(p), marketKey: String(p.marketKey || ""), pick: pickText(p, meta),
      line: isFinite(ln) && (String(p.marketKey || "").toLowerCase() === "handicap" || ln > 0) ? ln : null,
      grade: ihNormalizeGradeLabel(p.confidenceDisplay && p.confidenceDisplay !== "NaN" ? p.confidenceDisplay : (p.confidence || "")),
      win: s, paid: PriceRule.price(p.paid) || undefined, pPush: fin(p.pushProbability) ? Number(p.pushProbability) : 0, edge: fin(p.edge) ? Number(p.edge) : null, lock: !!p.isLock, reach: engineRule.hard() ? p.reach || null : undefined, dq: DataQuality.pack(p),
      lineNote: String(p.lineNote || ""), lineNoteLong: String(p.lineNoteLong || ""),
      side: (function () { var mk = String(p.marketKey || "").toLowerCase(); return (mk === "handicap" || mk === "winner") && typeof ihPickSide === "function" ? ihPickSide(p) : ""; })(),  
      projection: fin(p.proj) ? Number(p.proj) : (fin(p.projection) ? Number(p.projection) : (fin(p.projectedTotal) ? Number(p.projectedTotal) : null)),
      reason: String(p.noPlayReason || p.whyPick || p.note || ""),
      h2hStatus: (function () { try { var _st = p && (p.meetingsForm || p.sevenTen), _hh = _st && _st.h2h; var _s = String((_st && _st.rule === "MEETINGS_AND_FORM" && _st.status) || (_hh && _hh.status) || (_st && _st.status) || "").toUpperCase(); return (_s === "PASS" || _s === "FAIL" || _s === "UNAVAILABLE") ? _s : ""; } catch (_h2hStatusErr) { return ""; } })(),
      book: p.sportyBook && p.sportyBook.eventId && p.sportyBook.marketId && p.sportyBook.outcomeId ? { eventId: p.sportyBook.eventId, marketId: p.sportyBook.marketId, specifier: p.sportyBook.specifier, outcomeId: p.sportyBook.outcomeId } : null  
    };
  }
   
   
  /* Design: one place reads a game's current lines for Auto Parlay: the fixture list in memory, no request per game.
     bookId is the SportyBet event id, which is the Sportradar match id this page already uses for every match. */
  var _linesMemo = { list: null, map: {} };
  function linesOfGame(g) {
    var list = typeof _ihSpListCache !== "undefined" ? _ihSpListCache : null; if (!g || !list || !Array.isArray(list.events) || Date.now() - Number(list.at) > IH_SP_LIST_KEEP_MS) return null;
    if (_linesMemo.list !== list) _linesMemo = { list: list, map: {} };
    if (g.key in _linesMemo.map) return _linesMemo.map[g.key];
    var out = null;
    try {
      var hit = ihListedEvent(list.events, { engA: g.home, engB: g.away, srId: g.value, startMs: startMs(g) || null, league: g.league }), ev = hit && hit.event;
      if (ev && Array.isArray(ev.markets) && ev.markets.length) {
        var d = ihSportyPageEvent({ data: ev, provider: ev.provider }, ev, Number(ev.__at) || list.at).data, swapped = ihBookmakerEngineSidesReversed(d.homeTeamName, d.awayTeamName, g.home, g.away, false);
        var parsed = ihBookmakerParseEvent(d); if (swapped) ihBookmakerSwapParsedTeamFields(parsed);
        var lines = ihLineEntry({ data: d, swapped: swapped }, parsed);
        if (Object.keys(lines).length) out = { lines: lines, markets: d.markets || [], eventId: ihALNormCbEventId(ev.eventId), sbId: String(ev.sbEventId || (/sportybet/.test(String(ev.provider || "")) ? ev.eventId : "") || "").replace(/^sr:match:/, ""), at: Number(ev.__at) || list.at };
      }
    } catch (_e) { out = null; }
    _linesMemo.map[g.key] = out; return out;
  }
