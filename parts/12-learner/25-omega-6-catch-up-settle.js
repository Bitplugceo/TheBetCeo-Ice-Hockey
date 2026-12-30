/* PART of index.html. Inside installIHOmega, piece 6 of 12. */
  function calibRows(all) {
    return all.filter(({ m }) => window.ihOwnFormula(m) && String(m.decision) === "PLAY" && /^(WIN|LOSS)$/i.test(String(m.result || "")) && (fin(m.winProbabilityRaw) || fin(m.winProbability))).map(({ b, m }) => {
      const raw = fin(m.winProbabilityRaw) ? Number(m.winProbabilityRaw) : Number(m.winProbability), push = fin(m.pushProbability) ? Number(m.pushProbability) : 0;
const p0 = raw > 1 && raw <= 100 ? raw / 100 : raw, p = p0 / (1 - push);
if (!(p0 > 0 && p0 <= 1 && push >= 0 && push < 1 && p > .5 && p < 1)) return null;
      return { p: clamp(p, 0.02, 0.98), w: /^WIN$/i.test(m.result) ? 1 : 0, t: b.eventDateMs || b.capturedAtMs || 0 };
    }).filter(Boolean).sort((x, y) => x.t - y.t);
  }
  function refitCalibration(cal) {
    const n = cal.length, fit = { at: nowMs(), formula: IHFormula.ID, n, active: false, a: 1, b: 0, rawEce: +eceOf(cal).toFixed(3) };
    if (n < 60) { fit.note = "Need 60+ settled plays with a stored probability; have " + n + "."; return fit; }
    const gap = mean(cal.map((x) => x.p)) - mean(cal.map((x) => x.w)); fit.gap = +gap.toFixed(3);
    if (gap <= 0.01) { fit.note = "Not over-confident; no shrink needed."; return fit; }
     
    const cut = Math.floor(n * 0.6), train = cal.slice(0, cut), hold = cal.slice(cut), tf = fitPlattLite(train);
    const holdRaw = eceOf(hold), holdCal = eceOf(hold.map((x) => ({ p: calApply(tf, x.p), w: x.w })));
    const llRaw = logLoss(hold, (p) => p), llCal = logLoss(hold, (p) => calApply(tf, p));
    fit.holdRawEce = +holdRaw.toFixed(3); fit.holdCalEce = +holdCal.toFixed(3); fit.holdN = hold.length;
const tested = train.concat(hold), full = fitPlattLite(tested);
 fit.a = full.a; fit.b = full.b;
    fit.calEce = +eceOf(tested.map(x => ({ p: calApply(full, x.p), w: x.w }))).toFixed(3);
    fit.active = hold.length >= 20 ? (holdCal < holdRaw && llCal <= llRaw + 1e-6) : (fit.calEce < fit.rawEce);
    fit.note = fit.active ? "Shrink applied to pick grades: held-out error " + (holdRaw * 100).toFixed(1) + " → " + (holdCal * 100).toFixed(1) + " pts." : "Fit did not beat raw probabilities on later games — left off.";
    return fit;
  }
  function calibrate(pRaw, push) {
    const f = S.calibFit; if (!f || !f.active || f.formula !== IHFormula.ID || S.level < 2 || !fin(pRaw)) return null;
    const ps = fin(push) ? Number(push) : 0, cond = Number(pRaw) / (1 - ps);
if (!(ps >= 0 && ps < 1 && Number(pRaw) > 0 && Number(pRaw) <= 1)) return null;
if (!(cond > .5 && cond < 1)) return null;
    const q = calApply(f, cond); return { p: +(Math.max(.45, q) * (1 - ps)).toFixed(4), raw: Number(pRaw) };
  }

  let settleBusy = false;
  async function fetchCompetitionFor(lg, id) {
    let comp = null;
    try {
      if (window.isIceHockeyLeague && window.isIceHockeyLeague(lg) && /^\d+$/.test(String(id))) comp = await fetchHockeyCompetitionForEvent(String(id));
    } catch (_e) { comp = null; }
    return comp;
  }
  


  const SETTLE_GRACE_MS = 4.5 * MS_H, PURGE_AFTER_MS = 72 * MS_H;
  const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
  function pendingLedgerEvents() {
    const st = AL(), lim = nowMs() - SETTLE_GRACE_MS, by = new Map(); if (!st || !Array.isArray(st.batches)) return [];
    st.batches.forEach((b) => {
      if (!b || !b.eventId || !fin(b.eventDateMs) || b.eventDateMs >= lim || !Array.isArray(b.markets)) return;
      if (b.eventDateMs < nowMs() - PURGE_AFTER_MS) return;
      if (!b.markets.some((m) => m && !m.result && !m.settlementNote)) return;
      const k = norm(b.league) + ":" + String(b.eventId);
      if (!by.has(k)) by.set(k, { k, league: b.league, eventId: String(b.eventId), t: b.eventDateMs, batches: [] });
      by.get(k).batches.push(b);
    });
    return Array.from(by.values());
  }
  async function catchUpSettle(force, options) {
    if (settleBusy) return { ok: false, skipped: true, reason: "settlement already running" };
    if (!alReady()) return { ok: false, skipped: true, reason: "learner ledger not ready" };
    if (typeof window.ihALSettleFromCompetition !== "function") return { ok: false, skipped: true, reason: "settlement adapter unavailable" };
    if (!force && nowMs() - (S.settle.at || 0) < 5 * 60000) return; if (window.__engineRunInProgress) return;
    settleBusy = true;
    try {
      S.settle.at = nowMs();
      try { (AL().batches || []).forEach((b) => (b.markets || []).forEach((m) => { if (m && !m.result && m.settlementNote && !m.reopenedV9 && /^(q1_team_[ab]|h2)$/.test(String(m.marketKey))) { m.settlementNote = null; m.reopenedV9 = true; } })); } catch (_ro) {}
      const ev = pendingLedgerEvents().sort((a, b) => b.t - a.t), attempted = new Set();
      let settled = 0, i = 0, tried = 0, answered = 0;
      const worker = async () => {
        while (i < ev.length) {
          const e = ev[i++]; let comp = null, final = false;
          for (let a = 0; a < 2 && !final; a++) {
            comp = await fetchCompetitionFor(e.league, e.eventId); tried++;
            if (comp) answered++;
else if (a === 0) await sleepMs(1200);
attempted.add(e.k);
try {
final = !!comp && (typeof ihIsCompetitionFinalStatus === "function" ? ihIsCompetitionFinalStatus(comp) : !!(comp.status && comp.status.type && (comp.status.type.completed || comp.status.type.state === "post"))); } catch (_e) {}
if (comp) break;
          }
          
          if (final) { try { if (window.ihALSettleFromCompetition(e.eventId, comp, true)) settled++; } catch (_e) {} }
          if (i % 40 === 0) { try { refreshUi(true); } catch (_u) {} }
          await sleep0();
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      

      const unresolved = allRowsRaw().filter(({ b, m }) => !m.result && num(b && b.eventDateMs) != null && b.eventDateMs < nowMs() - SETTLE_GRACE_MS).length;
      S.settle.settled = (S.settle.settled || 0) + settled;
      if (settled || unresolved) log("Settle pass: settled " + settled + " game(s); retained " + unresolved + " unresolved market record(s) for retry/review. No prediction evidence was deleted.");
      saveNow(); refreshUi(true);
      return { ok: true, settled: settled, attemptedEvents: attempted.size, requests: tried, responses: answered, purged: 0, unresolvedPreserved: unresolved, feedOk: tried === 0 || answered > 0 };
    } catch (e) {
      const message = String(e && e.message || e); noteError("catchUpSettle: " + message, "omega");
      return { ok: false, error: message };
    } finally { settleBusy = false; }
  }
  let lastStoreGuard = 0;
  function storageGuard(force) {
    if (!force && nowMs() - lastStoreGuard < 10 * 60000) return; lastStoreGuard = nowMs();
    try { if (typeof window.ihLsChars === "function" && window.ihLsChars() * 2 > 3.6 * 1048576) { const freed = window.ihFreeStorage(); S.storageFreed = (S.storageFreed || 0) + freed; log("Storage steward freed " + (freed * 2 / 1048576).toFixed(2) + " MB of browser storage."); save(); } } catch (_e) {}
  }

  const IH_WAITING_GAMES_KV_KEY = "ihWaitingGamesSnapshotV3";
  let ihWaitingGamesCache = null;
  async function ihWaitingGamesSave(snap) {
    return await kvSet(IH_WAITING_GAMES_KV_KEY, snap);
  }
  async function ihWaitingGamesLoad() {
    try {
      const o = await kvGet(IH_WAITING_GAMES_KV_KEY);
      if (o && typeof o === "object" && Number(o.v) === 3 && Array.isArray(o.games)) return o;
    } catch (_eKv) {}
    return null;
  }
  function ihWaitingGamesCapture() {
    try { if (typeof alReady === "function" && !alReady()) return null; } catch (_eR) {}
    const st = AL();
    const batches = st && Array.isArray(st.batches) ? st.batches : [];
const lim = nowMs() - SETTLE_GRACE_MS;
    const byEv = new Map;
    batches.forEach(b => {
      if (!b || !b.eventId || !fin(b.eventDateMs) || b.eventDateMs >= lim || !Array.isArray(b.markets)) return;
      if (!b.markets.some(m => m && !m.result)) return;
      const k = norm(b.league) + ":" + String(b.eventId);
      let ev = byEv.get(k);
      if (!ev) {
        ev = {
          i: String(b.eventId),
          l: norm(b.league),
          n: String(b.league || ""),
          a: String(b.teamAName || ""),
          b: String(b.teamBName || ""),
          t: Number(b.eventDateMs) || 0,
          m: []
        };
        byEv.set(k, ev);
      }
      if (!ev.a && b.teamAName) ev.a = String(b.teamAName);
      if (!ev.b && b.teamBName) ev.b = String(b.teamBName);
      if (!ev.t && b.eventDateMs) ev.t = Number(b.eventDateMs) || 0;
      b.markets.forEach(m => {
        if (!m || m.result) return;
        const mk2 = String(m.marketKey || "");
        const ln2 = m.line != null && Number.isFinite(Number(m.line)) ? Number(m.line) : null;
if (ev.m.some(x => x && x.k === mk2 && x.ln === ln2 && String(x.pk || "").toUpperCase() === String(m.pick || "").toUpperCase())) return;
        ev.m.push({
          k: mk2,
          ln: ln2,
          pk: String(m.pick || ""),
          op: m.originalPick && String(m.originalPick).toUpperCase() !== String(m.pick || "").toUpperCase() ? String(m.originalPick).toUpperCase() : "",
          g: m.confidence ? String(m.confidence) : "",
          av: null,
          r: ""
        });
      });
    });
    if (!byEv.size) return null;
    const games = Array.from(byEv.values()).sort((x, y) => x.t - y.t);
    return { v: 3, at: nowMs(), games: games };
  }
  window.ihWaitingGamesRecapture = async function() {
    try {
      ihWaitingGamesEnabled = true;
try { if (typeof alReady === "function" && !alReady()) return "the records are not loaded yet; the list stays as it is"; } catch (_eR) {}
const snap = ihWaitingGamesCapture();
      if (!snap) {
        ihWaitingGamesCache = { v: 1, at: nowMs(), games: [], cleared: true };
        await ihWaitingGamesSave(ihWaitingGamesCache);
        ihRenderWaitingGames(true);
        return "nothing waiting right now";
      }
      await ihWaitingGamesSave(snap);
      ihWaitingGamesCache = snap;
      ihRenderWaitingGames(true);
      return "captured " + snap.games.reduce((n, g) => n + (g.m || []).length, 0) + " waiting record(s) across " + snap.games.length + " game(s)";
    } catch (e) {
      return "capture failed: " + String(e && e.message || e);
    }
  };
  window.ihWaitingGamesClear = async function() {
    try {
      ihWaitingGamesEnabled = false;
      ihWaitingGamesCache = { v: 1, at: nowMs(), games: [], cleared: true };
      await ihWaitingGamesSave(ihWaitingGamesCache);
      ihRenderWaitingGames(true);
      return "cleared";
    } catch (e) {
      return "clear failed: " + String(e && e.message || e);
    }
  };
  let ihWaitingGamesRowsHtml = "";
  let ihWaitingGamesRowsKey = "";
  function ihWaitingGamesMarketLabel(mk) {
const labels = {
winner: "Winner",
      ft: "FT Total",
      p1: "P1 Total O/U",
      p2: "P2 Total O/U",
      p3: "P3 Total O/U",
      ot: "OT Total O/U",
      team_a: "Team A Total",
      team_b: "Team B Total",
      p1_team_a: "Team A P1",
      p1_team_b: "Team B P1",
      handicap: "FT Handicap",
      w_ou: "Winner & Total",
      hq: "Highest Period O/U",
      lq: "Lowest Period O/U"
    };
    const k = String(mk || "").toLowerCase().trim();
    return labels[k] || (k && k !== "nan" && k !== "—" && k !== "–" && k !== "-" ? String(mk).toUpperCase() : "NaN");
  }
  let ihWaitingGamesEnabled = false;
