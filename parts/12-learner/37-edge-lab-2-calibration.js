/* PART of index.html. Inside ihEdgeLabModule, piece 2 of 3. */
  /* the trials that stand; the owner may end one by hand with Release */
  function trials(map) {
    if (map.trials) return map.trials;
    var rel = relStore().scopes, rows = ownRows(alState());
    return (map.trials = Object.keys(TRIAL).filter(function (lg) { return !(Math.max(Number(rel["lg|" + lg + "|"]) || 0, releaseEpoch()) > TRIAL[lg].from); }).map(function (lg) { return trialOf(lg, rows); }));
  }
  function pauseFor(league, market) {
    var mk = lc(market), lg = lc(league) || "unknown";
    /* unknown learner records are not "unpaused" (audit issue 293,
       same cause as tennis): until the learner's records have loaded (no state, or
       dbStatus still "opening"), every league/market is held as NO PLAY shadow
       (blockedPick/autoPaused kept, so shadow settlement and recovery still work),
       so a paused league or market can never leak a real pick in the window
       before the records arrive. */
    var s = alState();
    if (!s || !Array.isArray(s.batches) || s.dbStatus === "opening") { try { if (window.__ihALBridge && window.__ihALBridge.init) window.__ihALBridge.init(); } catch (_e) {} return { paused: true, scope: "learner-not-loaded", label: "Learner records", reason: "not loaded yet: picks are held as NO PLAY (shadow) until the learner's records arrive, so a paused league or market cannot give a real pick before they load" }; }
    var map = scopes(false);
    if (scopeCache.error && !scopeCache.good) return { paused: true, scope: "unknown", label: "Auto-pause", reason: "it could not be worked out, so picks are held as NO PLAY until it can" };
    if (TRIAL[lg]) { var tr = trials(map).filter(function (x) { return x.league === lg && !x.open; })[0]; if (tr) return { paused: true, trial: true, scope: "lg|" + lg + "|", label: tr.name, reason: tr.reason }; }
    var lm = map.get("lm|" + lg + "|" + mk), gm = map.get("gm||" + mk), lgs = map.get("lg|" + lg + "|");
    if (lm && lm.status === "PAUSED") return { paused: true, scope: lm.key, label: lm.label, reason: lm.reason };
    if (lgs && lgs.status === "PAUSED") return { paused: true, scope: lgs.key, label: lgs.label, reason: lgs.reason };
    if (gm && gm.status === "PAUSED" && !(lm && lm.decidedTotal >= CFG.lm.min && lm.status === "ACTIVE")) return { paused: true, scope: gm.key, label: gm.label, reason: gm.reason };
    return { paused: false };
  }
  function applyGate(p, league) {
    try {
      if (!p || typeof p !== "object") return false;
      var pk = String(p.pick || "").trim().toUpperCase();
      if (!pk || pk === "NAN" || pk === "—") return false;
var mk = lc(p.marketKey);
if (!mk) return false;
var st = pauseFor(league || p.league, mk);
if (!st.paused) return false;
if (pk === "NO PLAY") {
p.autoPauseInfo = st.label + " is on hold (" + st.reason + ")"; p.autoPauseReason = st.reason;
var also = "Also auto-paused: " + p.autoPauseInfo + ".";
[ "noPlayReason", "whyPick" ].forEach(function(f) { var t = String(p[f] || ""); if (t.indexOf("Also auto-paused:") < 0) p[f] = (t ? t + " " : "") + also; });
return false;
}
p.blockedPick = p.pick; p.ihALOriginalPick = p.pick;
      p.autoPaused = true; p.autoPauseScope = st.scope; p.autoPauseReason = st.reason;
      var why = st.trial ? st.label + " is " + st.reason + ". It opens by itself." : "Auto-paused: " + st.label + " is on hold (" + st.reason + "). It reopens by itself once it recovers.";
      if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, why);
      else { p.pick = "NO PLAY"; p.displayPick = "NO PLAY"; p.bufferedPickText = "NO PLAY"; p.noPlayReason = why; p.whyPick = why; p.isLock = false; p.lockRestricted = true; }
      p.status = "NO PLAY"; p.noPlay = true; p.winProbability = null; p.isLock = false;
      return true;
    } catch (e) { if (p && p.pick !== "NO PLAY") { p.pick = p.displayPick = p.status = "NO PLAY"; p.noPlay = true; p.noPlayReason = p.whyPick = "The auto-pause check did not work, so there is no pick."; p.winProbability = null; } return false; }
  }
  function calibration(rows) {
    var excludedMissingPushProbability = 0;
    var calibrated = rows.filter(function (r) { return r.play && r.result !== "PUSH" && r.p != null && r.p > 0 && r.p < 1; }).map(function (r) {
      var push = r.pushProbability;
      if (push == null || !Number.isFinite(Number(push)) || Number(push) < 0 || Number(push) >= 1) { excludedMissingPushProbability++; return null; }
      var decisive = Number(r.p) / (1 - Number(push));
      if (!Number.isFinite(decisive) || decisive <= 0 || decisive >= 1) { excludedMissingPushProbability++; return null; }
      return Object.assign({}, r, { p:decisive, calibrationProbability:decisive });
    }).filter(Boolean);
    var play = calibrated;
var recent = play.slice().sort(function(a, b) { return (b.settled || 0) - (a.settled || 0); }).slice(0, 1e3);
var edges = [[0, 0.52], [0.52, 0.56], [0.56, 0.60], [0.60, 0.65], [0.65, 1.01]];
    var bucketsOf = function(list) { return edges.map(function(e) {
var rs = list.filter(function (r) { return r.p >= e[0] && r.p < e[1]; }), t = tally(rs);
      return { lo: e[0], hi: Math.min(e[1], 1), n: t.dec, avgP: t.avgP, wr: t.wr, gap: t.avgP != null && t.wr != null ? t.avgP - t.wr : null
};
}); };
var buckets = bucketsOf(play), recentBuckets = bucketsOf(recent), now = tally(recent), nowGap = now.avgP != null && now.wr != null ? now.avgP - now.wr : null;
/* more than luck: more than twice the uncertainty of that many picks */
var real = function(gap, p, n) { return gap != null && Math.abs(gap) > .03 && Math.abs(gap) > 2 * Math.sqrt(p * (1 - p) / n); };
var all = tally(play), grades = {};
    ["A", "B", "C"].forEach(function (g) { grades[g] = tally(calibrated.filter(function (r) { return r.grade === g; })); });
    var overallGap = all.avgP != null && all.wr != null ? all.avgP - all.wr : null, notes = [];
    if (excludedMissingPushProbability) notes.push(excludedMissingPushProbability + " decisive outcomes excluded because their push probability was not stored; no unconditional probability was compared with decisive-only results.");
    var span = play.length > recent.length ? "the last 1,000 picks" : "all " + recent.length + " picks";
if (now.dec >= 300 && real(nowGap, now.avgP, now.dec)) notes.push((nowGap > 0 ? "Overconfident in " : "Underconfident in ") + span + ": predicted " + pct(now.avgP) + ", won " + pct(now.wr) + "." + (nowGap > 0 ? " Treat edges as smaller than shown." : ""));
recentBuckets.forEach(function(b) {
if (b.n >= 100 && real(b.gap, b.avgP, b.n)) notes.push("Picks shown at " + Math.round(b.lo * 100) + " to " + Math.round(b.hi * 100) + "%: predicted " + pct(b.avgP) + ", won " + pct(b.wr) + " (" + b.n + " of " + span + ").");
});
if (all.dec >= 30 && overallGap != null) {
if (overallGap > 0.05) notes.push("Overconfident: predicted win chance runs about " + (overallGap * 100).toFixed(1) + " points above what actually wins. Treat edges as smaller than shown.");
      else if (overallGap < -0.05) notes.push("Underconfident: picks win about " + (Math.abs(overallGap) * 100).toFixed(1) + " points more often than predicted.");
      else if (!notes.some(function(n) { return /confident in|Picks shown/.test(n); })) notes.push("Well calibrated: predicted and actual win rates are within 5 points.");
    } else notes.push("Not enough probability-tagged settled picks yet (" + all.dec + "/30).");
    if (grades.A.dec >= 20 && grades.B.dec >= 20) {
      if (grades.A.wr <= grades.B.wr) notes.push("Grades are not separating yet: A (" + pct(grades.A.wr) + ") is not beating B (" + pct(grades.B.wr) + ").");
      else notes.push("Grades separate: A (" + pct(grades.A.wr) + ") beats B (" + pct(grades.B.wr) + ").");
    }
    return {
buckets: buckets,
recentBuckets: recentBuckets,
recent: now,
recentGap: nowGap,
all: all, grades: grades, overallGap: overallGap, notes: notes,
      probabilitySpace:"DECISIVE_CONDITIONAL_P_WIN_GIVEN_NOT_PUSH", excludedMissingPushProbability:excludedMissingPushProbability };
  }
  function pickSide(p) {
var side = String(p.side || "").trim().toUpperCase();
if (side === "OVER" || side === "UNDER") return side;
var t = String(p.pick || p.displayPick || "").toUpperCase(), found = t.match(/\b(?:OVER|UNDER)(?=\s+-?\d)/g) || t.match(/\b(?:OVER|UNDER)\b/g);
return found ? found[found.length - 1] : ""; }
  function sideDir(p) { var s = typeof ihPickSide === "function" ? ihPickSide(p) : ""; if (s) return s; var t = lc(p && p.side); return t === "home" || t === "team_a" ? "home" : t === "away" || t === "team_b" ? "away" : ""; }
  function parseLines(data, league) {
    var out = {}, ctx = {}, markets = data && data.markets || [], home = data && data.homeTeamName, away = data && data.awayTeamName;
    IH_SPORTY_BET_FIELDS.forEach(function (f) {
      if (typeof ihBookmakerFieldAllowedForLeague === "function" && !ihBookmakerFieldAllowedForLeague(f[1], league)) return;
      var r = null; try { r = ihBookmakerResolveField(markets, f, home, away, NaN, ctx); } catch (e) { r = null; }
      if (r) { out[f[0]] = r; if (f[2] === "FT total") ctx.ft = Number(r.line); if (f[2] === "P1 total") ctx.h1 = Number(r.line); }
    });
    return out;
  }
  /* Design: closing lines come from the match list already in memory; no request of their own is made per game */
  async function loadEvent(p, ko) {
    var list = await ihSportyGetList(ihWorkerBase(), IH_SP_LOOKUP_PAGES, false);
    var hit = ihListedEvent(list && list.events, { srId: p.eventId, engA: p.homeTeam, engB: p.awayTeam, startMs: ko, league: p.league }), ev = hit && hit.event;
    if (!ev || !Array.isArray(ev.markets) || !ev.markets.length || !(Date.now() - (Number(ev.__at) || 0) < 15 * 60000)) return null;
    var d = ihSportyPageEvent({ data: ev, provider: ev.provider }, ev, Number(ev.__at)).data;
    return d ? { data: d, swapped: ihBookmakerEngineSidesReversed(d.homeTeamName, d.awayTeamName, p.homeTeam, p.awayTeam, false) } : null;
  }
  var capAsked = new Map(), capBusy = false, capLast = { at: 0, captured: 0, tried: 0, waiting: 0, note: "" };
  async function captureClosing() {
    if (capBusy || document.hidden || navigator.onLine === false) return capLast;
    if (typeof AppState === "undefined" || !AppState.tracker || !AppState.tracker.state) return capLast;
    capBusy = true;
    var captured = 0, tried = 0, waiting = 0;
    try {
      var now = Date.now(), groups = new Map();
      (AppState.tracker.state.activePicks || []).forEach(function (p) {
        if (!p || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
        var mk = lc(p.marketKey);
        if (mk === "handicap" ? !sideDir(p) : (!CLV_FIELD[mk] || !pickSide(p))) return;
        if (num(p.closingLine) != null && !p.closingAt) return;
        var ko = typeof safeParseDate === "function" ? safeParseDate(p.eventDate) : Date.parse(p.eventDate);
        if (!ko) return;
        var mins = (ko - now) / 60000; if (mins <= 0.5) return;
        if (mins > CLV_WINDOW_MIN) { waiting++; return; }
        if (now - (Number(p.closingAt) || 0) < CLV_MIN_GAP_MS) return;
        var gk = String(p.sportyEventId || p.eventId || (p.homeTeam + "|" + p.awayTeam)) + "|" + ko;
        if (!groups.has(gk)) groups.set(gk, { key: gk, ko: ko, picks: [] });
        groups.get(gk).picks.push(p);
      });
      /* the games asked longest ago first, so that none stands in the way of the others */
      var list = Array.from(groups.values()).sort(function (a, b) { return (capAsked.get(a.key) || 0) - (capAsked.get(b.key) || 0) || a.ko - b.ko; }).slice(0, CLV_MAX_EVENTS);
      capAsked.forEach(function (_at, k) { if (!groups.has(k) && now - _at > 6 * 36e5) capAsked.delete(k); });
      for (var gi = 0; gi < list.length; gi++) {
        var g = list[gi], first = g.picks[0]; tried++; capAsked.set(g.key, Date.now());
        var ev = null; try { ev = await loadEvent(first, g.ko); } catch (e) { ev = null; }
        if (!ev) continue;
        var parsed = parseLines(ev.data, first.league), stamp = Date.now();
        g.picks.forEach(function (p) {
          var mk2 = lc(p.marketKey), lp = num(ihPublishedLine(p));
var closeLine = null, side = "", refLine = num(p.midLine) != null ? num(p.midLine) : lp; /* Design: a pick that got the half goal of a whole-number line is compared on the main line it was decided on */
          if (refLine == null) return;
          if (mk2 === "handicap") {
            side = sideDir(p); if (!side) return;
            var main = ihBookmakerResolveHandicapLine(ev.data.markets, ev.data.homeTeamName, ev.data.awayTeamName, NaN);
            if (!main || main.suspended === true) return;
            closeLine = ev.swapped ? -Number(main.line) : Number(main.line);
          } else {
            var fid = CLV_FIELD[mk2]; if (ev.swapped && CLV_SWAP[fid]) fid = CLV_SWAP[fid];
            var r = parsed[fid]; if (!r || num(r.line) == null) return;
            side = pickSide(p); closeLine = Number(r.line);
          }
          p.closingLine = closeLine; p.clvRefLine = refLine;
          p.clv = typeof computeClv === "function" ? computeClv(side, refLine, closeLine) : null;
          p.closingAt = stamp; p.closingMinsToTip = Math.max(0, Math.round((g.ko - stamp) / 60000)); p.closingSource = "auto";
          captured++;
        });
      }
      if (captured && typeof scheduleTrackerSave === "function") scheduleTrackerSave();
    } catch (e) { capLast.note = String(e && e.message || e).slice(0, 120); }
    finally { capBusy = false; }
    capLast = { at: Date.now(), captured: captured, tried: tried, waiting: waiting, note: capLast.note };
    return capLast;
  }
  function clvData() {
    var pool = []; try { pool = typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : []; } catch (e) { pool = []; }
    var settled = pool.filter(function (p) { return p && /^(win|loss|push)$/i.test(String(p.resultStatus || "")); });
    var withClv = pool.filter(function (p) { return p && num(p.closingLine) != null && num(p.clv) != null; });
    var fresh = withClv.filter(function (p) { var m = num(p.closingMinsToTip);
return m != null && m >= 0 && m <= CLV_FRESH_MIN; });
    function split(arr) {
      var pos = arr.filter(function (p) { return p.clv > 0; }), neg = arr.filter(function (p) { return p.clv < 0; }), zero = arr.filter(function (p) { return num(p.clv) === 0; });
      function rec(a) { var s = a.filter(function (p) { return /^(win|loss)$/i.test(String(p.resultStatus || "")); }), w = s.filter(function (p) { return /^win$/i.test(p.resultStatus); }).length; return { n: s.length, w: w, wr: s.length ? w / s.length : null }; }
      var sum = arr.reduce(function (a, p) {
return a + (num(p.clv) || 0);
 }, 0);
      return { n: arr.length, pos: pos.length, neg: neg.length, zero: zero.length, avg: arr.length ? sum / arr.length : null, beat: arr.length ? pos.length / arr.length : null, posRec: rec(pos), negRec: rec(neg) };
    }
    var byMarket = {};
    fresh.forEach(function (p) { var k = lc(p.marketKey); (byMarket[k] = byMarket[k] || []).push(p); });
    var markets = Object.keys(byMarket).map(function (k) { var s = split(byMarket[k]); s.market = k; return s; }).sort(function (a, b) { return b.n - a.n; });
    var pend = (AppState.tracker.state.activePicks || []).filter(function (p) {
      if (!p || String(p.resultStatus || "pending").toLowerCase() !== "pending") return false;
      var mk = lc(p.marketKey);
      return (mk === "handicap" || !!CLV_FIELD[mk]) && num(p.closingLine) == null;
    }).length;
    return { settled: settled.length, captured: withClv.length, fresh: fresh.length, all: split(fresh), markets: markets, awaiting: pend };
  }
  var tab = "clv";
  var extraTabs = [];
  function registerTab(id, title, fn, after) { extraTabs = extraTabs.filter(function (t) { return t.id !== id; }); extraTabs.push({ id: id, title: title, fn: fn, after: after }); var el = $("ihEdgeLab"); if (el) buildTabs(); }
  function buildTabs() {
    var host = $("elTabs"); if (!host) return;
    var base = [["clv", "CLV"], ["rec", "Records"], ["cal", "Calibration"], ["pause", "Auto-Pause"]].concat(extraTabs.map(function (t) { return [t.id, t.title]; }));
    host.innerHTML = base.map(function (t) { return '<button type="button" data-t="' + t[0] + '">' + esc(t[1]) + "</button>"; }).join("");
  }
  function table(head, rows) {
    return '<div class="el-wrap"><table class="el-tbl"><thead><tr>' + head.map(function (h) { return "<th>" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
  }
  function cls(x) { return x == null ? "" : x > 0 ? " el-pos" : x < 0 ? " el-neg" : ""; }
