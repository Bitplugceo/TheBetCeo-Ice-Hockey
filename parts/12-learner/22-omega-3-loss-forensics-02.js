/* PART of index.html. Inside installIHOmega, piece 3 of 12. */
  function ihMatchupProfiles(rows) {
    const fin = v => ihStrictFinite(v);
    const wilson = (w, n, z) => {
      if (!n) return [0, 1];
      const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
      return [Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d)];
    };
    const out = { summary: null, findings: [] };
    const list = Array.isArray(rows) ? rows : [];
    const buckets = {};
    let totalRows = 0, errSum = 0, errN = 0;
    list.forEach(r => {
      const m = r && r.m ? r.m : null;
      if (!r || !m) return;
      const res = String(m.result || "").toUpperCase();
      if (res !== "WIN" && res !== "LOSS") return;
      const a = String(r.teamA || "").trim(), c = String(r.teamB || "").trim();
      if (!a || !c) return;
      const mk = String(r.mk || "").toLowerCase();
      const side = String(m.side || "?").toUpperCase();
      const own = /team_a$/.test(mk) || /^(TEAM[ _]A|HOME)/.test(side) ? a : /team_b$/.test(mk) || /^(TEAM[ _]B|AWAY)/.test(side) ? c : "", way = /^(OVER|UNDER)/.test(side) ? side : own ? "" : side;
const lg = String(r.league || "?").toLowerCase(), _roleA = String(r.roleA || "").toLowerCase(), _known = _roleA === "home" || _roleA === "away";
const _pair = _roleA === "home" ? [ a, c ] : _roleA === "away" ? [ c, a ] : [ a, c ].sort((x, y) => x.toLowerCase() < y.toLowerCase() ? -1 : 1);
      const key = [a, c].map(t => t.toLowerCase()).sort().join("::") + "|" + mk.replace(/_[ab]$/, "") + "|" + way + "|" + own.toLowerCase();
      const place = key + "|" + lg + "|" + (_known ? _pair[0].toLowerCase() : "?"); /* and the league, and who was at home */
      const b = buckets[place] = buckets[place] || {
        key: place,
        league: lg,
        market: mk.replace(/_[ab]$/, ""),
        side: [own, way].filter(Boolean).join(" "),
        n: 0,
        wins: 0,
        errN: 0,
        errSum: 0,
        edgeSum: 0
      };
      b.n++;
      totalRows++;
      if (res === "WIN") b.wins++;
      if (fin(r.p0) && fin(r.actual)) {
        b.errN++; errN++;
        b.errSum += Math.abs(Number(r.p0) - Number(r.actual));
        errSum += Math.abs(Number(r.p0) - Number(r.actual));
      }
      if (fin(r.p0) && fin(r.line)) b.edgeSum += Math.abs(Number(r.p0) - Number(r.line));
    });
    if (!totalRows) return out;
    const profiles = Object.keys(buckets).map(k => {
      const b = buckets[k];
      return {
        key: b.key,
        league: b.league,
        market: b.market,
        side: b.side,
        n: b.n,
        wins: b.wins,
        winRate: b.wins / b.n,
        low: wilson(b.wins, b.n, 1.28)[0],
        avgErr: b.errN ? b.errSum / b.errN : NaN,
        avgEdge: b.edgeSum / b.n
      };
    });
    const strong = profiles.filter(p => p.n >= 4).sort((a, b) => (b.winRate - b.low) - (a.winRate - a.low)).slice(0, 5);
    out.summary = { totalRows: totalRows, totalMatchups: profiles.length, avgErr: errN ? +(errSum / errN).toFixed(3) : null, at: (new Date).toISOString() };
    strong.forEach(p => {
      if (p.n < 4) return;
      const dir = p.winRate >= 0.55 ? "favours" : p.winRate <= 0.4 ? "hurts" : "is neutral for";
      out.findings.push({
        sev: p.n >= 8 && (p.winRate >= 0.6 || p.winRate <= 0.35) ? "MED" : "INFO",
        id: "matchup-" + p.key,
        title: "Matchup profile " + p.key + ": " + p.wins + "W in " + p.n + " (" + Math.round(p.winRate * 100) + "%)",
        detail: "This exact pairing on " + p.market + " " + dir + " the engine so far (avg projection error " + (Number.isFinite(p.avgErr) ? p.avgErr.toFixed(2) + " goals" : "not known") + "). Descriptive only — no auto-change.",
        fix: ""
      });
    });
    return out;
  }

