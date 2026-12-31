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
      if (typeof localStorage !== "undefined" && localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1") return false;
      var _al = typeof window !== "undefined" && typeof window.ihALGetState === "function" ? window.ihALGetState() : null;
      if (_al && (_al.mode === "LEARN" || _al.mode === "OFF")) return false;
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
