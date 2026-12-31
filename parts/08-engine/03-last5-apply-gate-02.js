/* PART of index.html. */
function ihPricePass(picks) {
  const v = window.__ihSportyVerifiedEvent, stash = window.__ihLineStash || {}; if (!Array.isArray(picks)) return 0; const mine = !!v && String(v.fixture) === String(byIdOf("fixtureSelect"));
  const e = mine ? Object.keys(stash).map((k) => stash[k]).filter((x) => x && x.lines && String(x.eventId) === String(v.eventId)).sort((a, b) => b.at - a.at)[0] : null; let n = 0;
  picks.forEach((p) => {
    if (!p || typeof p !== "object") return; const mk = String(p.marketKey || "").toLowerCase(), rec = e ? e.lines[IH_PRICE_FIELD[mk]] : null, ln = p.line == null ? NaN : Number(p.line), side = String(p.side || "").toUpperCase();
    const row = !rec || !Number.isFinite(ln) ? null : Math.abs(Number(rec.line) - ln) < 1e-6 ? rec : (rec.ladder || []).find((x) => Math.abs(Number(x.line) - ln) < 1e-6);
    const out = !row ? null : mk === "handicap" ? (side === "TEAM_A" ? row.outcomeA : row.outcomeB) : side === "OVER" ? "12" : side === "UNDER" ? "13" : null;
    p.paid = out == null ? null : PriceRule.of(e.prices, row.marketId || rec.marketId, row.specifier, out);
    const opp = !row ? null : mk === "handicap" ? (side === "TEAM_A" ? row.outcomeB : row.outcomeA) : side === "OVER" ? "13" : side === "UNDER" ? "12" : null, id = row && (row.marketId || rec.marketId), src = row && PriceReceipt.from(e.from, id, row.specifier) || {};
    p.priceReceipt = PriceReceipt.keep(p.priceReceipt, { marketKey: mk, side: p.side, line: p.line, price: p.paid, oppositePrice: opp == null ? null : PriceRule.of(e.prices, id, row.specifier, opp), book: src.book, quoteAt: src.at || e && e.at, marketId: id, specifier: row && row.specifier, outcomeId: out, eventId: e && e.eventId, mainLine: row ? row === rec : null, reason: !Number.isFinite(ln) ? "LINE_MISSING" : !rec ? "MARKET_NOT_IN_STASH" : !row ? "LINE_NOT_IN_LADDER" : out == null ? "SIDE_UNKNOWN" : "PRICE_NOT_PUBLISHED" });
    const push = Number(p.pushProbability) || 0, c = Number(p.winProbability) / Math.max(1e-9, 1 - push);
    /* Batch 1: settlement basis stored per pick; earned verified gate;
       freshness + push-counted EV gate (30-90min needs EV>0.02 placeholder). */
    if (window.IHBatch1) {
      p.settlementBasis = window.IHBatch1.basis(mk);
      const vf = window.IHBatch1.verified(rec && rec.others, ln);
      p.verified = vf.ok; p.verifiedWiden = vf.widen;
      if (vf.widen > 0 && window.IHBatch3) window.IHBatch3.widen(p, vf.widen); /* Batch 3 */
      if (!vf.ok && p.pick !== "NO PLAY" && p.noPlay !== true) {
        p.blockedPick = p.blockedPick || p.pick; forcePickNoPlayWithNote(p, vf.why);
        p.noPlay = true; p.status = "NO PLAY"; n++; return;
      }
    }
    if (p.pick === "NO PLAY" || p.pick === "LINE UNAVAILABLE" || p.noPlay === true) return;
    /* Batch 6: one calibration stack with the de-vigged market prior
       (bounded, never displayed, never resurrects NO PLAY — checked
       above). Identity until settled evidence supplies coefficients.
       EV margin is zero until a losing band is proven. */
    let evNeed = 0;
    if (window.IHBatch6) {
      const oppPrice = opp == null ? null : PriceRule.of(e.prices, id, row.specifier, opp);
      const dv = p.paid > 1 && oppPrice > 1 ? window.IHBatch6.powerDevig([p.paid, oppPrice]) : null;
      const cal = window.__ihCalibration || {};
      window.IHBatch6.applyPick(p, { coeffs: cal.coeffs, n: cal.n,
        marketP: dv ? dv[0] : null, demoted: cal.demoted === true });
      evNeed = window.IHBatch6.evMargin(window.__ihEvMarginRows || []).margin;
      p.evMargin = evNeed;
    }
    const cCal = Number(p.winProbability) / Math.max(1e-9, 1 - push);
    const quoteAt = (e && e.quoteAt) || (src && src.at) || (e && e.at) || null;
    let why = window.IHBatch1
      ? window.IHBatch1.priceGate({ win: cCal, push: push, price: p.paid, quoteAt: quoteAt, now: Date.now() })
      : PriceRule.stops(cCal, p.paid);
    if (!why && evNeed > 0 && window.IHBatch1 &&
        !(window.IHBatch1.ev(cCal, push, p.paid) > evNeed))
      why = "The bookmaker pays too little for this pick: at its own win chance it would not earn money over time.";
    /* Alternate listed lines (Batch 3 completed): every other listed
       same-market line at its own price, same side only, chance
       recomputed from the score grid for that exact line (never the
       main-line chance borrowed), best EV wins, one row stays. */
    if (why && rec && Array.isArray(rec.ladder) && window.IHBatch1 && window.IHBatch3 && window.__ihLastModel) {
      const rows = [];
      for (const alt of rec.ladder) {
        const xl = Number(alt.line);
        if (!Number.isFinite(xl) || Math.abs(xl - ln) < 1e-6) continue;
        if (!window.IHBatch1.lineSane(mk, xl)) continue;
        /* SportyBet-listed only: an alternate line SportyBet does not
           list never rescues a pick (other books only fill listed lines) */
        if (window.IHSportyFirst) { const _cat = window.IHSportyFirst.catalogue(e);
          if (_cat.known && !_cat.offered(mk, xl)) continue; }
        const ao = mk === "handicap" ? (side === "TEAM_A" ? alt.outcomeA : alt.outcomeB) : out;
        if (ao == null) continue;
        const ap = PriceRule.of(e.prices, alt.marketId || rec.marketId, alt.specifier, ao);
        const ch = window.IHBatch3.chanceAt(window.__ihLastModel, mk, p.side, xl);
        if (!ch || !(ap > 1)) continue;
        const cond = ch.win / Math.max(1e-9, 1 - (ch.push || 0));
        if (window.IHBatch1.priceGate({ win: cond, push: ch.push || 0, price: ap, quoteAt: quoteAt, now: Date.now() })) continue;
        if (evNeed > 0 && !(window.IHBatch1.ev(cond, ch.push || 0, ap) > evNeed)) continue; /* Batch 6 */
        rows.push({ line: xl, win: ch.win, push: ch.push || 0, pay: ap, outcome: ao, alt: alt });
      }
      const best = window.IHBatch3.bestAlt(rows, 0);
      if (best) {
        p.altFromLine = ln; p.line = best.line; p.displayLineUsed = best.line;
        p.winProbability = best.win; p.pushProbability = best.push; p.paid = best.pay;
        if (typeof p.pick === "string") p.pick = p.displayPick = p.predictionText =
          p.pick.replace(/-?\d+(?:\.\d+)?(?!.*\d)/, String(best.line));
        window.IHBatch3.apply([p], window.__ihLastModel, { thin: !(Number(window.__ihLastModel.nEff) >= 10), widen: Number(p.verifiedWiden) || 0 });
        why = "";
        p.priceReceipt = PriceReceipt.keep(null, { marketKey: mk, side: p.side, line: p.line, price: best.pay, book: src.book, quoteAt: quoteAt, marketId: best.alt.marketId || rec.marketId, specifier: best.alt.specifier, outcomeId: best.outcome, eventId: e && e.eventId, mainLine: false, reason: "ALT_LISTED_LINE" });
      }
    }
    if (!why) return;
    p.blockedPick = p.blockedPick || p.pick; forcePickNoPlayWithNote(p, why); p.noPlay = true; p.status = "NO PLAY"; n++;
  });
  return n;
}
function byIdOf(id) { const x = document.getElementById(id); return x && x.value || ""; }
window.ihLast5 = { check: ihLast5Check, applyGate: ihLast5ApplyGate, h2h: ihLast5H2H, h2hMargins: ihLast5H2HMargins, qualification: ihLast5H2HQualification, config: IH_LAST5 };
 
 
 
 
 
 
 
 
 
 
 

 
 
 
 
 
 
 
 
 
 
 
 
 
 
 




var IH_H2H_Q_IDS = ["aQ1H2H", "bQ1H2H", "aQ2H2H", "bQ2H2H", "aQ3H2H", "bQ3H2H", "aQ4H2H", "bQ4H2H", "hqH2H", "lqH2H"];
