/* PART of index.html. Inside installIHOmega, piece 3 of 12. */
  function ihRestFatigue(rows) {
    const fin = v => ihStrictFinite(v);
    const wilson = (w, n, z) => {
      if (!n) return [0, 1];
      const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
      return [Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d)];
    };
let roleA = ""; /* where team A plays, in the game looked at now */
    const sideRest = (row, side, mk) => {
    const m = row.features || row, sd = /team_a$/.test(mk) ? "TEAM A" : /team_b$/.test(mk) ? "TEAM B" : String(side || "").toUpperCase();
      const a = fin(m.restDaysA) ? Number(m.restDaysA) : null, b = fin(m.restDaysB) ? Number(m.restDaysB) : null;
      const picked = sd === "TEAM A" ? "A" : sd === "TEAM B" ? "B" : roleA !== "home" && roleA !== "away" ? "" : sd === "HOME" ? (roleA === "home" ? "A" : "B") : sd === "AWAY" ? (roleA === "home" ? "B" : "A") : "";
if (picked === "A") return {
rest: a,
opp: b
};
if (picked === "B") return { rest: b, opp: a };
      return { rest: null, opp: null };
    };
    const out = { summary: null, findings: [] };
    const list = Array.isArray(rows) ? rows : [];
    const buckets = {};
    let totalRows = 0, coverage = 0;
    list.forEach(r => {
      const m = r && r.m ? r.m : null;
      if (!r || !m) return;
      const res = String(m.result || "").toUpperCase();
      if (res !== "WIN" && res !== "LOSS") return;
      if (!fin(r.line) || !fin(r.actual)) return;
      totalRows++;
      const side = String(m.side || "?").toUpperCase(), mk = String(r.mk || "").toLowerCase();
      roleA = r.roleA;
      const sr = sideRest(m, side, mk);
      if (sr.rest == null) return;
      coverage++;
      const restBucket = sr.rest <= 0 ? "0 (back-to-back)" : sr.rest <= 1 ? "1 day" : sr.rest <= 2 ? "2 days" : "3+ days";
      const restAdv = sr.opp != null ? (sr.rest - sr.opp) : null;
      const restKey = restAdv == null ? restBucket : restBucket + (restAdv > 0 ? " +rest" : restAdv < 0 ? " -rest" : " even");
      const lg = String(r.league || "?").toLowerCase();
      const key = lg + "|" + mk + "|" + restKey;
      const b = buckets[key] = buckets[key] || { key: key, n: 0, wins: 0, errSum: 0 };
      b.n++;
      if (res === "WIN") b.wins++;
      if (fin(r.p0) && fin(r.actual)) b.errSum += Math.abs(Number(r.p0) - Number(r.actual));
    });
    if (!totalRows) return out;
    const segs = Object.keys(buckets).map(k => {
      const b = buckets[k];
      return { key: k, n: b.n, wins: b.wins, winRate: b.wins / b.n, low: wilson(b.wins, b.n, 1.28)[0], high: wilson(b.wins, b.n, 1.28)[1], avgErr: b.errSum / b.n };
    });
    const good = segs.filter(s => s.n >= 5 && s.low > 0.55).sort((a, b) => b.winRate - a.winRate).slice(0, 3);
    const bad = segs.filter(s => s.n >= 5 && s.high < 0.45).sort((a, b) => a.winRate - b.winRate).slice(0, 3);
    out.summary = { totalRows: totalRows, restCoverage: totalRows ? +(coverage / totalRows).toFixed(3) : 0, at: (new Date).toISOString() };
    good.concat(bad).forEach(s => {
      out.findings.push({
        sev: s.n >= 8 && (s.winRate >= 0.65 || s.winRate <= 0.35) ? "MED" : "INFO",
        id: "rest-" + s.key,
        title: "Rest pattern " + s.key + ": " + s.wins + "W in " + s.n + " (" + Math.round(s.winRate * 100) + "%)",
        detail: (s.winRate >= 0.55 ? "Rest situation favours" : "Rest situation hurts") + " the pick in this bucket (avg projection error " + s.avgErr.toFixed(2) + " goals). Descriptive only.",
        fix: ""
      });
    });
    return out;
  }
