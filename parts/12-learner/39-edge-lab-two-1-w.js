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
        Object.keys(now).forEach(function (k) { if (!prev[k]) notify("pause", "⏸ Auto-paused", now[k] + " is on hold until it recovers.", "pause-" + k); });
        Object.keys(prev).forEach(function (k) { if (!now[k]) notify("pause", "▶ Market reopened", prev[k] + (map.get(k) && map.get(k).note === "recovered" ? " recovered and is back in play." : " is back in play on trial. It has not shown a recovery yet."), "resume-" + k); });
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
  function matchLabel(p) { return (p.homeTeam && p.homeTeam !== "—" && p.homeTeam !== "NaN" ? p.homeTeam : "A") + " vs " + (p.awayTeam && p.awayTeam !== "—" && p.awayTeam !== "NaN" ? p.awayTeam : "B"); }
  function lineOf(p) { return num(p.midLine != null ? p.midLine : p.lineAtPick != null ? p.lineAtPick : p.line); }
  function dq(info) {
    info = info || {};
    var tier = lc(info.sampleTier), score = 0;
    if (tier === "full") score += 2; else if (tier === "thin") score += 1;
    if (info.hasH2H) score += 1;
    if (tier !== "full" && tier !== "thin" && tier !== "insufficient") return null;
    var lvl = tier === "insufficient" ? "LOW" : score >= 3 ? "HIGH" : score === 2 ? "MEDIUM" : "LOW";
    var why = "Recent games: " + (tier === "full" ? "8+ each" : tier === "thin" ? "5–7 each (thin)" : "too few") + " · H2H: " + (info.hasH2H ? "yes" : "none recent");
    return { level: lvl, score: score, tier: tier, h2h: !!info.hasH2H, why: why };
  }
  function dqOfPick(p) {
    if (p && p.dataQuality && /^(HIGH|MEDIUM|LOW)$/.test(p.dataQuality.level)) return p.dataQuality;
    return dq({ sampleTier: p && p.sampleTier, hasH2H: p && (p.hasH2H != null ? p.hasH2H : p.snapshot && p.snapshot.hasH2H) });
  }
  window.ihDataQuality = dq;
  window.ihDqChipHtml = function (p) { try { return DataQuality.html(p); } catch (e) { return ""; } };
  function renderQuality() {
    var rows = pool().filter(function (p) { return p && /^(win|loss|push)$/i.test(String(p.resultStatus || "")); });
    var groups = { HIGH: [], MEDIUM: [], LOW: [], UNKNOWN: [] };
    rows.forEach(function (p) { var d = dqOfPick(p); groups[d ? d.level : "UNKNOWN"].push(p); });
    function rec(a) { var w = a.filter(function (p) { return /^win$/i.test(p.resultStatus); }).length, l = a.filter(function (p) { return /^loss$/i.test(p.resultStatus); }).length; return { n: w + l, w: w, l: l,
p: a.length - w - l, wr: w + l ? w / (w + l) : null }; }
    var h = '<div class="el-card"><div class="el-k">Data quality</div><p class="el-p">Every pick now carries a badge: <b>DQ H / M / L</b>. It reflects how many recent games backed it (8+ each is full, 5–7 is thin; fewer than 5 is never predicted), and whether games between the two teams were found. The badge stands next to the grade in the pick list. This table checks whether the badge predicts results.</p></div>';
    h += '<div class="el-card">' + table([ "Quality", "Picks", "W-L-P", "Win%" ], ["HIGH", "MEDIUM", "LOW", "UNKNOWN"].map(function (k) { var r = rec(groups[k]); return "<tr><td>" + (k === "UNKNOWN" ? "Older picks (no data)" : k) + "</td><td>" + groups[k].length + "</td><td>" + r.w + "-" + r.l + "-" + r.p + "</td><td>" + pct(r.wr) + "</td></tr>";
})) + "</div>";
var hi = rec(groups.HIGH), lo = rec(groups.LOW);
var gapNoise = 1.645 * Math.sqrt(hi.wr * (1 - hi.wr) / Math.max(1, hi.n) + lo.wr * (1 - lo.wr) / Math.max(1, lo.n));
if (hi.n >= 20 && lo.n >= 20) h += '<div class="el-card"><p class="el-p"><b>' + (hi.wr - lo.wr > gapNoise ? "The badge is working: high-quality picks win more often than low-quality ones." : lo.wr - hi.wr > gapNoise ? "The badge is not helping yet: low-quality picks are not doing worse." : "No clear difference yet between high and low quality picks.") + "</b></p></div>";
    else h += '<div class="el-card"><p class="el-p">Needs 20+ settled picks in both HIGH and LOW to judge. New picks are tagged automatically, so this fills in over time.</p></div>';
    return h;
  }
  function notifPerm() { return typeof Notification === "undefined" ? "unsupported" : Notification.permission; }
  async function notify(kind, title, body, tag) {
    try {
      if (kind === "settled" && window.__appPushOn) return false;
      var s = loadS(); if (kind !== "test" && !(s.notify && s.notify[kind])) return false;
      if (notifPerm() !== "granted") return false;
      var reg = navigator.serviceWorker && navigator.serviceWorker.getRegistration ? await navigator.serviceWorker.getRegistration() : null;
      if (reg && reg.showNotification) try { await reg.showNotification(title, { body: body, tag: tag || kind }); return true; } catch (_sw) {}
      new Notification(title, { body: body, tag: tag || kind }); return true;
    } catch (e) { return false; }
  }
  var statusSeen = null, owed = {};
  /* a message that could not be shown (not allowed yet) is tried again for an hour */
  function tell(k, title, body) { owed[k] = { at: Date.now(), title: title, body: body }; pay(k); }
  function pay(k) { var o = owed[k]; if (!o || o.busy) return; if (Date.now() - o.at > 36e5 || window.__appPushOn) { delete owed[k]; return; } o.busy = true; notify("settled", o.title, o.body, "settled-" + k).then(function (ok) { o.busy = false; if (ok && owed[k] === o) delete owed[k]; }); }
  function settledWatch() {
    try {
    Object.keys(owed).forEach(pay);
      var cur = {}, first = statusSeen === null; if (first) statusSeen = {};
      active().forEach(function (p) {
        var k = sigOf(p) || (p.eventId + "|" + p.marketKey), st = String(p.resultStatus || "pending").toLowerCase(); cur[k] = st;
        var was = statusSeen[k];
        if (!first && was === "pending" && /^(win|loss|push)$/.test(st)) tell(k, (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p));
        else if (!first && /^(win|loss|push)$/.test(String(was)) && /^(win|loss|push)$/.test(st) && was !== st && !/manual|^$/i.test(String(p.settledBy || p.settlementSource || ""))) tell(k, "Corrected: " + (st === "win" ? "✅ WIN" : st === "loss" ? "❌ LOSS" : "➖ PUSH") + " · " + pickLabel(p), matchLabel(p) + " · the final score changed an early result");
      });
      statusSeen = cur;
    } catch (e) {}
  }
  var MOVE_TH = { ft: 2, p1: 1, team_a: 1.5, team_b: 1.5, q1: 1, q2: 1, q3: 1, q4: 1, q1_team_a: 0.5, q1_team_b: 0.5 };
  var watch = new Map(), evCache = new Map(), lwBusy = false, lwLast = 0, alerted = (function () { try { return new Set(JSON.parse(localStorage.getItem("IH_EL_ALERTED") || "[]")); } catch (e) { return new Set(); } })();
  function rememberAlert(k) { alerted.add(k); try { localStorage.setItem("IH_EL_ALERTED", JSON.stringify(Array.from(alerted).slice(-300))); } catch (e) {} }
  function alertCount() { var n = 0; watch.forEach(function (w) { if (String(w.pick && w.pick.resultStatus || "pending").toLowerCase() !== "pending") return; if (w.level === "EDGE GONE" || w.level === "AGAINST") n++; }); return n; }
  function updateBadge() { var b = $("trackerEdgeLabBtn"); if (b) { var n = alertCount(); b.textContent = n ? "📈" + n : "📈"; } }
  async function lineWatchTick(force) {
    if (lwBusy || document.hidden || navigator.onLine === false) return;
    lwBusy = true;
    try {
      var now = Date.now(), groups = new Map();
      pending().forEach(function (p) {
        var mk = lc(p.marketKey); if (!H.clvField[mk] || !H.pickSide(p)) return;
        var ko = koOf(p); if (!ko) return; var mins = (ko - now) / 60000; if (mins <= 0.5 || mins > 480) return;
        var gk = String(p.sportyEventId || p.eventId || (p.homeTeam + "|" + p.awayTeam)) + "|" + ko;
        if (!groups.has(gk)) groups.set(gk, { ko: ko, picks: [] }); groups.get(gk).picks.push(p);
      });
      var list = Array.from(groups.entries()).sort(function (a, b) { return a[1].ko - b[1].ko; }), done = 0;
      for (var i = 0; i < list.length && i < 60; i++) {
        var gk2 = list[i][0], g = list[i][1], c = evCache.get(gk2);
        if (!force && c && now - c.at < 8 * 60000) continue;
        var ev = null; try { ev = await H.loadEvent(g.picks[0], g.ko); } catch (e) { ev = null; }
        done++;
        if (!ev) { evCache.set(gk2, { at: Date.now(), parsed: null }); continue; }
        var parsed = H.parseLines(ev.data, g.picks[0].league); evCache.set(gk2, { at: Date.now(), parsed: parsed });
        g.picks.forEach(function (p) {
          var mk = lc(p.marketKey), fid = H.clvField[mk]; if (ev.swapped && H.clvSwap[fid]) fid = H.clvSwap[fid];
          var r = parsed[fid], lp = lineOf(p), side = H.pickSide(p); if (!r || num(r.line) == null || lp == null) return;
          var cur = Number(r.line), against = side === "OVER" ? cur - lp : lp - cur, proj = num(p.projection);
          var edgeNow = proj == null ? null : (side === "OVER" ? proj - cur : cur - proj), th = MOVE_TH[mk] || 1.5;
          var level = edgeNow != null && edgeNow <= 0 ? "EDGE GONE" : against >= th ? "AGAINST" : -against >= th ? "IN FAVOR" : "STABLE";
          var k = sigOf(p) || (p.eventId + "|" + mk + "|" + lp);
          watch.set(k, { pick: p, cur: cur, lp: lp, against: against, edgeNow: edgeNow, level: level, at: Date.now() });
          if ((level === "EDGE GONE" || level === "AGAINST") && !alerted.has(k + "|" + level)) {
Promise.resolve(notify("alerts", level === "EDGE GONE" ? "⚠️ Edge gone" : "📉 Line moved against you", pickLabel(p) + " · was " + lp + ", now " + cur + " · " + matchLabel(p), "line-" + k)).then(function(ok) { if (ok) rememberAlert(k + "|" + level); });
          }
        });
      }
      lwLast = Date.now();
    } catch (e) {} finally { lwBusy = false; updateBadge(); }
  }
