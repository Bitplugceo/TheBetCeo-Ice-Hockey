/* PART of index.html. Inside installIHOmega, piece 4 of 12. */

  function ihStartFinishTendency(rows) {
    const fin = v => ihStrictFinite(v);
    const wilson = (w, n, z) => {
      if (!n) return [0, 1];
      const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
      return [Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d)];
    };
    let roleA = ""; /* where team A plays, in the game looked at now */
    const tendOf = (row, side, mk) => {
    const m = row.features || row, sd = /team_a$/.test(mk) ? "TEAM A" : /team_b$/.test(mk) ? "TEAM B" : String(side || "").toUpperCase();
      const picked = sd === "TEAM A" ? "A" : sd === "TEAM B" ? "B" : roleA !== "home" && roleA !== "away" ? "" : sd === "HOME" ? (roleA === "home" ? "A" : "B") : sd === "AWAY" ? (roleA === "home" ? "B" : "A") : "";
if (picked === "A") return String(m.startFinishA || "unknown");
if (picked === "B") return String(m.startFinishB || "unknown");
      return "unknown";
    };
    const out = { summary: null, findings: [] };
    const list = Array.isArray(rows) ? rows : [];
    const buckets = {};
    let totalRows = 0, tendRows = 0;
    list.forEach(r => {
      const m = r && r.m ? r.m : null;
      if (!r || !m) return;
      const res = String(m.result || "").toUpperCase();
      if (res !== "WIN" && res !== "LOSS") return;
      if (!fin(r.line) || !fin(r.actual)) return;
      totalRows++;
      const side = String(m.side || "?").toUpperCase();
      const lg = String(r.league || "?").toLowerCase();
      const mk = String(r.mk || "").toLowerCase();
      roleA = r.roleA;
      const tend = tendOf(m, side, mk);
      if (tend !== "fast-start" && tend !== "strong-finish" && tend !== "balanced") return;
      tendRows++;
      const key = lg + "|" + mk + "|" + tend;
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
    const notable = segs.filter(s => s.n >= 5).sort((a, b) => Math.abs(b.winRate - 0.5) - Math.abs(a.winRate - 0.5)).slice(0, 3);
    out.summary = { totalRows: totalRows, tendencyCoverage: totalRows ? +(tendRows / totalRows).toFixed(3) : 0, at: (new Date).toISOString() };
    notable.forEach(s => {
      if (s.winRate > 0.45 && s.winRate < 0.55) return;
      out.findings.push({
        sev: s.n >= 8 && (s.winRate >= 0.65 || s.winRate <= 0.35) ? "MED" : "INFO",
        id: "tendency-" + s.key,
        title: "Tendency " + s.key + ": " + s.wins + "W in " + s.n + " (" + Math.round(s.winRate * 100) + "%)",
        detail: "Picks on " + s.key.split("|").pop() + " teams " + (s.winRate >= 0.55 ? "settle better" : "settle worse") + " in this bucket (avg projection error " + s.avgErr.toFixed(2) + " goals). Descriptive only.",
        fix: ""
      });
    });
    return out;
  }

