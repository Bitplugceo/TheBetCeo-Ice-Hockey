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
    fit.active = !(hold.length >= 100 && llCal > llRaw + 0.002 && holdCal > holdRaw); /* live at once, auto-demote on proven harm */
    fit.note = fit.active ? "Shrink applied to pick grades: held-out error " + (holdRaw * 100).toFixed(1) + " → " + (holdCal * 100).toFixed(1) + " pts." : "Fit did not beat raw probabilities on later games — left off.";
    return fit;
  }
  function calibrate(pRaw, push) {
    try { if (localStorage.getItem("IH_LEARNER_OWNER_OFF") === "1") return null; const _a = typeof window.ihALGetState === "function" ? window.ihALGetState() : null; if (_a && (_a.mode === "LEARN" || _a.mode === "OFF")) return null; } catch (_k) {}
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
