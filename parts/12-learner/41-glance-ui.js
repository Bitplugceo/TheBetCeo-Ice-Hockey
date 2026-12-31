/* PART of index.html. */
(function () {
  "use strict";
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function startMs(p) { var t = Date.parse(p && (p.eventDate || p.kickoff || p.startTime) || ""); return Number.isFinite(t) ? t : NaN; }
  function glanceHtml() {
    var pool = typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : [];
    pool = Array.isArray(pool) ? pool : [];
    var rec = typeof ihTrackerRecord === "function" ? ihTrackerRecord(pool) : { settled: 0, wins: 0, losses: 0, pushes: 0, winPct: NaN };
    var now = Date.now(), auto = 0, voided = 0, waiting = {}, upcoming = {};
    pool.forEach(function (p) {
      if (typeof ihIsAutoPick === "function" && ihIsAutoPick(p)) auto++;
      var r = String(p && p.resultStatus || "").toLowerCase();
      if (/^(void|cancel)/.test(r)) { voided++; return; }
      if (p && p.nowOff === true) return; /* NO PLAY by now: not an open pick */
      if ((typeof ihTrackerPickOutcome === "function" && ihTrackerPickOutcome(p)) || (r && r !== "pending")) return;
      var t = startMs(p), key = String(p.eventId || ((p.homeTeam || "") + "|" + (p.awayTeam || "") + "|" + (p.eventDate || "")));
      if (Number.isFinite(t) && now > t) waiting[key] = 1; else upcoming[key] = 1;
    });
    var nW = Object.keys(waiting).length, nU = Object.keys(upcoming).length;
    var api = window.ihEvPromotions, entries = [];
    try { entries = api && typeof api.liveEntries === "function" ? api.liveEntries() || [] : []; } catch (_e) { entries = []; }
    var al = null; try { al = typeof window.ihALLiveSummary === "function" ? window.ihALLiveSummary() : null; } catch (_a) { al = null; }
    var advKeys = al ? Object.keys(al.adv || {}) : [];
    var off = false; try { off = !!(api && typeof api.killed === "function" && api.killed()); } catch (_e) {}
    var hit = Number.isFinite(rec.winPct) ? rec.winPct.toFixed(1) + "% hit rate" : "no decided picks yet";
    /* one count and one last change, from the same lists the boxes below show (shared/learner-honest.js) */
    var H = null; try { H = window.ihRatings.honest(); } catch (_h) { H = null; }
    /* what plays now, each thing once: the log above keeps every step of the same setting, so it is no count. NaN as long as it could not be read */
    /* Batch 4: LIVE count from one registry incl Omega, EdgeLab, brain */
    var omegaLive = false; try { var _os = window.ihOmega && window.ihOmega.state ? window.ihOmega.state() : null; omegaLive = !!(_os && _os.calibFit && _os.calibFit.active && _os.level >= 2); } catch (_o) {}
    var edgePaused = 0; try { edgePaused = window.ihEdgeLab && window.ihEdgeLab.scopes ? Array.from(window.ihEdgeLab.scopes(false).values()).filter(function (x) { return x.status === "PAUSED"; }).length : 0; } catch (_e2) {}
    var brainState = "not read yet"; try { var _br = LearnerHonest.brain(); brainState = _br && /LIVE|PROVEN/i.test(_br[1]) && !/TESTING/i.test(_br[1]) ? "LIVE" : "TESTING"; } catch (_b) {}
    var reg = window.IHBatch4 ? window.IHBatch4.liveRegistry({ al: al && !al.off ? al.projections.length : 0, god: al && !al.off ? al.thresholds.length : 0, adv: al && !al.off ? advKeys.length : 0, honest: !!(H && H.state === "LIVE"), omega: omegaLive && !(al && al.off), edgeLabPaused: al && al.off ? 0 : edgePaused, brain: brainState }) : null;
    var live = al ? (reg ? reg.count : 0) : NaN;
    var changes = entries.filter(function (e) { return e && (e.state === "CANARY" || e.state === "CHAMPION"); }).map(function (e) { var c = e.challenger || e.champion || {}; return { what: String(e.kind || "setting").replace(/_/g, " ") + " of " + (e.scope || e.key || "?"), at: c.sinceMs || ((e.history || [])[0] || {}).atMs, n: c.evidence && c.evidence.events }; });
    if (al && !al.off) al.projections.concat(al.thresholds, advKeys).forEach(function (k) { changes.push({ what: "learned correction of " + k, at: al.lastTrainingAt }); });
    if (H && H.state === "LIVE") changes.push({ what: "honest win chance went live", at: H.live });
    var honestTop = LearnerHonest.html({ live: live, off: off, changes: changes, parts: [["Honest win chance", H ? (H.state === "LIVE" ? "LIVE" : "TESTING, the shown chance is the engine's own") : "not read yet"]].concat(reg ? reg.parts : [], [LearnerHonest.brain()]) });
    return '<div id="ihLearnGlance">' + honestTop + '<div class="bbg-h">At a glance</div><div class="bbg-g">' +
      '<div class="bbg-t"><span>Predictions saved</span><b>' + pool.length + "</b><i>" + auto + " by the automatic run · " + (pool.length - auto) + " yours</i></div>" +
      '<div class="bbg-t"><span>Settled</span><b>' + rec.settled + "</b><i>" + rec.wins + "W-" + rec.losses + "L-" + rec.pushes + "P · " + hit + " · " + voided + " void kept apart</i></div>" +
      '<div class="bbg-t"><span>Waiting for results</span><b>' + nW + " match" + (nW === 1 ? "" : "es") + "</b><i>started; settled from the Sportradar final</i></div>" +
      '<div class="bbg-t"><span>Upcoming</span><b>' + nU + "</b><i>matches not started yet</i></div>" +
      '<div class="bbg-t"><span>Advanced stats</span><b>' + (advKeys.length ? "LIVE" : "TESTING") + "</b><i>special teams (power plays, penalties): " + (advKeys.length ? advKeys.map(function (k) { return esc(k) + " w=" + al.adv[k]; }).join(", ") : (al ? al.advGames + " settled games tested, used once it beats the model on unseen games" : "waiting for the learner")) + "</i></div>" +
      '<div class="bbg-t"><span>Live learned changes</span><b>' + live + "</b><i>" + (off ? "learner changes switched OFF" : "through the promotion registry, after beating the current setting on unseen games; the auto-pause can hide the picks of a weak league or market too") + "</i></div>" +
      "</div>" + '<div class="bbg-n">Everything here runs automatically: recording, settlement and the learner. Nothing needs your permission. Tap any box below to open it.</div></div>';
  }
  function mount() {
    try {
      var panel = document.getElementById("trackerAnalyticsPanel");
      if (!panel || typeof isTrackerConfigsView === "function" && !isTrackerConfigsView()) return;
      var host = panel.querySelector("#ihLearnGlanceHost");
      if (!host) { host = document.createElement("div"); host.id = "ihLearnGlanceHost"; }
      if (panel.firstChild !== host) panel.insertBefore(host, panel.firstChild);
      host.innerHTML = glanceHtml();
    } catch (_e) {}
  }
  var prev = window.renderConfigsPanel;
  window.renderConfigsPanel = function () {
    var out = typeof prev === "function" ? prev.apply(this, arguments) : undefined;
    mount();
    return out;
  };
  window.ihLearnGlance = { html: glanceHtml, mount: mount };
})();
