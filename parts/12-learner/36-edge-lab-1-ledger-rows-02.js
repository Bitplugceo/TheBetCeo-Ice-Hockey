/* PART of index.html. Inside ihEdgeLabModule, piece 1 of 3. */
var res = judged(m, mk);
if (!res) continue;
map.set(key, { game: String(b.eventKey || b.eventId), own: window.ihOwnFormula(m), league: lc(b.league) || "unknown", market: mk, grade: normGrade(m.confidence), result: res,
p: num(m.winProbability), pushProbability: num(m.pushProbability), edge: num(m.edge), t: num(b.eventDateMs) || 0, settled: Date.parse(m.settledAt), cap: cap, play: play, shadow: shadow });
      }
    }
    var outRows = Array.from(map.values()), rel = releaseEpoch();
    if (rel > 0) outRows = outRows.filter(function (r) { return (r.settled || 0) >= rel; });
    var relScopes = relStore().scopes, relKeys = Object.keys(relScopes);
    if (relKeys.length) outRows = outRows.filter(function (r) {
      var lg = lc(r.league) || "unknown", mk = String(r.market || "");
      var eLm = Number(relScopes["lm|" + lg + "|" + mk]); if (eLm > 0 && (r.settled || 0) < eLm) return false;
      var eGm = Number(relScopes["gm||" + mk]); if (eGm > 0 && (r.settled || 0) < eGm) return false;
      var eLg = Number(relScopes["lg|" + lg + "|"]); if (eLg > 0 && (r.settled || 0) < eLg) return false;
      return true;
    });
    return outRows;
  }
  /* Design: A market is judged by the picks of the formula that plays now. The record keeps every pick. */
  function ownRows(state) { return ledgerRows(state).filter(function (r) { return r.own; }); }
  function winReset(st) { st.win = []; st.wDec = []; st.wW = 0; }
  function winPush(st, r) {
    st.win.push(r);
    if (r.result !== "PUSH") {
      st.wDec.push(r);
      if (r.result === "WIN") st.wW++;
    }
  }
  function triggerFromState(st, cfg, repeat) {
    var n = st.wDec.length; if (n < cfg.min) return "";
    /* hysteresis: after a recovery the bar to pause again is lower by repeatMargin, so borderline play cannot flap the scope on and off */
    var margin = repeat ? ((CFG.hyst && CFG.hyst.repeatMargin) || 0) : 0;
    var w = st.wW, ci = wilson(w, n, CFG.z);
    if (ci.hi < CFG.minWin - margin) return "won " + w + " of " + n + " (" + pct(w / n, 0) + "), statistically below the minimum win rate (" + pct(CFG.minWin, 0) + ")";
    if (n >= cfg.recent) {
      var last = st.wDec.slice(-cfg.recent), lw = 0;
      for (var i = 0; i < last.length; i++) if (last[i].result === "WIN") lw++;
      if (lw / cfg.recent <= cfg.recentMax - margin) return "only " + lw + " of the last " + cfg.recent + " won";
    }
    return "";
  }
  function triggerCheck(win, cfg, repeat) {
    var st = { win: [], wDec: [], wW: 0 };
    win.forEach(function (r) { winPush(st, r); });
    return triggerFromState(st, cfg, repeat);
  }
  function recoverCheck(sh) {
    var dec = sh.filter(function (r) { return r.result !== "PUSH"; });
    if (dec.length < CFG.resumeMin) return false;
    var last = dec.slice(-CFG.resumeMin), w = last.filter(function (r) { return r.result === "WIN"; }).length;
    var need = Math.max(CFG.resumeFloor, CFG.minWin + CFG.resumeMargin);
    if (w / last.length < need) return false;
    /* sustained, not one lucky block: the whole shadow record since the pause must hold up too */
    var overall = (CFG.hyst && CFG.hyst.resumeOverall) || 0, won = dec.filter(function (r) { return r.result === "WIN"; }).length;
    return !overall || won / dec.length >= overall;
  }
  function replayScope(rows, cfg, nowMs) {
    var st = { status: "ACTIVE", pausedAt: null, reason: "", pauses: 0, sh: [], decidedTotal: 0, note: "" };
    winReset(st);
    var coolMs = CFG.cooldownDays * DAY;
    rows.forEach(function (r) {
      if (r.result !== "PUSH") st.decidedTotal++;
      if (st.status === "PAUSED" && !cfg.noCooldown && r.settled - st.pausedAt > coolMs) { st.status = "ACTIVE"; winReset(st); st.sh = []; st.note = "probation after " + CFG.cooldownDays + " days"; }
      if (st.status === "ACTIVE") {
        winPush(st, r);
        var why = triggerFromState(st, cfg, st.pauses > 0);
        if (why) { st.status = "PAUSED"; st.pausedAt = r.settled; st.reason = why; st.pauses++; st.sh = []; st.note = ""; }
      } else {
        st.sh.push(r);
        if (st.sh.length >= CFG.resumeMin && recoverCheck(st.sh)) { st.status = "ACTIVE"; winReset(st); st.sh = []; st.note = "recovered"; st.reason = ""; }
      }
    });
    if (st.status === "PAUSED" && !cfg.noCooldown && nowMs - st.pausedAt > coolMs) { st.status = "ACTIVE"; winReset(st); st.sh = []; st.note = "probation after " + CFG.cooldownDays + " days"; }
    delete st.wDec;
    return st;
  }
  function computeScopes(rows, nowMs) {
    var groups = new Map();
    rows.forEach(function (r) {
      var a = "lm|" + r.league + "|" + r.market, b = "gm||" + r.market, c = "lg|" + r.league + "|";
      if (!groups.has(a)) groups.set(a, { type: "lm", league: r.league, market: r.market, rows: [] });
      if (!groups.has(b)) groups.set(b, { type: "gm", league: "", market: r.market, rows: [] });
      if (!groups.has(c)) groups.set(c, { type: "lg", league: r.league, market: "", rows: [] });
      groups.get(a).rows.push(r); groups.get(b).rows.push(r); groups.get(c).rows.push(r);
    });
    var out = new Map();
    groups.forEach(function (g, key) {
      g.rows.sort(function (x, y) { return x.settled - y.settled || x.t - y.t || x.cap - y.cap; });
      var st = replayScope(g.rows, g.type === "lm" ? CFG.lm : g.type === "lg" ? (CFG.lg || CFG.lm) : CFG.gm, nowMs);
      st.type = g.type; st.league = g.league; st.market = g.market; st.key = key;
      st.label = g.type === "lm" ? (g.league.toUpperCase().replace(/_/g, " ") + " · " + label(g.market)) : g.type === "lg" ? (g.league.toUpperCase().replace(/_/g, " ") + " (whole league)") : (label(g.market) + " (all leagues)");
      st.stats = tally(st.status === "PAUSED" ? st.win : st.win.length ? st.win : g.rows.slice(-20));
      st.shadowStats = tally(st.sh);
      delete st.win; delete st.sh;
      out.set(key, st);
    });
    return out;
  }
  var RELEASE_KEY = "IH_EDGELAB_RELEASE_ALL_V1";
  var RELEASE_ALL_EPOCH = 1796155200000;
  var SCOPE_REL_KEY = "IH_EDGELAB_RELEASE_SCOPES_V1";
  var relChooserOpen = false, relMsg = "";
  function releaseEpoch() { var n = 0; try { n = Number(localStorage.getItem(RELEASE_KEY)) || 0; } catch (e) {} return Math.max(n, RELEASE_ALL_EPOCH); }
  function relStore() { var o = { rev: 0, scopes: {} }; try { var raw = JSON.parse(localStorage.getItem(SCOPE_REL_KEY) || "null"); if (raw && typeof raw === "object" && raw.scopes && typeof raw.scopes === "object") { o.rev = Number(raw.rev) || 0; o.scopes = raw.scopes; } } catch (e) {} return o; }
  function releaseScope(key) { var s = relStore(); s.scopes[String(key)] = Date.now(); s.rev = (Number(s.rev) || 0) + 1; try { localStorage.setItem(SCOPE_REL_KEY, JSON.stringify(s)); } catch (e) {} scopeCache = { sig: "", at: 0, map: new Map() }; return s.scopes[String(key)]; }
