/* PART of index.html. Inside ihEdgeLab2Module, piece 1 of 2. */
(function ihEdgeLab2Module() {
  "use strict";
  if (typeof window === "undefined" || window.ihWorker) return;
  var EL = window.ihEdgeLab;
  if (!EL || !EL.helpers) return;
  var H = EL.helpers, P = EL._pure;
  var num = H.num, lc = H.lc, esc = H.esc, pct = H.pct, fx = H.fx, sgn = H.sgn, table = H.table, label = H.label;
  function $(id) { return document.getElementById(id); }
  function ago(ms) { if (!ms) return "never"; var s = Math.max(0, Math.round((Date.now() - ms) / 1000)); if (s < 60) return s + "s ago"; if (s < 3600) return Math.round(s / 60) + " min ago"; if (s < 86400) return Math.round(s / 3600) + " h ago"; return Math.round(s / 86400) + " d ago"; }
  var SKEY = "IH_EL_SETTINGS_V1";
  var DEF = { notify: { alerts: true, settled: true, pause: true } };
  function loadS() {
    var o = {}; try { o = JSON.parse(localStorage.getItem(SKEY) || "{}") || {}; } catch (e) { o = {}; }
    return { notify: Object.assign({}, DEF.notify, o.notify || {}) };
  }
  function saveS(s) { try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {} }
  var W = (function () {
    var worker = null, seq = 0, pend = new Map(), broken = false, restUntil = 0, defs = {}, stats = { jobs: 0, fallbacks: 0 };
    var SRC = 'var fns={};onmessage=function(e){var d=e.data;try{if(d.t==="def"){fns[d.n]=(0,eval)("("+d.s+")");postMessage({id:d.id,ok:true});return;}var r=fns[d.n].apply(null,d.a);postMessage({id:d.id,ok:true,r:r});}catch(err){postMessage({id:d.id,ok:false,e:String(err&&err.message||err)});}};';
    function fail(slow) {
      if (slow) restUntil = Date.now() + 6e4; else broken = true; try { if (worker) worker.terminate(); } catch (e) {} worker = null;
      pend.forEach(function (p) { clearTimeout(p.to); p.rej(new Error("worker failed")); }); pend.clear();
    }
    function send(msg, timeout) {
      return new Promise(function (res, rej) {
        if (!worker) { rej(new Error("no worker")); return; }
        var id = ++seq; msg.id = id;
        var to = setTimeout(function () { pend.delete(id); rej(new Error("worker timeout")); fail(true); }, timeout || 20000);
        pend.set(id, { res: res, rej: rej, to: to });
        try { worker.postMessage(msg); } catch (e) { clearTimeout(to); pend.delete(id); rej(e); }
      });
    }
    function start() {
      if (worker) return true; if (broken || Date.now() < restUntil) return false;
      try {
        if (typeof Worker === "undefined" || typeof Blob === "undefined" || !window.URL || !URL.createObjectURL) { broken = true; return false; }
        worker = new Worker(URL.createObjectURL(new Blob([SRC], { type: "application/javascript" })));
        worker.onmessage = function (ev) { var d = ev.data || {}, p = pend.get(d.id); if (!p) return; pend.delete(d.id); clearTimeout(p.to); if (d.ok) p.res(d.r); else p.rej(new Error(d.e || "worker error")); };
        worker.onerror = function () { fail(); };
        Object.keys(defs).forEach(function (n) { send({ t: "def", n: n, s: defs[n] }, 8000).catch(function () {}); });
        return true;
      } catch (e) { broken = true; worker = null; return false; }
    }
    return {
      ok: function () { return !broken && (!!worker || start()); },
      define: function (name, fn) {
        var src = typeof fn === "function" ? fn.toString() : String(fn);
        if (defs[name] === src) return Promise.resolve();
        defs[name] = src;
        if (start()) return send({ t: "def", n: name, s: src }, 8000).catch(function () {});
        return Promise.resolve();
      },
      call: function (name, args, timeout) {
        stats.jobs++;
        if (!start()) { stats.fallbacks++; return Promise.reject(new Error("worker unavailable")); }
        return send({ t: "run", n: name, a: args || [] }, timeout).catch(function (e) { stats.fallbacks++; throw e; });
      },
      status: function () { return { running: !!worker, broken: broken, jobs: stats.jobs, fallbacks: stats.fallbacks }; }
    };
  })();
  window.ihWorker = W;
  var scopesJobDefined = false, refreshing = false;
  function scopesSource() {
    var fns = [P.pct, P.label, H.wilson, P.tally, P.winReset, P.winPush, P.triggerFromState, P.recoverCheck, P.replayScope, P.computeScopes];
    return "function(rows,now,CFGv){var CFG=CFGv;var DAY=86400000;\n" + fns.map(function (f) { return f.toString(); }).join("\n") + "\nreturn Array.from(computeScopes(rows,now).entries());}";
  }
  function onScopes(map) {
    try {
      var now = {}, key = "IH_EL_PAUSED_SEEN", prev = null;
      map.forEach(function (st, k) { if (st.status === "PAUSED") now[k] = st.label; });
      try { prev = JSON.parse(localStorage.getItem(key) || "null"); } catch (e) { prev = null; }
      if (prev && typeof prev === "object") {
        /* Owner 2 Jan 2027 (all engines): no pause/reopen flap and no flood.
           One batched 🏒 message per direction, and a scope that was already
           notified inside 12 hours is not notified again when it flips back. */
        var told = {}; try { told = JSON.parse(localStorage.getItem("IH_EL_PAUSE_NOTIFIED") || "{}") || {}; } catch (_t) { told = {}; }
        var fresh = function (k, dir) { var last = told[k]; return !(last && last.dir !== dir && Date.now() - Number(last.at || 0) < 12 * 36e5); };
        var pausedNow = Object.keys(now).filter(function (k) { return !prev[k] && fresh(k, "pause"); });
        var reopened = Object.keys(prev).filter(function (k) { return !now[k] && fresh(k, "reopen"); });
        pausedNow.forEach(function (k) { told[k] = { dir: "pause", at: Date.now() }; });
        reopened.forEach(function (k) { told[k] = { dir: "reopen", at: Date.now() }; });
        try { localStorage.setItem("IH_EL_PAUSE_NOTIFIED", JSON.stringify(told)); } catch (_t2) {}
        if (pausedNow.length === 1) notify("pause", "🏒 ⏸ Auto-paused", now[pausedNow[0]] + " is on hold until it recovers.", "pause-" + pausedNow[0]);
        else if (pausedNow.length > 1) notify("pause", "🏒 ⏸ " + pausedNow.length + " auto-paused", pausedNow.map(function (k) { return now[k]; }).join("\n"), "pause-batch");
        if (reopened.length === 1) notify("pause", "🏒 ▶ Market reopened", prev[reopened[0]] + (map.get(reopened[0]) && map.get(reopened[0]).note === "recovered" ? " recovered and is back in play." : " is back in play on trial. It has not shown a recovery yet."), "resume-" + reopened[0]);
        else if (reopened.length > 1) notify("pause", "🏒 ▶ " + reopened.length + " markets reopened", reopened.map(function (k) { return prev[k]; }).join("\n"), "resume-batch");
      }
      localStorage.setItem(key, JSON.stringify(now));
    } catch (e) {}
  }
  function refreshScopes() {
    if (refreshing) return; refreshing = true;
    var rows, sig, now = Date.now();
    try { sig = EL.scopeSig(); rows = P.ownRows(H.alState()); } catch (e) { refreshing = false; return; }
    var job;
    if (W.ok()) {
      if (!scopesJobDefined) { scopesJobDefined = true; W.define("edgeScopes", scopesSource()); }
      job = W.call("edgeScopes", [rows, now, EL.config], 30000).then(function (entries) { return new Map(entries); });
    } else job = Promise.reject(new Error("no worker"));
    job.catch(function () { return P.computeScopes(rows, now); })
      .then(function (map) { EL.setScopeCache(map, sig); onScopes(map); })
      .catch(function () {})
      .then(function () { refreshing = false; });
  }
  EL.setAsyncRefresher(refreshScopes);
  function pool() { try { return typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : []; } catch (e) { return []; } }
  function active() { try { return (AppState.tracker.state.activePicks || []).filter(Boolean); } catch (e) { return []; } }
  function pending() { return active().filter(function (p) { return String(p.resultStatus || "pending").toLowerCase() === "pending"; }); }
  function koOf(p) { return typeof safeParseDate === "function" ? safeParseDate(p.eventDate) : Date.parse(p.eventDate); }
  function sigOf(p) { try { return typeof makeTrackedSignature === "function" ? makeTrackedSignature(p) : (p.signature || p.pickId || ""); } catch (e) { return p.signature || ""; } }
  function gradeOf(p) { var g = String(p.confidenceGrade || p.confidence || "").toUpperCase().trim(); return /^[ABC]/.test(g) ? g.charAt(0) : "NaN"; }
  function pickLabel(p) { return String(p.marketName || label(lc(p.marketKey))).split("<")[0].trim() + " " + String(p.pick || p.displayPick || "").trim(); }
