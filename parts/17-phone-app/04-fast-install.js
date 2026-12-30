/* PART of index.html. */
(function ihFastInstall() {
  "use strict";
  var VERSION = "IH-FAST-1", MAX_AGE_MS = 12 * 3600e3;
  var WIN_KEYS = ["__ihFixtureNeutral", "__ihSeasonInfo", "__ihH2HInfo", "__fixtureTournamentId", "__h2hEntryCache", "__h2hGateRows", "__ihAutoFillMeta", "__seriesDateCache", "__ihCrossLeague", "__ihGamesUsed"];
  var EV_KEEP = 20;
  function fieldEls() {
    var out = [];
    document.querySelectorAll("input[id], textarea[id], select[id]").forEach(function (el) {
      var id = el.id;
      if (!id || /Market$/.test(id) || id === "leagueSelect" || id === "fixtureSelect" || id === "teamAName" || id === "teamBName") return;
      if (/^[ab][A-Z0-9]/.test(id) || /H2H/i.test(id)) out.push(el);
    });
    return out;
  }
  function jclone(v) { try { var s = JSON.stringify(v); return s === undefined ? undefined : JSON.parse(s); } catch (_e) { return undefined; } }
  function teamId(t) { return t && (t.id != null ? String(t.id) : ""); }
  function trimEvents(list, own, other) {
    if (!Array.isArray(list) || !own) return null;
    var mine = list.filter(function (e) { return e && (teamId(e.homeTeam) === String(own) || teamId(e.awayTeam) === String(own)); });
    mine.sort(function (a, b) { return (Number(b.startTimestamp) || 0) - (Number(a.startTimestamp) || 0); });
    var keep = mine.slice(0, EV_KEEP);
    mine.slice(EV_KEEP).forEach(function (e) { var h = teamId(e.homeTeam), a = teamId(e.awayTeam); if (other && (h === String(other) || a === String(other))) keep.push(e); });
    return jclone(keep.map(function (e) {
      var t = e.tournament || {}, ut = t.uniqueTournament || {}, tm = function (x) { return x ? { id: x.id, name: x.name, shortName: x.shortName, nameCode: x.nameCode } : x; };
      return { id: e.id, startTimestamp: e.startTimestamp, status: e.status, homeTeam: tm(e.homeTeam), awayTeam: tm(e.awayTeam), homeScore: e.homeScore, awayScore: e.awayScore, winnerSide: e.winnerSide, seasonId: e.seasonId,
        tournament: { name: t.name, uniqueTournament: { id: ut.id, name: ut.name } } };
    }));
  }
  function countList(id) { var el = document.getElementById(id); return el ? String(el.value || "").split(/[,;\s]+/).filter(function (x) { return x !== ""; }).length : 0; }
  function startMsOf(o) {
    var d = (o && o.dataset) || {}, raw = d.eventTimestamp || d.startTimestamp || d.eventDate || "", n = Number(raw);
    return isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : Date.parse(String(raw));
  }
  function norm(s) { try { return typeof normalizeTeamName === "function" ? normalizeTeamName(s) : String(s || "").toLowerCase().trim(); } catch (_e) { return String(s || "").toLowerCase().trim(); } }
  function signature(picks) {
    var skip = /(^|_)(at|ts)$|At$|time|Time|stamp|Stamp|seq|Seq|gen|Gen|^created|^updated/;
    var clean = function (v, deep) {
      if (typeof v === "number") return isFinite(v) ? Math.round(v * 1e6) / 1e6 : String(v);
      if (typeof v === "string" || typeof v === "boolean" || v === null) return v;
      if (!v || typeof v !== "object" || deep > 8) return undefined;
      if (Array.isArray(v)) return v.map(function (x) { return clean(x, deep + 1); });
      var o = {}; Object.keys(v).sort().forEach(function (k) { if (!skip.test(k)) o[k] = clean(v[k], deep + 1); }); return o;
    };
    return JSON.stringify((Array.isArray(picks) ? picks : []).map(function (p) { return clean(p || {}, 0); }));
  }
  function capture() {
    var o = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
    if (!o || !o.value) return null;
    var snap = { v: VERSION, f: IHFormula.ID, at: Date.now(), id: String(o.value), start: startMsOf(o), league: String((document.getElementById("leagueSelect") || {}).value || ""),
      A: String((document.getElementById("teamAName") || {}).value || ""), B: String((document.getElementById("teamBName") || {}).value || ""),
      nA: Math.min(10, countList("aFTScored")), nB: Math.min(10, countList("bFTScored")), fields: {}, lex: {}, win: {}, ev: {}, verified: false };
    fieldEls().forEach(function (el) { var e = { v: el.value }; if (el.type === "checkbox" || el.type === "radio") e.c = !!el.checked; snap.fields[el.id] = e; });
    try { snap.lex.selectedTeamIds = jclone(selectedTeamIds); } catch (_e) {}
    try { snap.lex.g_fetchMeta = jclone(g_fetchMeta); } catch (_e) {}
    try { snap.lex.context = jclone(AppState.context.data); snap.lex.injuries = jclone(AppState.injuries); } catch (_e) {}
    WIN_KEYS.forEach(function (k) { if (window[k] !== undefined) { var v = jclone(window[k]); if (v !== undefined) snap.win[k] = v; } });
    var ids = snap.lex.selectedTeamIds || {};
    snap.ev.A = trimEvents(window.__lastEventsA, ids.A, ids.B); snap.ev.B = trimEvents(window.__lastEventsB, ids.B, ids.A);
    try { snap.carry = jclone(window.iceHockeyModel.carry()); } catch (_e) {}
    snap.bytes = (JSON.stringify(snap) || "").length;
    return snap;
  }
  function apply(snap) {
    if (!snap || snap.v !== VERSION) return false;
    try { window.iceHockeyModel.seed(snap.carry); } catch (_e) {}
    Object.keys(snap.fields || {}).forEach(function (id) { var el = document.getElementById(id), e = snap.fields[id]; if (!el || !e) return; el.value = e.v; if (e.c != null) el.checked = !!e.c; });
    var L = snap.lex || {};
    try { if ("selectedTeamIds" in L) { var ti = L.selectedTeamIds || {}; selectedTeamIds.A = ti.A == null ? null : ti.A; selectedTeamIds.B = ti.B == null ? null : ti.B; } } catch (_e) {}
    try { if ("g_fetchMeta" in L) g_fetchMeta = L.g_fetchMeta ? jclone(L.g_fetchMeta) : defaultFetchMeta(); } catch (_e) {}
    try { if ("injuries" in L) ["A", "B"].forEach(function (t) { AppState.injuries[t] = L.injuries && L.injuries[t] ? jclone(L.injuries[t]) : defaultInjuryMeta(); }); } catch (_e) {}
    try { if (L.context) AppState.context.data = jclone(L.context); if (L.injuries) { if (L.injuries.A) AppState.injuries.A = jclone(L.injuries.A); if (L.injuries.B) AppState.injuries.B = jclone(L.injuries.B); } } catch (_e) {}
    Object.keys(snap.win || {}).forEach(function (k) { if (WIN_KEYS.indexOf(k) >= 0) window[k] = jclone(snap.win[k]); });
    window.__lastEventsA = jclone((snap.ev || {}).A) || null; window.__lastEventsB = jclone((snap.ev || {}).B) || null;
    ["aAutoTag", "bAutoTag"].forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = "inline"; });
    var h2h = document.getElementById("h2hAutoTag"); if (h2h) h2h.style.display = (snap.win.__h2hEntryCache || []).length ? "inline" : "none";
    [["a", snap.nA], ["b", snap.nB]].forEach(function (x) { var it = document.getElementById(x[0] + "IntegrityTag"); if (!it) return; var n = Number(x[1]) || 0; it.style.display = n ? "inline" : "none"; it.style.color = n >= 5 ? "#2f8f4a" : "#d98a00"; it.textContent = "· " + n + "/10 games"; });
    try { validateFetchSection(); } catch (_e) {}
    ihShowGames();
    window.__ihFastApplied = { at: Date.now(), snapshotAt: snap.at, eventId: snap.id };
    return true;
  }
  function usable(snap, o, nowMs) {
    var now = nowMs || Date.now();
    if (!snap || snap.v !== VERSION || snap.verified !== true || !o) return false;
    if (String(snap.id) !== String(o.value) || snap.league !== String((document.getElementById("leagueSelect") || {}).value || "")) return false;
    if (norm(snap.A) !== norm((document.getElementById("teamAName") || {}).value) || norm(snap.B) !== norm((document.getElementById("teamBName") || {}).value)) return false;
    var start = startMsOf(o); if (isFinite(start) && start > 0 && now >= start) return false;
    /* Design: a game that was still to play when these numbers were saved and is over now counts too: then the stats are fetched again */
    /* LOCKED NOTE #13: chosen by the owner, see LOCKED-NOTES.md. */
    var gu = snap.win && snap.win.__ihGamesUsed; if (gu && GamesUsed.playedSince(gu.next, Number(snap.at), now, start || gu.start, 2.6 * 3600e3)) return false;
    return now - Number(snap.at) >= -60e3 && now - Number(snap.at) <= MAX_AGE_MS;
  }
  var seen = {};
  async function fetchSnap(id) {
    var k = String(id || ""); if (seen[k] && Date.now() - seen[k].at < 10 * 60e3) return seen[k].snap;
    var snap = null;
    try {
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null, t = ctrl ? setTimeout(function () { ctrl.abort(); }, 2500) : null;
      var r = await fetch(String(IH_WORKER_BASE_URL).replace(/\/+$/, "") + "/ih/fast?id=" + encodeURIComponent(k), { cache: "no-store", credentials: "omit", signal: ctrl ? ctrl.signal : undefined });
      if (t) clearTimeout(t);
      var j = r.ok ? await r.json() : null; snap = j && j.ok && j.rows ? j.rows[k] || null : null;
    } catch (_e) { snap = null; }
    seen[k] = { at: Date.now(), snap: snap }; return snap;
  }
  function fastNote(snap, o) {
    var mins = Math.max(1, Math.round((Date.now() - snap.at) / 60000)), age = mins < 90 ? mins + " min" : Math.round(mins / 60) + " h";
    var esc = typeof safeText === "function" ? safeText : function (s) { return String(s || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    try {
      setStatusHTML('<div style="font-weight:bold;">⚡ Using the stats saved by the automatic prediction ' + age + " ago (no stats fetch): " + esc(snap.A) + " " + (Number(snap.nA) || 0) + "/10 • " + esc(snap.B) + " " + (Number(snap.nB) || 0) + '/10. <button type="button" id="ihFastRefreshBtn" style="margin-left:6px;padding:2px 8px;font-size:12px;">Refresh stats</button></div>', "ok");
    } catch (_s) {}
    setTimeout(function () {
      var b = document.getElementById("ihFastRefreshBtn");
      if (b) b.onclick = function () { window.__ihFastForceFull = false; seen = {}; try { withErrorBoundary(fetchMatchData, "fetchStats_fastRefresh")(); } catch (_r) {} };
    }, 0);
  }
  function tryApplyForSelectedFixture() {
    try {
      if (window.IH_SHADOW === true) {
        var vs = window.__ihFastVerifySnap; if (!vs) return null; window.__ihFastVerifySnap = null;
        return apply(vs) ? Promise.resolve({ ok: true, fast: true, verifying: true }) : null;
      }
      if (window.__ihFastForceFull === true) { window.__ihFastForceFull = false; return null; }
      var o = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
      if (!o || !o.value) return null;
      var gen = window.__ihMatchGen;
      return (async function () {
        var snap = await fetchSnap(o.value);
        if (gen !== window.__ihMatchGen) return { ok: false, stale: true };
        if (usable(snap, o) && apply(snap)) {
          fastNote(snap, o);
          try { engineDebug("Fast predict: stats saved by the automatic run", { eventId: snap.id, savedAt: new Date(snap.at).toISOString(), nA: snap.nA, nB: snap.nB }); } catch (_d) {}
          return { ok: true, fast: true, snapshotAt: snap.at, snap: snap };
        }
        return withErrorBoundary(fetchMatchData, "fetchESPN_pickFixture")();
      })();
    } catch (_e) { return null; }
  }
  function savedPicks(picks) {
    return (Array.isArray(picks) ? picks : []).filter(function (p) { return p && p.marketKey && p.marketKey !== "winner_total" && p.line != null && isFinite(Number(p.line)); }).map(function (p) {
      var play = !!p.confidence && p.trackable !== false && p.pick !== "NO PLAY", h = p.sevenTen && p.sevenTen.h2h && p.sevenTen.h2h.status;
      return { k: String(p.marketKey), n: String(p.name || ""), pick: String(play ? p.displayPick || p.pick : "NO PLAY"), line: Number(p.line), rc: p.reach || null, dq: p.dq || null, ml: Number(p.midLine != null ? p.midLine : p.line), s: String(p.side || ""), g: p.confidence || null, prob: p.winProbability, pu: p.pushProbability, edge: p.edge, proj: p.proj != null ? p.proj : p.projection, play: play, th: Number(p.effectiveThreshold) > 0 ? Number(p.effectiveThreshold) : null, lk: p.isLock === true, h: h || null, why: play ? null : String(p.noPlayReason || "").slice(0, 160) || null };
    });
  }
  /* made by the formula that plays now? */
  function current(s) { return !!s && s.f === IHFormula.ID; }
  window.ihFastRepredict = { current: current, savedPicks: savedPicks, VERSION: VERSION, MAX_AGE_MS: MAX_AGE_MS, capture: capture, apply: apply, usable: usable, signature: signature, fastNote: fastNote, tryApplyForSelectedFixture: tryApplyForSelectedFixture };
})();
