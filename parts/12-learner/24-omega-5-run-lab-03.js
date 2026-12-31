/* PART of index.html. Inside installIHOmega, piece 5 of 12. */
  const SID = (function(){
    const out = {};
    const add = (mk, p, h2) => { out[mk] = { aS: "a"+p+"Scored", aA: "a"+p+"Allowed", bS: "b"+p+"Scored", bA: "b"+p+"Allowed", aH: h2 ? "a"+h2 : null, bH: h2 ? "b"+h2 : null }; };
    add("ft", "FT", "FTH2H");
    [1,2,3,4].forEach((q)=>add("q"+q, "Q"+q, "Q"+q+"H2H"));
    add("team_a", "FT", null); add("team_b", "FT", null);
    add("q1_team_a", "Q1", null); add("q1_team_b", "Q1", null);
    add("winner", "FT", "FTH2H"); add("handicap", "FT", "FTH2H");
    return out;
  })();
const wholeSeries = str => String(str || "").split(/[\s,;]+/).filter(Boolean).every(v => /^\d+$/.test(v) && Number(v) <= 60) ? parseSeries(str) : [];
const parseSeries = (str) => String(str || "").split(/[\s,;]+/).filter(Boolean).map(Number).filter((v) => Number.isFinite(v) && v >= 0).slice(0, 5);
  function captureSeries() { const o = {}; Object.keys(SID).forEach((mk) => { const s = {}; Object.keys(SID[mk]).forEach((k) => { const id = SID[mk][k]; const el = id ? document.getElementById(id) : null; s[k] = wholeSeries(el ? el.value : ""); }); o[mk] = s; }); return o; }
  const brainLines = () => { try { return window.engineBrain.rows(); } catch (_e) { return []; } };
  const pastRows = () => { try { return window.ihRatings.rows(); } catch (_e) { return []; } };

    const sigm = (x) => 1 / (1 + Math.exp(-x)), logit = (p) => Math.log(p / (1 - p));
  function eceOf(list) { const bins = {}; list.forEach((x) => { const k = Math.min(4, Math.floor((x.p - 0.5) * 10)); (bins[k] = bins[k] || []).push(x); }); let e = 0; Object.values(bins).forEach((l) => { e += l.length / list.length * Math.abs(mean(l.map((x) => x.p)) - mean(l.map((x) => x.w))); }); return e; }
  function logLoss(list, f) { let s = 0; list.forEach((x) => { const q = clamp(f(x.p), 0.02, 0.98); s -= x.w ? Math.log(q) : Math.log(1 - q); }); return s / Math.max(1, list.length); }
   
  function fitPlattLite(list) {
    let best = { a: 1, b: 0, loss: Infinity };
    for (let a = 0.2; a <= 1.0001; a += 0.02) for (let b = -0.8; b <= 0.2001; b += 0.02) {
      const f = (p) => Math.min(p, sigm(a * logit(clamp(p, 0.02, 0.98)) + b)); const l = logLoss(list, f) + 0.02 * ((a - 1) * (a - 1) + b * b);
      if (l < best.loss) best = { a: +a.toFixed(2), b: +b.toFixed(2), loss: l };
    }
    return best;
  }
  const calApply = (fit, p) => Math.min(p, sigm(fit.a * logit(clamp(p, 0.02, 0.98)) + fit.b));
