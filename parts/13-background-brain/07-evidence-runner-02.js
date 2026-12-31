/* PART of index.html. */
function current() {
  var a = state.local, b = state.server;
  if (a && b) return Number(b.generatedAtMs) > Number(a.generatedAtMs) ? b : a;
  return a || b || null;
}
function statusPill(s) {
  var color = s === "VALIDATED" ? "#4bdd9a" : s === "PROMISING" ? "#ffc66d" : s === "REJECTED" ? "#ff6d7a" : "#99a8ba";
  return '<span style="display:inline-block;padding:1px 7px;border-radius:9px;border:1px solid ' + color + ";color:" + color + ';font-size:10px;font-weight:800">' + esc(s) + "</span>";
}
function liveChangesHtml() {
  var api = window.ihEvPromotions;
  var entries = (api && typeof api.liveEntries === "function" ? api.liveEntries() : []).filter(function (e) { return e && typeof e === "object" && !Array.isArray(e); }).map(function (e) { var c = Object.assign({}, e); ["history", "championHistory", "rejected"].forEach(function (k) { if (c[k] != null && !Array.isArray(c[k])) c[k] = []; else if (c[k]) c[k] = c[k].filter(function (x) { return x && typeof x === "object"; }); }); return c; });
  var off = api && typeof api.killed === "function" && api.killed();
  var live = entries.filter(function (e) { return e.state === "CANARY" || e.state === "CHAMPION"; });
  var past = entries.filter(function (e) { return e.state !== "CANARY" && e.state !== "CHAMPION"; });
  var pill = function (s) { var c = s === "CHAMPION" ? "#4bdd9a" : s === "CANARY" ? "#ffc66d" : "#ff6d7a"; return '<span style="display:inline-block;padding:1px 7px;border-radius:9px;border:1px solid ' + c + ";color:" + c + ';font-size:10px;font-weight:800">' + esc(s) + "</span>"; };
  var row = function (e) {
    var last = (e.history || []).slice(-1)[0];
    var mon = e.monitor ? " · fresh-game check: " + esc(e.monitor.verdict) + " (" + esc(e.monitor.n) + (e.monitor.need ? "/" + esc(e.monitor.need) : "") + " games)" : "";
    return '<div style="border-top:1px solid #1d2c44;padding:5px 0"><b>' + esc(e.scope) + "</b> " + pill(e.state) + ' <span style="color:#99a8ba">' + esc(e.kind) + (e.state === "CANARY" ? " · " + Math.round((e.canaryShare || 0.2) * 100) + "% of games" : "") + mon + "</span><br>" +
      '<span style="font-size:11px">' + esc(e.explanation || "") + "</span>" + (last ? '<br><span style="font-size:10px;color:#99a8ba">' + esc(new Date(last.atMs).toLocaleString()) + ": " + esc(last.from) + " → " + esc(last.to) + "</span>" : "") + "</div>";
  };
  return '<div style="margin-top:8px;border:1px solid ' + (live.length ? "#4bdd9a" : "#223652") + ';border-radius:10px;padding:8px;background:#0f1d30">' +
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap"><b>Live changes made by the learner (' + live.length + ")</b>" +
    '<button type="button" onclick="window.ihEvPromotions&&window.ihEvPromotions.kill(!window.ihEvPromotions.killed());window.ihEvidence&&window.ihEvidence.render&&window.ihEvidence.render()" style="background:' + (off ? "#5a1f27" : "#14233a") + ';color:#fff;border:1px solid #2e4a7a;border-radius:8px;padding:3px 8px;font-size:11px">' + (off ? "Live changes OFF — turn on" : "Emergency off") + "</button></div>" +
    (live.length ? live.map(row).join("") : '<div style="font-size:11px;color:#99a8ba;margin-top:4px">None yet. A setting goes live only after it beats the current one on later, unseen games (at least 150 settled games, and clearly better after counting every setting that was tried). It is then used on 20% of the games first, and is rolled back if the next 40 games show it is worse.</div>') +
    (past.length ? '<details style="margin-top:4px"><summary style="cursor:pointer;font-size:11px">Rolled back / retired (' + past.length + ")</summary>" + past.map(row).join("") + "</details>" : "") +
    "</div>";
}
/* Design: the formula itself is judged by the past seasons (window.ihRatings.rows) */
function pastHtml() {
  var rows = window.ihRatings && window.ihRatings.rows ? window.ihRatings.rows() : []; if (!rows.length) return ""; if (window.ihRatings.ownRows) rows = rows.concat(window.ihRatings.ownRows());
  return '<div data-ih-past style="margin-top:8px;border:1px solid #223652;border-radius:10px;padding:8px;background:#0f1d30"><b>Past seasons played again</b>' + rows.map(function (x) { return '<div style="border-top:1px solid #1d2c44;padding:4px 0;font-size:11px"><b>' + esc(x[0]) + '</b><br><span style="color:#99a8ba">' + esc(x[1]) + "</span></div>"; }).join("") + "</div>";
}
function cardHtml() {
  var r = whole(current());
  var head = '<section class="bbal-card" style="border:1px solid #2e4a7a;border-radius:14px;padding:12px;margin-bottom:12px;background:#0d1626;color:#eaf0f8;font:13px/1.45 system-ui,sans-serif">' +
    '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><div><div style="font-weight:900;font-size:15px">🧪 Evidence Centre <small style="color:#99a8ba;font-weight:600">(unified learner · IH-EVIDENCE-V1)</small></div>' +
    '<div style="color:#99a8ba;font-size:11px">Live picks change only through the proven settings below (watched on the next 40 games, then kept or rolled back automatically). Everything else here is research.</div></div>' +
    '<div style="display:flex;gap:6px"><button type="button" onclick="window.ihEvidence&&window.ihEvidence.run(true)" style="background:#1b3a63;color:#fff;border:1px solid #2e4a7a;border-radius:8px;padding:5px 10px;font-weight:800">' + (state.running ? "Running…" : "Run now") + '</button>' +
    '<button type="button" onclick="window.ihEvidence&&window.ihEvidence.download()" style="background:#14233a;color:#cfe;border:1px solid #2e4a7a;border-radius:8px;padding:5px 10px">Report JSON</button></div></div>';
  if (state.lastError) head += '<div style="color:#ff6d7a;font-size:11px;margin-top:6px">Last run error: ' + esc(state.lastError) + "</div>";
  if (!r) return head + pastHtml() + '<div style="color:#99a8ba;margin-top:8px">No evidence report yet. It runs automatically two minutes after the app opens, and every six hours on the server.</div>' + liveChangesHtml() + "</section>";
  var c = r.coverage && r.coverage.totals || {};
  var bs = c.byStatus || {};
  var when = new Date(Number(r.generatedAtMs)).toLocaleString();
  var src = r.source && r.source.runner === "device" ? "this device" : "server (24/7 job)";
  var html = head + '<div style="margin-top:8px;color:#cfe">Report: ' + esc(when) + " · source " + esc(src) + " · engine " + esc(r.engine) + (r.formula ? " · formula " + esc(r.formula) + ": " + esc(r.ownRows) + " market rows of its own are judged, " + esc(r.olderRows) + " older ones only counted" : "") + "</div>";
  html += pastHtml() + liveChangesHtml();
  html += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:6px;margin-top:8px">' +
    [["Market rows", c.rows], ["Unique games", c.uniqueEvents], ["Settled games", c.settledEvents], ["VERIFIED settled games", c.verifiedSettledEvents], ["VERIFIED rows", bs.VERIFIED || 0], ["PARTIAL rows", bs.PARTIAL || 0], ["QUARANTINED rows", bs.QUARANTINED || 0], ["UNREPAIRABLE rows", bs.UNREPAIRABLE || 0]].map(function (x) {
      return '<div style="background:#111d31;border:1px solid #223652;border-radius:9px;padding:6px"><div style="font-size:18px;font-weight:900">' + esc(x[1] == null ? "NaN" : x[1]) + '</div><div style="font-size:10px;color:#99a8ba">' + esc(x[0]) + "</div></div>";
    }).join("") + "</div>";
  var qr = c.qualityReasonCounts || {};
  var qk = Object.keys(qr).sort(function (a, b) { return qr[b] - qr[a]; }).slice(0, 8);
  if (qk.length) html += '<div style="margin-top:8px;font-size:11px;color:#99a8ba">Top data-quality reasons: ' + qk.map(function (k) { return esc(k) + " " + qr[k]; }).join(" · ") + "</div>";
  var scopes = (r.coverage.scopes || []).filter(function (s) { return s.level === "league"; }).sort(function (a, b) { return b.verifiedSettledEvents - a.verifiedSettledEvents; }).slice(0, 25);
  html += '<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:800">League × market coverage (' + (r.coverage.scopes || []).filter(function (s) { return s.level === "league"; }).length + " scopes)</summary>" +
    '<table style="width:100%;font-size:11px;border-collapse:collapse;margin-top:6px"><tr style="color:#99a8ba"><td>Scope</td><td>Games</td><td>Settled</td><td>VERIFIED</td><td>L5</td><td>L4 only</td><td>Lines</td><td>Tier</td></tr>' +
    scopes.map(function (s) { return "<tr><td>" + esc(s.league + " · " + s.market) + "</td><td>" + s.uniqueEvents + "</td><td>" + s.settledEvents + "</td><td>" + s.verifiedSettledEvents + "</td><td>" + s.l5Complete + "</td><td>" + s.l4Only + "</td><td>" + s.withLine + "</td><td>" + esc(s.tier) + "</td></tr>"; }).join("") + "</table></details>";
  var exps = (r.experiments || []).slice().sort(function (a, b) { var o = { VALIDATED: 0, PROMISING: 1, REJECTED: 2, INSUFFICIENT_EVIDENCE: 3 }; return (o[a.status] - o[b.status]) || (b.events - a.events); });
  var shown = exps.filter(function (e) { return e.status !== "INSUFFICIENT_EVIDENCE"; }).slice(0, 30);
  html += '<details style="margin-top:6px"' + (shown.length ? " open" : "") + '><summary style="cursor:pointer;font-weight:800">Experiments (' + esc(JSON.stringify(r.summary && r.summary.byStatus || {})) + ")</summary>" +
    (shown.length ? shown.map(function (e) {
      var line = "play minimum " + esc(e.chosenThreshold == null ? "NaN" : e.chosenThreshold) + " x its normal distance above 50% (now " + esc(e.currentThreshold == null ? 1 : e.currentThreshold) + " x)" + (e.validation ? " · won " + pct(e.validation.hitRate) + " of " + esc(e.validation.n) + " unseen plays" : "");
      return '<div style="border-top:1px solid #1d2c44;padding:5px 0"><b>' + esc(e.scope) + "</b> " + statusPill(e.status) + ' <span style="color:#99a8ba">play minimum · ' + e.events + " games</span><div style=\"font-size:11px\">" + line + '</div><div style="font-size:10px;color:#99a8ba">' + esc((e.reasons || []).join("; ")) + "</div></div>";
    }).join("") : '<div style="color:#99a8ba;font-size:11px;margin-top:4px">No scope has enough verified, settled games with captured inputs yet (' + esc(r.tiers && r.tiers.research) + " needed per league × market). Collecting.</div>") + "</details>";
  var cal = r.calibration || {};
  html += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">Probability & grades (Brier ' + esc(cal.brier) + " · ECE " + esc(cal.ece) + ")</summary>" +
    '<div style="font-size:11px;margin-top:4px">' + (cal.grades || []).map(function (g) { return esc(g.grade) + ": " + g.n + " picks · hit " + pct(g.hitRate) + " (95% " + pct(g.ci && g.ci[0]) + "–" + pct(g.ci[1]) + ")"; }).join("<br>") + "</div>" +
    '<div style="font-size:11px;margin-top:4px">' + (cal.bins || []).map(function (b) { return "predicted " + pct(b.predicted) + " → observed " + pct(b.observed) + " (n " + b.n + ")"; }).join("<br>") + "</div></details>";
  html += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">NO PLAY & shadow research</summary><div style="font-size:11px;margin-top:4px">' +
    (r.noPlay || []).map(function (n) { return esc(n.category) + (n.learnable ? "" : " (hard gate)") + ": " + n.blocked + " blocked · would-have hit " + pct(n.counterfactualHitRate) + " · " + esc(n.verdict); }).join("<br>") +
    (r.shadowVeto ? "<br><b>Brain veto (shadow):</b> " + r.shadowVeto.flagged + " picks flagged · vetoed picks hit " + pct(r.shadowVeto.hitRate) + " · " + esc(r.shadowVeto.verdict) : "") + "</div></details>";
  html += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">Teams the engine struggles with (shrunk)</summary><div style="font-size:11px;margin-top:4px">' +
    (r.teamMarketMemory || []).slice(0, 15).map(function (t) { return esc([t.league, t.team, t.market, t.side].filter(Boolean).join(" · ")) + ": " + t.wins + "/" + t.n + " (shrunk " + pct(t.shrunkRate) + " vs league " + pct(t.leagueRate) + ")"; }).join("<br>") + "</div></details>";
  html += '<details style="margin-top:6px"><summary style="cursor:pointer;font-weight:800">Hard safety gates (never learnable)</summary><div style="font-size:11px;margin-top:4px">' + (r.hardGates || []).map(function (g) { return "• " + esc(g.rule); }).join("<br>") + "</div></details>";
  return html + "</section>";
}
function render() {
  try {
    var panel = document.getElementById("trackerAnalyticsPanel");
    if (!panel) return;
    var host = panel.querySelector("#ihEvidenceHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "ihEvidenceHost";
      panel.insertBefore(host, panel.firstChild);
    }
    var openState = Array.prototype.map.call(host.querySelectorAll("details"), function (d) { return d.open; });
    try { host.innerHTML = cardHtml(); } catch (torn) {
      state.lastError = "the report is damaged: " + String(torn && torn.message || torn);
      host.innerHTML = '<section class="bbal-card"><b>🧪 Evidence Centre</b><p>' + esc(state.lastError) + '</p><button type="button" onclick="window.ihEvidence&&window.ihEvidence.run(true)">Run now</button></section>';
    }
    Array.prototype.forEach.call(host.querySelectorAll("details"), function (d, i) { if (openState[i] != null) d.open = openState[i]; });
  } catch (_e) {}
}
