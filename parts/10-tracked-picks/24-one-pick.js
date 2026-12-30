/* PART of index.html. */

 
 
let g_trackerScrollLockY = 0;
 
function lockPageBehindTracker() {
if (document.body.classList.contains("tracker-open")) return;
  g_trackerScrollLockY = window.scrollY || window.pageYOffset || 0;
  document.body.classList.add("tracker-open");
  document.body.style.top = `-${g_trackerScrollLockY}px`;
}
 
function unlockPageBehindTracker() {
  const y = g_trackerScrollLockY || 0;
  document.body.classList.remove("tracker-open");
  document.body.style.top = "";
  window.scrollTo(0, y);
}
 
let _trackerHousekeepingTimer = null;
 
function startTrackerHousekeepingTicker() {
  stopTrackerHousekeepingTicker();
   
  _trackerHousekeepingTimer = setInterval(() => {
     
    try {
      

      renderTrackedPicks();
    } catch (_hkErr) {
      engineDebug("tracker housekeeping tick failed", { error: _hkErr?.message || String(_hkErr) });
    }
  }, 60000);
}
 
function stopTrackerHousekeepingTicker() {
   
  if (_trackerHousekeepingTimer) {
    clearInterval(_trackerHousekeepingTimer);
    _trackerHousekeepingTimer = null;
  }
}
 
async function openTrackerModal() {
  const modal = document.getElementById("trackerModal");
  if (!modal) return;
  g_trackerModalView = "picks";
  window.__trackerRenderLimit = 50;
  lockPageBehindTracker();
  window.__trackerOpener = document.activeElement;
modal.classList.add("open");
modal.setAttribute("aria-hidden", "false");
try { document.getElementById("trackerCloseBtn").focus({ preventScroll: true }); } catch (_f) {}
updateTrackerInsightsButton();
  syncTrackerModalView();
  /* Design: the page is on the screen before its picks are worked out. */
  if (window.IH_SHADOW !== true && !document.hidden) await new Promise((go) => { requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); });
  try { await window.primeTrackerStateForRun(); } catch (_prime) { engineDebug("tracker not ready", { error: _prime?.message || String(_prime) }); }
if (!modal.classList.contains("open")) return;
refreshTrackerInBackground(true);
  scheduleLiveClockPoll(0);
  startLiveClockTicker();
  startTrackerHousekeepingTicker();
}
 
function closeTrackerModal() {
  const modal = document.getElementById("trackerModal");
  if (!modal) return;
  g_trackerModalView = "picks";
  clearTrackerFollowupRefresh();
  clearTimeout(_liveClockPollTimer);
  _liveClockPollTimer = null;
  stopLiveClockTicker();
  stopTrackerHousekeepingTicker();
  modal.classList.remove("open");
  syncTrackerModalView();
  modal.setAttribute("aria-hidden", "true");
unlockPageBehindTracker();
const opener = window.__trackerOpener, goBack = () => { try { if (opener && document.contains(opener) && (document.activeElement === document.body || modal.contains(document.activeElement)) && !modal.classList.contains("open")) opener.focus({ preventScroll: true }); } catch (_f) {} };
window.__trackerOpener = null;
goBack();
setTimeout(goBack, 200); /* the page behind comes back a moment later */
}
 
let g_trackerRenderToken = 0;

 
 
function isRetainedMarketKey(marketKey) {
   
  return new Set(["ft", "p1", "team_a", "team_b", "handicap", "winner", "q1"])
    .has(String(marketKey || "").toLowerCase());
}
 

 
 
