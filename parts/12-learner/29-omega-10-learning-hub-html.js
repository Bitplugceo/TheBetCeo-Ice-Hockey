/* PART of index.html. Inside installIHOmega, piece 10 of 12. */
  function rejectedLab() {
    const all = allRowsRaw();
const sig = all.length + "|" + (S.lab.lastRunAt || 0) + "|" + all.filter(r => r && r.m && r.m.result).length + "|" + all.reduce((t, r) => Math.max(t, Date.parse(r && r.m && r.m.settledAt || "") || 0), 0) + "|" + cyrb53(JSON.stringify(all.map(({b, m}) => [ b.eventKey, b.eventDateMs, b.capturedAtMs, b.eventDateVerified, b.eventIdVerified, b.eventIdentityVerified, b.homeAwayReversedWarning, histCompetition(b).id, b.league, m.marketKey, m.gateClass, m.side, m.line, m.actualValue, m.result, m.settledAt ])));
    if (_rejCache.sig === sig && _rejCache.out) return _rejCache.out;
    const CLS = ["THRESHOLD_BLOCK", "AUTO_PAUSE", "MARGIN_BLOCK", "FORM_H2H_BLOCK", "GRADE_BLOCK", "OTHER_NO_PLAY", "SAFETY_OR_DATA_BLOCK"];
    const MIN = 120, seen = {};
    all.forEach(({ m }) => { const k = String(m && m.gateClass || "UNCLASSIFIED"); seen[k] = (seen[k] || 0) + 1; });
    const valid = all.filter(({ b, m }) =>
      CLS.includes(String(m.gateClass)) && (m.side === "OVER" || m.side === "UNDER") &&
      fin(m.line) && Number(m.line) > 0 && fin(m.actualValue) &&
      fin(b.eventDateMs) && fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs &&
      b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified !== false &&
      !b.homeAwayReversedWarning && !!histCompetition(b).id &&
      m.settledAt && Number.isFinite(Date.parse(m.settledAt)) &&
      /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")));
    const latest = latestPerEventMarket(valid);
    const graded = latest.map(({ b, m }) => ({
      t: b.eventDateMs, cls: String(m.gateClass), mk: String(m.marketKey || "").toLowerCase(),
      side: String(m.side).toUpperCase(), competitionId: String(histCompetition(b).id),
      league: factLeague(b.league),
      res: gradeSide(m.side, m.line, m.actualValue), eventKey: b.eventKey
    })).filter(x => ["WIN", "LOSS", "PUSH"].includes(x.res)).sort((a,b)=>a.t-b.t);
    const stat = (list) => {
      let w=0,l=0,p=0;
      list.forEach(x=>{if(x.res==="WIN")w++;else if(x.res==="LOSS")l++;else p++;});
      const n=w+l, wl=wilson(w,n,1.96);
      return {n,w,l,p,hit:n?w/n:null,low:n?wl[0]:null};
    };
    const pocketsByKey = new Map();
    graded.forEach(x=>{
      const key=[x.league,x.competitionId,x.mk,x.cls].join("|");
      if(!pocketsByKey.has(key))pocketsByKey.set(key,[]);
      pocketsByKey.get(key).push(x);
    });
    const pockets = Array.from(pocketsByKey.entries()).map(([key,list])=>({key,s:stat(list)}))
      .filter(x=>x.s.n>=30 && x.s.low!=null).sort((a,b)=>b.s.low-a.s.low).slice(0,12);
    const rows = CLS.map(c=>{
      const list=graded.filter(x=>x.cls===c), all_=stat(list);
      return {cls:c,total:seen[c]||0,all:all_,status:all_.n>=MIN?"REVIEW ONLY":"GATHERING",
        note:all_.n>=MIN
          ? "Descriptive only. Outcomes are separated by market and exact competition; rejected outcomes cannot by themselves promote a blocked prediction. Automatic promotion requires a verified pregame replay and independent chronological holdout."
          : all_.n+" of "+MIN+" graded, verified rejected events needed for descriptive review."};
    });
    const unverified = all.filter(({b,m})=>CLS.includes(String(m.gateClass)) &&
      (!fin(b.eventDateMs)||!fin(b.capturedAtMs)||!(b.capturedAtMs<b.eventDateMs)||
       !b.eventDateVerified||!b.eventIdVerified||b.eventIdentityVerified===false||
       b.homeAwayReversedWarning||!histCompetition(b).id||
       !m.settledAt||!Number.isFinite(Date.parse(m.settledAt))||
       !/^(WIN|LOSS|PUSH)$/i.test(String(m.result||"")))).length;
    const out={at:nowMs(),gradedRows:graded.length,unverifiedRows:unverified,rows,pockets,min:MIN,
      note:"Graded from the line and the final score only."};
    _rejCache={sig,out}; return out;
  }
  function learningHubHtml(row, sec, esc, pc) {
    const g = (window.ihALGetState && window.ihALGetState()) || {}, j = S.job || {}, rec = window.__ihOmegaHistoricalRecoveryState || {};
    const when = (t) => { try { return t ? new Date(t).toLocaleString() : "never"; } catch (_e) { return "NaN"; } };
    const bar = (frac, label) => '<div style="margin:2px 0 8px"><div style="height:8px;background:#1b2636;border-radius:4px;overflow:hidden"><div style="height:8px;width:' + Math.max(0, Math.min(100, Math.round(frac * 100) || 0)) + '%;background:#28758a"></div></div><div class="muted" style="margin-top:2px">' + label + '</div></div>';
    const chip = (t, ok) => '<span class="tag ' + (ok ? "PROVEN" : "KEEP") + '">' + esc(t) + '</span>';
    let body = "";
     
    const bpct = j.running ? (j.total ? Math.min(99, Math.round(100 * (j.i || 0) / j.total)) : 0) : (j.error ? 0 : j.completedAt || S.lab.lastRunAt ? 100 : 0);
    const rpct = String(rec.status || "").toUpperCase() === "COMPLETE" ? 100 : rec.sourceRecords ? Math.min(99, Math.floor(100 * (Number(rec.processed) || 0) / rec.sourceRecords)) : 0;
    let brain = {}; try { brain = (window.ihBrain && window.ihBrain.state && window.ihBrain.state.run) || {}; } catch (_e) {}
    body += '<div class="muted" style="margin:0 0 4px"><b>1 · Live progress</b></div>';
    body += bar(bpct / 100, "OMEGA walk-forward backtest · " + (j.running ? "RUNNING, phase " + esc(j.phase || "starting") : j.error ? "ERROR: " + esc(j.error) : "idle") + " · last finished " + esc(when(j.completedAt || S.lab.lastRunAt)));
    body += bar(rpct / 100, "Historical recovery · " + esc(rec.status || "NOT STARTED") + " · " + Number(rec.processed || 0) + " / " + Number(rec.sourceRecords || 0) + " ledger runs");
    body += bar(brain && brain.running ? 0.5 : (brain && brain.completedAt ? 1 : 0), "Self-driving trap/pocket backtest · " + (brain && brain.running ? "RUNNING" : "idle") + " · last full run " + esc(when(brain && brain.completedAt)));
    body += row("Settled rows in the lab", Number(S.lab.last ? S.lab.last.rows : 0)) + row("Learning-suite state", esc((S.log[0] || "NaN").replace(/^.*? · /, "").slice(0, 120)));
     
    let gs = null; try { gs = typeof window.ihGodScopeSummary === "function" ? window.ihGodScopeSummary() : null; } catch (_g) { gs = null; }
    body += '<div class="muted" style="margin:10px 0 4px"><b>2 · 120-game rule (each league + market on its own; nothing changes in it before this)</b></div>';
    const gsc = gs && gs.scopes ? gs.scopes.slice().sort((a, b) => b.n - a.n) : [];
    if (gsc.length) gsc.slice(0, 24).forEach((t) => { const sc = String(t.scope).split("|"); body += bar(Math.min(1, t.n / gs.required), esc(sc[0] + " · " + (sc[2] || "")) + " · " + t.n + " / " + gs.required + " games · " + esc(t.status || "") + (t.candidate != null && t.status !== "KEEP" && t.status !== "GATHERING" ? " · best of " + (t.tried || gs.gridSize) + " settings ×" + Number(t.candidate).toFixed(2) : "")); });
    else body += row("League + market progress", "no settled league + market games yet");
    pastRows().forEach((x) => { body += row(esc(x[0]), esc(x[1])); });
     
    body += '<div class="muted" style="margin:10px 0 4px"><b>3 · What it has learned (research, not used by live picks)</b></div>';
    const models = Object.keys(g.models || {}).map((k) => g.models[k]).filter((x) => x && x.enabled);
    body += row("Projection corrections live", models.length ? models.map((x) => esc(x.marketKey) + " " + (ihStrictFinite(x.globalBias) ? (x.globalBias >= 0 ? "+" : "") + Number(x.globalBias).toFixed(2) : "NaN") + " goals (n " + (Number(x.n) || 0) + ", gain " + (x.validation && ihStrictFinite(x.validation.meanMaeImprovement) ? Number(x.validation.meanMaeImprovement).toFixed(2) : "NaN") + " MAE)").join("<br>") : "none");
    const tm = gs && gs.live ? gs.live : [];
    body += row("Play-minimum changes live (per league + market)", tm.length ? tm.map((x) => { const sc = String(x.scope).split("|"); return esc(sc[0] + " " + (sc[2] || "")) + " ×" + x.value.toFixed(2); }).join(", ") : "none · all 1.00 (no league + market has passed its holdout yet)");
    body += row("Policy (memory + traps)", chip(S.cfg.status || "OFF", S.cfg.status === "ARMED")); body += row("Probability calibration", S.calibFit && S.calibFit.active && S.calibFit.formula === IHFormula.ID ? chip("ACTIVE", true) : chip("OFF", false));
     
    const R = rejectedLab();
    body += '<div class="muted" style="margin:10px 0 4px"><b>4 · Learning from NO PLAY and rejected games</b> (each blocked pick graded against the real result · ' + R.gradedRows + ' graded so far · ' + (Number(R.unverifiedRows) || 0) + ' blocked rows still lack a verified date, identity, competition or result and wait)</div>';
    R.rows.forEach((r) => { body += row(esc(r.cls.replace(/_/g, " ")) + ' <span class="tag ' + (r.status === "REVIEW ONLY" ? "PROVEN" : "KEEP") + '">' + r.status + "</span>", r.all.n + " graded · blocked side hit " + pc(r.all.hit) + "<br><span class='muted'>later 40%: " + ((r.hold && r.hold.n) || 0) + " games, " + pc(r.hold && r.hold.hit) + " (95% low " + pc(r.hold && r.hold.low) + ") · " + esc(r.note) + "</span>"); });
    if (R.pockets.length) body += row("Strongest blocked pockets (n≥30, observation only)", R.pockets.map((p) => esc(p.key) + " " + p.s.w + "/" + p.s.n + " · low " + pc(p.s.low)).join("<br>"));
    body += '<div class="muted">Safety/data blocks are shown for evidence but are never auto-loosened. Threshold blocks have their own holdout lab.</div>';
     
    body += '<div class="muted" style="margin:10px 0 4px"><b>5 · What changed and when</b></div>';
    const ch = [].concat((g.changes || []).slice(-6).reverse().map((c) => ({ at: Date.parse(c.at) || 0, txt: String(c.type || "").replace(/_/g, " ").toLowerCase() + " · " + String(c.scope || "") + (c.reason ? " · " + String(c.reason).slice(0, 90) : "") }))).sort((a, b) => b.at - a.at).slice(0, 8);
    body += ch.length ? ch.map((c) => row('<span class="muted">' + esc(when(c.at)) + "</span>", esc(c.txt))).join("") : row("No automatic changes yet", "NaN");
    body += '<div class="muted" style="margin-top:6px">Rejected by the learner so far: ' + (((g.lastTrainingSummary && g.lastTrainingSummary.thresholdAnalyses) || []).filter((t) => t.status === "HOLDOUT_FAILED").map((t) => esc(t.bucket)).join(", ") || "none") + " (threshold)</div>";
    return '<details class="sec" data-section="learningHub"' + (sectionOpen.learningHub === true ? " open" : "") + ' ontoggle="window.ihOmega&&window.ihOmega.rememberSection(\'learningHub\',this.open)"><summary class="sec-summary"><span class="sec-title">Learning Hub · progress &amp; everything it has learned</span><span class="sec-chevron" aria-hidden="true">▾</span></summary><div class="sec-body">' + body + '</div></details>';
  }
