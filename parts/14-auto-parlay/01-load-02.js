/* PART of index.html. Inside , piece 1 of 7. */
/* LOCKED NOTE #27: chosen by the owner, see LOCKED-NOTES.md. */
  function freshCfg() { return { legs: 8, day: 0, allMode: true, leagues: [], minGrade: "B", rankBy: "WIN" }; }
   
  function load(srcObj) {
    var s = null;
    if (srcObj && typeof srcObj === "object") s = srcObj;
    else { try { s = JSON.parse(localStorage.getItem(LS_KEY) || "null"); } catch (e) { s = null; } }
    if (!s || typeof s !== "object" || s.v !== 1) s = { v: 1 };
    s.cfg = Object.assign(freshCfg(), s.cfg && typeof s.cfg === "object" ? s.cfg : {});
    s.cfg.legs = SlipMix.keep(s.cfg); s.cfg.noCap = 1;
    s.cfg.day = s.cfg.day === 1 ? 1 : 0;
    if (!Array.isArray(s.cfg.leagues)) s.cfg.leagues = [];
    s.cfg.leagues = s.cfg.leagues.filter(function (v, i, a) { return typeof v === "string" && v && a.indexOf(v) === i; });
    s.cfg.allMode = s.cfg.allMode !== false;
    s.cfg.minGrade = ["C", "B", "A"].indexOf(s.cfg.minGrade) >= 0 ? s.cfg.minGrade : "B";
     
    /* Design: saved predictions have no age limit here; a game is read again only when one of its lines moves */
    delete s.cfg.ttlH; delete s.cfg.diversify; delete s.cfg.skipNegEv; delete s.cfg.onlyPriced; delete s.odds;
    s.cfg.rankBy = s.cfg.rankBy === "TIME" ? "TIME" : "WIN";
    delete s.cfg.ev;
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
   
  