const IH_LEAGUE_NAMES_KEY = "IH_LEAGUE_NAMES_V1";
function ihLeagueNameMap() { try { const m = JSON.parse(localStorage.getItem(IH_LEAGUE_NAMES_KEY) || "{}"); return m && typeof m === "object" ? m : {}; } catch (_e) { return {}; } }
window.ihRememberLeagueNames = function (rows) {
  if (!Array.isArray(rows) || !rows.length) return;
  const m = ihLeagueNameMap(); let changed = false;
  rows.forEach(function (r) { if (!r || r.id == null || !r.name) return; const v = (r.category ? String(r.category) + " — " : "") + String(r.name); const k = "ih_" + String(r.id); if (m[k] !== v) { m[k] = v; changed = true; } });
  if (!changed) return;
  const keys = Object.keys(m); if (keys.length > 600) keys.slice(0, keys.length - 600).forEach(function (k) { delete m[k]; });
  try { localStorage.setItem(IH_LEAGUE_NAMES_KEY, JSON.stringify(m)); } catch (_e) {}
};
function ihLeagueNameFallback(k) {
  const id = String(k || "").toLowerCase();
  const m = ihLeagueNameMap(); if (m[id]) return m[id];
  try { const c = JSON.parse(localStorage.getItem("IH_SR_HOCKEY_LEAGUES_V1") || "null"); const rows = c && Array.isArray(c.rows) ? c.rows : []; const r = rows.find(function (x) { return x && "ih_" + String(x.id) === id; }); if (r && r.name) return (r.category ? r.category + " — " : "") + r.name; } catch (_e) {}
  return "";
}
function ihTrackerLeagueLabel(key) {
const k = String(key || "");
if (!k) return "";
  try {
    const ls = document.getElementById("leagueSelect");
    if (ls && ls.options) {
      for (let i = 0; i < ls.options.length; i++) {
        if (String(ls.options[i].value) === k) return String(ls.options[i].textContent || k).trim() || k;
      }
    }
  } catch (_tlE) {}
  return ihLeagueNameFallback(k) || k;
}
function ihIsAutoPick(p) { return !!(p && (p.auto === true || /^auto\|/.test(String(p.signature || "")))); }
function ihTrkSrcOk(p) { const src = window.__ihTrkSrc || "all"; return src === "all" || (src === "auto") === ihIsAutoPick(p); }
function ihSrcFilterHtml() {
  const src = window.__ihTrkSrc || "all";
  const b = (k, t) => `<button type="button" data-ih-src="${k}" aria-pressed="${src === k}" style="font-size:11px;font-weight:800;padding:3px 10px;border-radius:12px;border:1px solid var(--muted);cursor:pointer;${src === k ? "background:var(--tracker-strong, #333);color:var(--panel, #fff);" : "background:transparent;color:inherit;"}">${t}</button>`;
  return `<div id="ihAutoFilterBar" style="display:flex;gap:6px;margin:6px 0 2px;flex-wrap:wrap;">${b("all", "All")}${b("my", "My picks")}${b("auto", "Auto")}</div>`;
}
if (typeof document !== "undefined") document.addEventListener("click", (e) => { const t = e.target && e.target.closest && e.target.closest("[data-ih-src]"); if (!t) return; window.__ihTrkSrc = t.getAttribute("data-ih-src"); try { renderTrackedPicks(); } catch (_e) {} });
/* Design: one pick per game and market, the same on every screen. It moves with the bookmaker's line, or becomes NO PLAY; the background run's newest prediction and the bookmaker's list bring the line of now.
   Hockey decides by chance, so how far a line may go is counted from the chance and how much goals swing. */
