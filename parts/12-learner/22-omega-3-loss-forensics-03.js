/* PART of index.html. Inside installIHOmega, piece 3 of 12. */
  function ihEdgeMining(rows) {
    const fin = v => ihStrictFinite(v);
    const wilson = (w, n, z) => {
      if (!n) return [0, 1];
      const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
      return [Math.max(0, (c - sd) / d), Math.min(1, (c + sd) / d)];
    };
    const bandOf = line => {
      if (!fin(line)) return "";
      const L = Math.abs(Number(line));
      return String(L < 20 ? Math.round(L) : Math.round(L / 5) * 5);
    };
    const venueOf = (side, roleA, mk) => {
      const sd = String(side || "").toUpperCase();
      const ra = String(roleA || "").toLowerCase();
      if (sd === "HOME" || sd === "AWAY") return sd.toLowerCase();
      if (sd === "TEAM A") return ra === "home" ? "home" : ra === "away" ? "away" : "";
      if (sd === "TEAM B") return ra === "home" ? "away" : ra === "away" ? "home" : "";
      if (!/team_[ab]$/.test(mk)) return "all venues";
      const atHome = /team_a$/.test(mk) ? ra === "home" : ra === "away";
      return ra === "home" || ra === "away" ? atHome ? "home-venue" : "away-venue" : "";
    };
    const out = { summary: null, findings: [] };
    const list = Array.isArray(rows) ? rows : [];
    const buckets = {};
    let totalRows = 0;
    list.forEach(r => {
      const m = r && r.m ? r.m : null;
      if (!r || !m) return;
      const res = String(m.result || "").toUpperCase();
      if (res !== "WIN" && res !== "LOSS") return;
      const band = bandOf(r.line);
      const mk = String(r.mk || "").toLowerCase(), venue = venueOf(m.side, r.roleA, mk);
      if (!band || !venue) return;
      const lg = String(r.league || "?").toLowerCase();
      const key = lg + "|" + mk + "|line~" + band + "|" + venue;
      const b = buckets[key] = buckets[key] || { key: key, n: 0, wins: 0, errSum: 0 };
      b.n++;
      totalRows++;
      if (res === "WIN") b.wins++;
      if (fin(r.p0) && fin(r.actual)) b.errSum += Math.abs(Number(r.p0) - Number(r.actual));
    });
    if (!totalRows) return out;
    const segs = Object.keys(buckets).map(k => {
      const b = buckets[k];
      return { key: k, n: b.n, wins: b.wins, winRate: b.wins / b.n, low: wilson(b.wins, b.n, 1.28)[0], high: wilson(b.wins, b.n, 1.28)[1], avgErr: b.errSum / b.n };
    });
    const good = segs.filter(s => s.n >= 6 && s.low > 0.55).sort((a, b) => b.winRate - a.winRate).slice(0, 3);
    const bad = segs.filter(s => s.n >= 6 && s.high < 0.45).sort((a, b) => a.winRate - b.winRate).slice(0, 3);
    out.summary = { totalRows: totalRows, totalSegments: segs.length, at: (new Date).toISOString() };
    good.concat(bad).forEach(s => {
      out.findings.push({
        sev: s.n >= 10 && (s.winRate >= 0.65 || s.winRate <= 0.35) ? "MED" : "INFO",
        id: "edge-mine-" + s.key,
        title: "Edge segment " + s.key + ": " + s.wins + "W in " + s.n + " (" + Math.round(s.winRate * 100) + "%)",
        detail: (s.winRate >= 0.55 ? "Stronger than usual" : "Weaker than usual") + " in this line band x venue (avg projection error " + s.avgErr.toFixed(2) + " goals). Descriptive only — no gate or config change.",
        fix: ""
      });
    });
    return out;
  }

