/* PART of index.html. Inside , piece 3 of 4. */
  function ihLockOldChoose(g) {
    let best = -1, bs = -Infinity;
    g.forEach(function (r, i) { const sc = LockRankV1.gradeRank(r.grade) * 100 + (Number.isFinite(r.wp) ? r.wp : 0); if (sc > bs) { bs = sc; best = i; } });
    return best;
  }
  function ihLockRankChoose(elig, oldIdx, league) {
    if (!window.LockRankV1) return { idx: oldIdx, oldIdx: oldIdx, newIdx: oldIdx, rule: "current", why: "" };
    const hist = ihLockHistory();
    const cands = elig.map(function (p) { return { p: Number.isFinite(Number(p.qLo)) ? Number(p.qLo) : ihLockDecisive(p), grade: p.confidence, market: p.marketKey, league: league }; }); /* Batch 3: LOCK/rank on qLo */
    return window.LockRankV1.choose(cands, oldIdx, hist.rows, { sig: hist.sig, gradeFirst: true, oldChoose: ihLockOldChoose, gameMs: 3 * 3600e3 });
  }

  const esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function renderResults(picks, fixture, model) {
    const t = byId("results");
    if (!t) return;
    let html = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
    const GR = { A: 3, B: 2, C: 1 }; let lock = null;
    picks.forEach(function (p) {
      p.isLock = false;
      if (!p.confidence || p.trackable === false || p.marketKey === "winner_total") return;
      const wp = Number.isFinite(Number(p.qLo)) ? Number(p.qLo) : Number(p.winProbability), sc = (GR[String(p.confidence).toUpperCase()] || 0) * 100 + (Number.isFinite(wp) ? wp : 0); /* Batch 3: rank on low end */
      if (!lock || sc > lock.sc) lock = { p: p, sc: sc };
    });
    const elig = picks.filter(function (p) { return p.confidence && p.trackable !== false && p.marketKey !== "winner_total"; });
    const lgNow = String(byId("leagueSelect") && byId("leagueSelect").value || "");
    const lr = ihLockRankChoose(elig, lock ? elig.indexOf(lock.p) : -1, lgNow);
    elig.forEach(function (p, i) { p.lockOld = i === lr.oldIdx; p.lockNew = i === lr.newIdx; p.lockRule = lr.rule; p.lockWhy = ""; });
    if (lr.idx >= 0) { elig[lr.idx].isLock = true; elig[lr.idx].lockWhy = window.LockRankV1 ? window.LockRankV1.describe(lr) : ""; }
    picks.forEach(function (p) {
      const play = !!p.confidence;
      const mk = p.marketKey, sided = mk === "winner" || mk === "handicap", both = mk === "winner_total", A = fixture && fixture.home || "Team A", B = fixture && fixture.away || "Team B";
      const proj = Number(both ? p.projGoals : p.proj), edgeV = sided || both ? p.edgeGoals : p.edge, sideA = p.side === "TEAM_A" || /^home/i.test(String(p.side || ""));
      const projTxt = !Number.isFinite(proj) ? "NaN" : sided ? (play ? TableView.side(sideA) : Number(edgeV) ? TableView.side(Number(edgeV) > 0, true) : "NaN") : TableView.num(proj);
      const cls = !play ? "pred-noplay" : sided || both ? (sideA ? "pred-home" : "pred-away") : (p.side === "Over" ? "pred-over" : "pred-under");
      html += "<tr><td>" + esc(p.name) + "</td><td>" + projTxt + "</td><td>" + TableView.edge(edgeV) + "</td><td class=\"" + (play ? getConfidenceClass(p.confidence) : "conf-none") + "\">" + TableView.shown(p.confidence) + "</td>" +
        "<td class=\"" + cls + "\" style=\"white-space:nowrap;font-size:11px;" + (play ? "" : "opacity:0.85;") + "\" title=\"" + esc((p.isLock ? (p.lockWhy || "🔒 Lock pick: strongest qualifying pick of this match.") + " " : "") + (play ? p.whyPick : p.noPlayReason)) + "\"><div style=\"display:inline-block\"><span class=\"ih-why-toggle\">" + esc(play ? (mk === "handicap" ? TableView.hcpPick(sideA ? "home" : "away", A, B, p.line) : p.pick) + (Number.isFinite(Number(p.q)) ? " " + Math.round(100 * p.q) + "% (" + Math.round(100 * p.qLo) + "–" + Math.round(100 * p.qHi) + "%)" : "") : "NO PLAY ⓘ") + (p.isLock ? " <span class=\"lock\">🔒</span>" : "") + "</span>" +
        "<details class=\"why-pick-details\"><summary style=\"display:none\"></summary><div class=\"why-pick-body\"><ul class=\"why-pick-list\">" +
        shortWhy(p, play, fixture).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></div></details></div></td></tr>";
    });
    t.innerHTML = html;
    t.style.display = "table";
    t.querySelectorAll(".ih-why-toggle").forEach(function (sp) { TableView.toggle(sp, sp.parentNode.querySelector("details")); });
  }
  /* Design: "Why this pick" shows only the grade, the H2H check, projection vs edge, and Required. */
  function shortWhy(p, play, fixture) {
    const more = [], st = p.meetingsForm || p.lastFive, h = st && st.h2h, mk = String(p.marketKey || ""), sided = mk === "winner" || mk === "handicap", margin = sided || mk === "winner_total";
    const pr = mk === "winner_total" ? p.projGoals : p.proj, ln0 = p.line != null && p.line !== "" ? Number(p.line) : NaN, ed = margin ? p.edgeGoals : p.edge;
    const A = fixture && fixture.home || "Team A", B = fixture && fixture.away || "Team B", sideB = p.side === "TEAM_B" || !p.side && Number(ed) < 0;
    const need = Math.max(Number(p.effectiveThreshold) > 0 ? Number(p.effectiveThreshold) : (margin ? CFG.GRADE_WINNER : CFG.GRADE_TOTAL).C, Number(p.honestFrom) || 0) /* with the honest chance live, the higher of the two is what a pick needs */, wp = Number(p.winProbability), push = Number(p.pushProbability) || 0, chance = wp > 0 ? wp / Math.max(1e-9, 1 - push) : null;
    if (window.IH_SHADOW !== true) { const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {}, ids = [fm.eventId, byId("fixtureSelect") && byId("fixtureSelect").value].filter(Boolean); let ln = ""; try { ln = ids.length ? window.ihOnePick.boxLine(p, ids) : ""; } catch (_ln) {} if (ln) more.push(ln); }
    return TableView.why({ lockWhy: p.isLock ? p.lockWhy : "", grade: play ? String(p.confidence) : "", noPlay: p.noPlayReason || p.whyPick, chance: chance,
      h2h: h && Number(h.used) > 0 && h.requiredHits != null ? { hits: h.hits, used: h.used, need: h.requiredHits, result: h.status === "FAIL" ? "failed" : h.status === "PASS" ? "passed" : "too few, the form decides alone" } : "NONE", form: st && st.form,
      projection: sided ? TableView.margin(pr, A, B) : TableView.num(pr), line: !Number.isFinite(ln0) || mk === "winner" ? "" : mk === "handicap" ? TableView.hcpPick(sideB ? "away" : "home", A, B, ln0) : String(ln0),
      edge: TableView.edge(ed), unit: " goals", required: "win chance " + pct(need) + (chance ? " (this pick " + pct(chance) + ")" : ""), more: (p.intervalWhy ? [p.intervalWhy].concat(more) : more) });
  }