var ihOnePick = (function () {
  var fin = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)), pulled = 0;
  var sideOf = (p) => { var t = String(p && p.side || "").toLowerCase(); return t === "team_a" ? "home" : t === "team_b" ? "away" : /^(over|under|home|away)$/.test(t) ? t : ""; };
  var lineOf = (p) => (p && fin(p.lineAtPick) ? Number(p.lineAtPick) : p && fin(p.line) ? Number(p.line) : null), madeAt = (p) => Date.parse(String(p && p.createdAt || "")) || Number(p && p.autoCapturedAt) || 0;
  var swing = (mk, proj) => (mk === "handicap" || !(Number(proj) > 0) ? 2.4 : Math.sqrt(Math.max(0.5, Number(proj)))), AP = () => window.IHAutoParlay;
  var answer = (m, at) => (m && fin(m.line) ? { at: at || 0, line: Number(m.line), side: sideOf(m), plays: m.play === undefined ? !!m.confidence && m.trackable !== false && m.pick !== "NO PLAY" : m.play === true, reach: engineRule.hard() ? m.reach || null : undefined,
    chance: fin(m.winProbability) && Number(m.winProbability) > 0 ? Number(m.winProbability) / Math.max(1e-9, 1 - (Number(m.pushProbability) || 0)) : null, need: Number(m.effectiveThreshold) > 0 ? Number(m.effectiveThreshold) : 0.55, sd: swing(m.marketKey, m.proj), grade: m.confidenceGrade || m.confidence || "", proj: fin(m.projection) ? Number(m.projection) : fin(m.proj) ? Number(m.proj) : null } : null);
  /* the fields of a pick that change when it moves with the line */
  var MOVES = ["openLine", "nowOff", "nowLine", "movedAt", "line", "lineAtPick", "displayLineUsed", "pick", "displayPick", "predictionText", "winProbability", "pushProbability", "lossProbability", "edge", "edgePct", "proj", "projection", "confidence", "confidenceGrade", "confidenceDisplay", "midLine", "midPick", "midEdge", "midWinProbability", "updatedAt", "sportyBook", "reach", "side", "dq"]; /* the side too: the text of a pick and its result always speak of the same bet */
  function textAt(p, line) { var t = String(p.predictionText || p.pick || ""), s = sideOf(p), v = s === "away" ? -line : line; return (s === "home" || s === "away" ? t.replace(/[+-]?\d+(\.\d+)?\s*$/, (v > 0 ? "+" : "") + v) : t.replace(/-?\d+(\.\d+)?\s*$/, String(line))); }
  function gradeOf(p, win) { var C = window.iceHockeyModel && window.iceHockeyModel.config || {}, G = (p.marketKey === "handicap" ? C.GRADE_WINNER : C.GRADE_TOTAL) || { A: 0.65, B: 0.58 }; return win >= G.A ? "A" : win >= G.B ? "B" : "C"; }
  function move(p, x) {
    if (p.openLine == null) p.openLine = x.first;
    p.movedAt = x.at; p.updatedAt = new Date(Math.max(Date.now(), x.at)).toISOString(); if (!x.play) { p.nowOff = true; p.nowLine = x.line; return; }
    var t = textAt(p, x.line), moved = Math.abs(x.line - Number(lineOf(p))) > 1e-6, proj = x.m && fin(x.m.proj) ? x.m.proj : fin(p.projection) ? Number(p.projection) : fin(p.proj) ? Number(p.proj) : null, side = sideOf(p);
    delete p.nowOff; delete p.nowLine; p.line = p.lineAtPick = p.displayLineUsed = x.line; ["pick", "displayPick", "predictionText"].forEach((k) => { if (k in p) p[k] = t; });
    if (moved) ["sportyBook", "midLine", "midPick", "midEdge", "midWinProbability"].forEach((k) => delete p[k]);
    if (proj !== null) p.proj = p.projection = proj; if (x.m && x.m.reach !== undefined) { if (x.m.reach) p.reach = x.m.reach; else delete p.reach; }
    if (fin(x.chance)) { p.winProbability = x.chance; if (Number(x.line) % 1) { p.pushProbability = 0; p.lossProbability = 1 - x.chance; } else { delete p.pushProbability; delete p.lossProbability; } /* on a whole line the chance of a push is not known here */ }
    if (side === "home" || side === "away") { if (fin(x.chance)) p.edge = p.edgePct = (x.chance - 0.5) * 100; } else if (proj !== null) p.edge = side === "over" ? proj - x.line : x.line - proj;
    p.confidence = p.confidenceGrade = p.confidenceDisplay = x.grade || (fin(x.chance) ? gradeOf(p, x.chance) : p.confidence);
  }
  /* two copies of one open pick: the one that moved last says where it stands */
  function newer(r, a, b) {
    var wait = (x) => String(x && x.resultStatus || "pending").toLowerCase() === "pending"; if (!r || typeof r !== "object" || !wait(r)) return r;
    var o = [a, b].filter((x) => x && x.side && wait(x) && (Number(x.movedAt) || 0) > (Number(r.movedAt) || 0)).sort((x, y) => y.movedAt - x.movedAt)[0]; if (!o) return r;
    r = Object.assign({}, r); MOVES.forEach((k) => { if (o[k] === undefined) delete r[k]; else r[k] = o[k]; }); return r;
  }
  var P = window.LineWatch.page({
    picks: () => (typeof g_trackerState !== "undefined" && g_trackerState && g_trackerState.activePicks) || [], all: () => { var T = typeof g_trackerState !== "undefined" ? g_trackerState : null; return T ? (T.activePicks || []).concat(T.archivedPicks || []) : []; }, open: (p) => !p.lean && p.isShadow !== true && !p.lineCorrected && !/^manual/i.test(String(p.eventId || "")) && String(p.resultStatus || "pending").toLowerCase() === "pending",
    ids: (p) => [p.eventId], market: (p) => p.marketKey, side: sideOf, line: lineOf, at: madeAt, steps: () => [0.5, 1],
    newest: (ids, mk) => {
      var A = AP(), x = A && A.saved && ids.map((i) => A.saved.rows[String(i || "").replace(/^sr:match:/i, "")]).find(Boolean), q = x && Number(x.start) > Date.now() && x.mode === engineRule.tag() && window.ihFastRepredict.current(x) && Array.isArray(x.picks) ? /* only an answer of the rules of now counts */ x.picks.find((y) => String(y.k).toLowerCase() === mk) : null;
      return q ? answer({ marketKey: q.k, line: q.line, reach: q.rc, side: q.s, play: q.play === true, winProbability: q.prob, pushProbability: q.pu, effectiveThreshold: q.th, proj: q.proj, confidenceGrade: q.g }, Number(x.at)) : null;
    },
    now: (p, mk) => {
      var A = AP(), L = A && p.homeTeam ? A.linesOfGame({ key: "pick|" + p.eventId, value: String(p.eventId), home: p.homeTeam, away: p.awayTeam, league: p.league, eventDate: p.eventDate }) : null, q = L && L.lines[A.fields[mk]];
      return q ? { at: L.at, line: Number(q.line) } : null;
    },
    self: (p) => answer(Object.assign({}, p, { line: lineOf(p), play: true }), 0), name: (p) => String(p.predictionText || p.displayPick || p.pick || ""), plays: (m) => !!sideOf(m) && !!m.pick && !/^(NO PLAY|LINE UNAVAILABLE)$/i.test(String(m.pick)),
    start: (p) => ihScheduledFixtureStartMs(p), opened: (p) => (fin(p.openLine) ? Number(p.openLine) : null), off: (p) => p.nowOff === true, seen: (p) => p.movedAt, shown: (p) => p.nowLine, quiet: () => window.IH_SHADOW === true, move: move,
    drop: (list) => { list.forEach((p) => applyTrackedPickDeletion(p.signature)); }, save: () => { rebuildTrackerStats(); renderTrackedPicks(); scheduleTrackerSave(); },
    none: (m) => Object.assign(m, { confidence: "", confidenceGrade: "", confidenceDisplay: "" }),
    wear: (m, f) => {
      var t = String(f.predictionText || f.displayPick || f.pick || ""), g = f.confidenceGrade || f.confidence || "", same = lineOf(f) === Number(m.line) && sideOf(f) === sideOf(m);
      return Object.assign({}, m, { pick: t, displayPick: t, predictionText: t, line: lineOf(f), displayLineUsed: lineOf(f), side: f.side, winProbability: fin(f.winProbability) ? Number(f.winProbability) : m.winProbability, pushProbability: Number(f.pushProbability) || 0, confidence: g, confidenceGrade: g, confidenceDisplay: g,
        edge: fin(f.edge) ? Number(f.edge) : m.edge, isLock: f.isLock === true, projectionOnly: false, fullModel: true, noPlayReason: "", note: "", sportyBook: f.sportyBook || (same ? m.sportyBook : null) || null });
    },
    redraw: () => { AP().fillReady(); }
  });
  /* the tracker asks for the background run's newest predictions at most every ten minutes */
  function fresh() { var A = AP(); if (window.IH_SHADOW === true || !A || !A.pullSaved || document.hidden || Date.now() - pulled < 6e5 || !P.any()) return; pulled = Date.now(); Promise.resolve(A.pullSaved()).then(() => { if (Object.keys(A.saved.rows).length) renderTrackedPicks(); }).catch(() => {}); }
  /* the line in the box of a result of just now */
  function boxLine(p, ids) { var n = answer(p, 0); return n ? P.boxLine(Object.assign({}, p, { createdAt: "", autoCapturedAt: 0, lineAtPick: p.line }), n, ids) : ""; }
  return Object.assign({}, P, { answer: answer, boxLine: boxLine, fresh: fresh, newer: newer });
})();
window.ihOnePick = ihOnePick;
