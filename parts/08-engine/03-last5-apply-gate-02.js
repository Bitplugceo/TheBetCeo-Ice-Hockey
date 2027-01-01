/* PART of index.html. */
function ihDecisionPass(picks) {
  /* LOCKED NOTE #53 (1 Jan 2027): odds/price decide nothing. No value
     door, no EV, no receipt: a pick stands on the model, the last-5
     gate, the percentage edge and the SportyBet market check. This
     pass only stamps the settlement basis and the earned-verified
     widening, and runs the calibration stack without any market
     prior taken from prices. */
  const v = window.__ihSportyVerifiedEvent, stash = window.__ihLineStash || {};
  if (!Array.isArray(picks)) return 0;
  const mine = !!v && String(v.fixture) === String(byIdOf("fixtureSelect"));
  const e = mine ? Object.keys(stash).map((k) => stash[k])
    .filter((x) => x && x.lines && String(x.eventId) === String(v.eventId))
    .sort((a, b) => b.at - a.at)[0] : null;
  let n = 0;
  picks.forEach((p) => {
    if (!p || typeof p !== "object") return;
    const mk = String(p.marketKey || "").toLowerCase();
    const rec = e ? e.lines[IH_LINE_FIELD[mk]] : null;
    const ln = p.line == null ? NaN : Number(p.line);
    delete p.paid; delete p.priceReceipt; delete p.evMargin;
    if (window.IHBatch1) {
      p.settlementBasis = window.IHBatch1.basis(mk);
      const vf = window.IHBatch1.verified(rec && rec.others, ln);
      p.verified = vf.ok; p.verifiedWiden = vf.widen;
      if (vf.widen > 0 && window.IHBatch3) window.IHBatch3.widen(p, vf.widen);
      if (!vf.ok && p.pick !== "NO PLAY" && p.noPlay !== true) {
        p.blockedPick = p.blockedPick || p.pick;
        forcePickNoPlayWithNote(p, vf.why);
        p.noPlay = true; p.status = "NO PLAY"; n++; return;
      }
    }
    if (p.pick === "NO PLAY" || p.pick === "LINE UNAVAILABLE" || p.noPlay === true) return;
    if (window.IHBatch6) {
      const cal = window.__ihCalibration || {};
      window.IHBatch6.applyPick(p, { coeffs: cal.coeffs, n: cal.n,
        marketP: null, demoted: cal.demoted === true });
    }
  });
  return n;
}
function byIdOf(id) { const x = document.getElementById(id); return x && x.value || ""; }
window.ihLast5 = { check: ihLast5Check, applyGate: ihLast5ApplyGate, h2h: ihLast5H2H, h2hMargins: ihLast5H2HMargins, qualification: ihLast5H2HQualification, config: IH_LAST5 };
 
 
 
 
 
 
 
 
 
 
 

 
 
 
 
 
 
 
 
 
 
 
 
 
 
 




var IH_H2H_Q_IDS = ["aQ1H2H", "bQ1H2H", "aQ2H2H", "bQ2H2H", "aQ3H2H", "bQ3H2H", "aQ4H2H", "bQ4H2H", "hqH2H", "lqH2H"];
