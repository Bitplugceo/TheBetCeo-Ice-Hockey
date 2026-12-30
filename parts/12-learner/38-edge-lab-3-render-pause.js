/* PART of index.html. Inside ihEdgeLabModule, piece 3 of 3. */
  function renderClv() {
    var d = clvData(), a = d.all, h = "";
    h += '<div class="el-card"><div class="el-k">Closing line value</div>';
    h += '<p class="el-p">Closing line = the last line the market showed before face-off. If you took Over 72.5 and it closed at 74.5, you beat the close by +2.0 even if the game lost. Consistently beating it is the most reliable sign of real edge.</p>';
    h += '<p class="el-p"><b>Auto-capture is on.</b> While the app is open in the 90 minutes before a game starts, it re-reads the bookmaker line every few minutes and keeps the last one. ' + d.awaiting + ' pending pick' + (d.awaiting === 1 ? "" : "s") + ' waiting. Last run: ' + (capLast.at ? new Date(capLast.at).toLocaleTimeString() + ' (' + capLast.captured + ' captured)' : "not yet") + '.</p>';
    h += '<button type="button" class="el-btn" id="elCapNow">Capture now</button></div>';
    if (!a.n) { h += '<div class="el-card"><p class="el-p">No line-based closing records captured yet.</p></div>'; return h; }
    h += '<div class="el-card"><div class="el-grid">' +
      '<div><span>Average CLV</span><b class="' + cls(a.avg).trim() + '">' + sgn(a.avg) + ' pts</b></div>' +
      '<div><span>Beat the close</span><b>' + pct(a.beat, 0) + '</b></div>' +
      '<div><span>Captured (≤45 min)</span><b>' + d.fresh + '</b></div>' +
      '<div><span>Positive / flat / negative</span><b>' + a.pos + ' / ' + a.zero + ' / ' + a.neg + '</b></div></div>';
    h += '<p class="el-p">Win rate when you beat the close: <b>' + pct(a.posRec.wr) + '</b> (' + a.posRec.w + '/' + a.posRec.n + '). When the line moved against you: <b>' + pct(a.negRec.wr) + '</b> (' + a.negRec.w + '/' + a.negRec.n + ').</p></div>';
    h += '<div class="el-card"><div class="el-k">By market</div>' + table(["Market", "N", "Avg CLV", "Beat close"], d.markets.map(function (m) {
      return "<tr><td>" + esc(label(m.market)) + "</td><td>" + m.n + '</td><td class="' + cls(m.avg).trim() + '">' + sgn(m.avg) + "</td><td>" + pct(m.beat, 0) + "</td></tr>";
    })) + "</div>";
    return h;
  }
  function recRow(name, t) {
    return "<tr><td>" + esc(name) + "</td><td>" + t.n + "</td><td>" + t.w + "-" + t.l + "-" + t.p + "</td><td>" + pct(t.wr) + "</td></tr>";
  }
  /* the biggest groups; what does not fit stands together in the last row */
  function topGroups(rows, keyFn, sortFn, n, draw) { var all = groupBy(rows, keyFn, sortFn), rest = all.slice(n), own = Object.create(null); rest.forEach(function (g) { own[g.k] = 1; }); return all.slice(0, n).map(draw).concat(rest.length ? [recRow("and " + rest.length + " more", tally(rows.filter(function (r) { return own[keyFn(r)] === 1; })))] : []); }
  function groupBy(rows, keyFn, sortFn) {
    var m = Object.create(null); rows.forEach(function (r) { var k = keyFn(r); (m[k] = m[k] || []).push(r); });
    return Object.keys(m).map(function (k) { return { k: k, t: tally(m[k]) }; }).sort(sortFn || function (a, b) { return b.t.n - a.t.n; });
  }
  function renderRecords() {
    var rows = ledgerRows(alState()).filter(function (r) { return r.play; }), all = tally(rows), h = "", head = ["Group", "N", "W-L-P", "Win%"];
    h += '<div class="el-card"><div class="el-k">Records</div><div class="el-grid"><div><span>Settled picks</span><b>' + all.n + '</b></div><div><span>W-L-P</span><b>' + all.w + "-" + all.l + "-" + all.p + '</b></div><div><span>Win rate</span><b>' + pct(all.wr) + '</b></div></div></div>';
    if (!rows.length) return h + '<div class="el-card"><p class="el-p">No settled picks in the ledger yet.</p></div>';
    h += '<div class="el-card"><div class="el-k">By market</div>' + table(head, groupBy(rows, function (r) { return r.market; }, function (a, b) { return b.t.n - a.t.n; }).map(function (g) { return recRow(label(g.k), g.t); })) + "</div>";
    h += '<div class="el-card"><div class="el-k">By league</div>' + table(head, topGroups(rows, function (r) { return r.league; }, function (a, b) { return b.t.n - a.t.n; }, 18, function (g) { return recRow(g.k.toUpperCase().replace(/_/g, " "), g.t); })) + "</div>";
    h += '<div class="el-card"><div class="el-k">By grade</div>' + table(head, groupBy(rows, function (r) { return r.grade; }, function (a, b) { return a.k < b.k ? -1 : 1; }).map(function (g) { return recRow("Grade " + g.k, g.t); })) + "</div>";
    return h;
  }
  function renderCal() {
    var c = calibration(ownRows(alState())), h = "";
    h += '<div class="el-card"><div class="el-k">Do the numbers mean what they say?</div>';
    h += '<p class="el-p">Predicted win chance vs what actually happened. If the engine says 60%, about 60 of 100 such picks should win. Only picks of the formula that plays now are counted (' + esc(IHFormula.ID) + ').</p>';
    c.notes.forEach(function (n) { h += '<p class="el-p"><b>' + esc(n) + "</b></p>"; });
    h += "</div>";
    [ [ "last 1,000 picks", c.recentBuckets ] ].concat(c.all.dec > c.recent.dec ? [ [ "all picks", c.buckets ] ] : []).forEach(function(w) {
h += '<div class="el-card"><div class="el-k">By predicted probability \u00b7 ' + w[0] + '</div>';
w[1].forEach(function(b) {
      if (!b.n) return;
      h += '<div class="el-bar"><div class="el-bl">' + Math.round(b.lo * 100) + "–" + Math.round(b.hi * 100) + "% · n=" + b.n + "</div>" +
        '<div class="el-track"><div class="el-fill el-pred" style="width:' + Math.min(100, (b.avgP || 0) * 100) + '%"></div></div><div class="el-bv">predicted ' + pct(b.avgP) + "</div>" +
        '<div class="el-track"><div class="el-fill el-act" style="width:' + Math.min(100, (b.wr || 0) * 100) + '%"></div></div><div class="el-bv">actual ' + pct(b.wr) + "</div></div>";
    });
h += "</div>";
});
h += '<div class="el-card"><div class="el-k">By grade</div>' + table(["Grade", "N", "Predicted", "Actual"], ["A", "B", "C"].map(function (g) { var t = c.grades[g]; return "<tr><td>" + g + "</td><td>" + t.dec + "</td><td>" + pct(t.avgP) + "</td><td>" + pct(t.wr) + "</td></tr>"; })) + "</div>";
    return h;
  }
  function renderPause() {
    var map = scopes(true), list = Array.from(map.values()), h = "", trial = trials(map).filter(function (x) { return !x.open; });
    var paused = trial.map(function (x) { return { key: "lg|" + x.league + "|", label: x.name + " (whole league)", reason: x.reason, pausedAt: x.from, trial: x, shadowStats: { dec: x.n, wr: x.share } }; }).concat(list.filter(function (s) { return s.status === "PAUSED" && !trial.some(function (x) { return s.league === x.league; }); })).sort(function (a, b) { return b.pausedAt - a.pausedAt; });
    var watch = list.filter(function (s) { return s.status === "ACTIVE" && s.stats.dec >= 10 && s.stats.wr != null && s.stats.wr < 0.47; }).sort(function (a, b) { return a.stats.wr - b.stats.wr; }).slice(0, 12);
    h += '<div class="el-card"><div class="el-k">Automatic pause</div>';
    h += '<p class="el-p">No buttons. When a league and market (or a market across all leagues) is clearly losing, the engine turns its picks into NO PLAY by itself and keeps scoring what they would have done. When that hidden record recovers, it reopens by itself. After ' + CFG.cooldownDays + ' days it gets a fresh trial regardless.</p>';
    h += '<p class="el-p">Pause rules: league + market needs ' + CFG.lm.min + '+ settled picks, market-wide needs ' + CFG.gm.min + '+. It pauses if the win rate is statistically below the minimum win rate (' + pct(CFG.minWin, 0) + '), or if only ' + Math.round(CFG.lm.recentMax * 100) + '% of the last ' + CFG.lm.recent + ' won.</p>';
    h += '<div class="el-grid"><div><span>Paused now</span><b class="' + (paused.length ? "el-neg" : "") + '">' + paused.length + '</b></div><div><span>Tracked scopes</span><b>' + list.length + '</b></div></div>';
    h += '<div style="margin-top:10px"><button type="button" data-ihRelOpen="1" style="padding:8px 12px;border:1px solid #34513f;border-radius:8px;background:#14281d;color:#d8efe0;font-size:12px;font-weight:800;cursor:pointer">Release a locked market\u2026</button></div>';
    if (relMsg) h += '<p class="el-p" style="color:#9fe3b9">' + esc(relMsg) + "</p>";
    h += "</div>";
    if (relChooserOpen) {
      if (paused.length) {
        h += '<div class="el-card"><div class="el-k">Choose what to release</div><p class="el-p">Releasing puts the market straight back into play and restarts its pause counter from zero \u2014 everything settled before the release moment is ignored.</p>' + table(["Scope", "Why", "Release"], paused.map(function (s) {
          return "<tr><td>" + esc(s.label) + "</td><td>" + esc(s.reason) + '</td><td><button type="button" data-ihRelScope="' + esc(s.key) + '" style="padding:6px 10px;border:1px solid #34513f;border-radius:8px;background:#14281d;color:#d8efe0;font-size:11px;font-weight:800;cursor:pointer">Release</button></td></tr>';
        })) + '<div style="margin-top:10px"><button type="button" data-ihRelAll="1" style="padding:8px 12px;border:1px solid #513f34;border-radius:8px;background:#2b1d14;color:#f2e2d0;font-size:12px;font-weight:800;cursor:pointer">Release all paused markets</button> <button type="button" data-ihRelClose="1" style="padding:8px 12px;border:1px solid #34513f;border-radius:8px;background:#14281d;color:#d8efe0;font-size:12px;font-weight:800;cursor:pointer">Close</button></div></div>';
      } else h += '<div class="el-card"><p class="el-p">Nothing is locked right now \u2014 there is nothing to release.</p></div>';
    }
    if (paused.length) {
      h += '<div class="el-card"><div class="el-k">On hold</div>' + table(["Scope", "Why", "Since", "Recovery"], paused.map(function (s) {
        var sh = s.shadowStats, need = Math.max(0, CFG.resumeMin - sh.dec);
        return "<tr><td>" + esc(s.label) + "</td><td>" + esc(s.reason) + "</td><td>" + new Date(s.pausedAt).toLocaleDateString() + "</td><td>" + (s.trial ? s.trial.games + "/" + s.trial.need + " games" : sh.dec + "/" + CFG.resumeMin + " tracked") + (sh.dec ? ", " + pct(sh.wr, 0) + " won" : "") + (need ? "" : "") + "</td></tr>";
      })) + "</div>";
    } else h += '<div class="el-card"><p class="el-p">Nothing is paused right now.</p></div>';
    try {
      var lgRows = list.filter(function (s) { return s.type === "lg"; }).map(function (s) {
        var rows = ownRows(alState()).filter(function (r) { return r.play && r.league === s.league && r.result !== "PUSH"; }).sort(function (a, b) { return a.settled - b.settled; });
        var be = CFG.minWin, blocks = [], i;
        for (i = 0; i + 10 <= rows.length; i += 10) { var b = rows.slice(i, i + 10); blocks.push(b.filter(function (r) { return r.result === "WIN"; }).length / 10); }
        var good = blocks.filter(function (x) { return x >= be; }).length, share = blocks.length ? good / blocks.length : null;
        var mean = blocks.length ? blocks.reduce(function (a, x) { return a + x; }, 0) / blocks.length : 0, swing = blocks.length > 1 ? Math.sqrt(blocks.reduce(function (a, x) { return a + (x - mean) * (x - mean); }, 0) / blocks.length) : 0;
        var cons = blocks.length < 2 ? "too early" : share >= 0.6 && swing <= 0.2 ? "consistent" : share < 0.4 || swing > 0.2 ? "inconsistent" : "mixed";
        var t = tally(rows), state = trial.some(function (x) { return x.league === s.league; }) ? "⛔ ON TRIAL" : s.status === "PAUSED" ? "⛔ PAUSED" : cons === "consistent" && t.dec >= CFG.lg.min && t.wr != null && t.wr >= be ? "🟢 TRUSTED" : t.dec < CFG.lg.min ? "NEW (learning)" : "OK";
        return { s: s, t: t, be: be, cons: cons, share: share, blocks: blocks.length, state: state };
      }).sort(function (a, b) { return (a.s.status === "PAUSED" ? 0 : 1) - (b.s.status === "PAUSED" ? 0 : 1) || b.t.dec - a.t.dec; });
      h += '<div class="el-card"><div class="el-k">League trust</div><p class="el-p">Every league is also judged as a whole, all its markets together. With ' + CFG.lg.min + '+ settled picks it pauses when it wins statistically below the minimum win rate or only ' + Math.round(CFG.lg.recentMax * 100) + '% of its last ' + CFG.lg.recent + '. While paused it keeps being predicted in the background and comes back by itself once ' + CFG.resumeMin + ' background picks recover. Consistent = 60%+ of its 10-pick blocks at or above the minimum win rate.</p>' +
        (lgRows.length ? table(["League", "State", "Record", "Win% vs needs", "Consistency"], lgRows.map(function (x) { return "<tr><td>" + esc((typeof ihLeagueNameFallback === "function" && ihLeagueNameFallback(x.s.league)) || x.s.label.replace(" (whole league)", "")) + "</td><td>" + x.state + "</td><td>" + x.t.w + "-" + x.t.l + "</td><td>" + pct(x.t.wr, 0) + " vs " + pct(x.be, 0) + "</td><td>" + esc(x.cons) + (x.blocks ? " (" + Math.round((x.share || 0) * 100) + "% of " + x.blocks + " blocks)" : "") + "</td></tr>"; })) : '<p class="el-p">No settled picks yet.</p>') + "</div>";
    } catch (_lgE) {}
    if (watch.length) {
      h += '<div class="el-card"><div class="el-k">Watching</div><p class="el-p">Weak so far but not enough evidence to pause.</p>' + table(["Scope", "Record", "Win%"], watch.map(function (s) { return "<tr><td>" + esc(s.label) + "</td><td>" + s.stats.w + "-" + s.stats.l + "</td><td>" + pct(s.stats.wr, 0) + "</td></tr>"; })) + "</div>";
    }
    return h;
  }
  function render() {
    var body = $("elBody"); if (!body) return;
    var tabs = $("elTabs"); if (tabs) Array.prototype.forEach.call(tabs.children, function (b) { b.classList.toggle("on", b.getAttribute("data-t") === tab); });
    var html = "";
    try {
      var ext = extraTabs.filter(function (t) { return t.id === tab; })[0];
      html = ext ? ext.fn() : tab === "clv" ? renderClv() : tab === "rec" ? renderRecords() : tab === "cal" ? renderCal() : renderPause();
    }
    catch (e) { html = '<div class="el-card"><p class="el-p">Could not build this view: ' + esc(e && e.message || e) + "</p></div>"; }
    body.innerHTML = html;
    try { var ext2 = extraTabs.filter(function (t) { return t.id === tab; })[0]; if (ext2 && ext2.after) ext2.after(body); } catch (_ea) {}
    var cn = $("elCapNow"); if (cn) cn.onclick = async function () { cn.disabled = true; cn.textContent = "Capturing…"; try { await captureClosing(); } catch (e) {} render(); };
  }
  function ensureOverlay() {
    var el = $("ihEdgeLab"); if (el) return el;
    el = document.createElement("div"); el.id = "ihEdgeLab"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<div class="el-head"><span class="el-title">📈 Edge Lab</span><button type="button" class="el-x" id="elClose">✕</button></div>' +
      '<div class="el-tabs" id="elTabs"></div>' +
      '<div class="el-body" id="elBody"></div>';
    document.body.appendChild(el);
    buildTabs();
    $("elClose").addEventListener("click", close);
    $("elTabs").addEventListener("click", function (e) { var t = e.target && e.target.getAttribute && e.target.getAttribute("data-t"); if (t) { tab = t; render(); var b = $("elBody"); if (b) b.scrollTop = 0; } });
    return el;
  }
  function open(which) {
if (which) tab = [ "clv", "rec", "cal", "pause" ].includes(which) || extraTabs.some(function(t) { return t.id === which; }) ? which : "clv";
    var el = ensureOverlay(); el.classList.add("open"); el.setAttribute("aria-hidden", "false");
    var b = $("elBody"); if (b) b.innerHTML = '<div class="el-card"><p class="el-p">Loading…</p></div>';
    setTimeout(render, 30);
  }
  function close() { var el = $("ihEdgeLab"); if (el) { el.classList.remove("open"); el.setAttribute("aria-hidden", "true"); } }
  window.ihEdgeLab = {
    open: open, close: close, refresh: render, pauseFor: pauseFor, scopes: scopes, captureNow: captureClosing, config: CFG,
    releaseAll: releaseAll, releaseEpoch: releaseEpoch,
    registerTab: registerTab,
    setAsyncRefresher: function (fn) { asyncRefresher = fn; },
    scopeSig: scopeSig, setScopeCache: function (map, sig) { scopeCache = { sig: sig || scopeSig(), at: Date.now(), map: map, good: true }; },
    helpers: { num: num, lc: lc, esc: esc, pct: pct, fx: fx, sgn: sgn, cls: cls, table: table, label: label, tally: tally, ledgerRows: ledgerRows, alState: alState, calibration: calibration, clvData: clvData, clvField: CLV_FIELD, clvSwap: CLV_SWAP, pickSide: pickSide, sideDir: sideDir, parseLines: parseLines, loadEvent: loadEvent, wilson: wilson, groupBy: groupBy },
    _pure: { trialOf: trialOf, trials: trials, TRIAL: TRIAL, ledgerRows: ledgerRows, ownRows: ownRows, tally: tally, wilson: wilson, replayScope: replayScope, computeScopes: computeScopes, calibration: calibration, triggerCheck: triggerCheck, recoverCheck: recoverCheck, pct: pct, label: label, winReset: winReset, winPush: winPush, triggerFromState: triggerFromState, DAY: DAY }
  };
  window.ihApplyAutoPauseGate = applyGate;
  window.ihEdgeLabReleaseAll = function () { return window.ihEdgeLab.releaseAll(); };
  if (typeof document !== "undefined") {
    var wire = function () {
      var btn = $("trackerEdgeLabBtn"); if (btn) btn.addEventListener("click", function () { open(); });
      document.addEventListener("click", function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest("[data-ihRelOpen]")) { relChooserOpen = true; relMsg = ""; render(); return; }
        if (t.closest("[data-ihRelClose]")) { relChooserOpen = false; relMsg = ""; render(); return; }
        if (t.closest("[data-ihRelAll]")) { releaseAll(); relChooserOpen = false; relMsg = "Released every paused market. All pause counters restarted from zero."; render(); return; }
        var rb = t.closest("[data-ihRelScope]");
        if (rb) {
          var key = rb.getAttribute("data-ihRelScope") || "";
          releaseScope(key);
          var tr = rb.closest ? rb.closest("tr") : null;
          var lbl = tr && tr.cells && tr.cells[0] ? tr.cells[0].textContent : key;
          relMsg = "Released " + lbl + ". It is back in play and its pause counter restarted from zero.";
          render();
        }
      });
      setTimeout(function () { try { if (typeof window.ihIdle === "function") window.ihIdle(function () { scopes(false); }, 0); } catch (e) {} }, 20000);
      setTimeout(function () { if (!window.ihBgOk || window.ihBgOk()) captureClosing(); }, 30000);
      setInterval(function () { if (!window.ihBgOk || window.ihBgOk()) captureClosing(); }, 90000);
      document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(function () { if (!window.ihBgOk || window.ihBgOk()) captureClosing(); }, 12000); });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire); else wire();
  }
})();
