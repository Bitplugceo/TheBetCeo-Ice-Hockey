/* PART of index.html. Inside installIHOmega, piece 3 of 12. */

  function ihLossForensics(rows) {
    const fin = v => ihStrictFinite(v);
    const wilsonLow = (w, n, z) => {
      if (!n) return 0;
      const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), sd = z * Math.sqrt(Math.max(0, p * (1 - p) / n + z * z / (4 * n * n)));
      return Math.max(0, (c - sd) / d);
    };
    const out = { summary: null, findings: [] };
    const list = Array.isArray(rows) ? rows : [];
    let plays = 0, wins = 0, losses = 0;
    const cats = { marginal: 0, nearMiss: 0, blowout: 0, trapVetoed: 0 };
    const segs = {};
    list.forEach(r => {
      const m = r && r.m ? r.m : null;
      if (!r || !m) return;
      if (!/^LOSS$/i.test(String(m.result || ""))) {
        if (/^WIN$/i.test(String(m.result || ""))) {
          plays++;
          wins++;
          const sg = String(r.league || "?").toLowerCase() + "|" + String(r.mk || "?").toLowerCase();
          segs[sg] = segs[sg] || { n: 0, l: 0, key: sg };
          segs[sg].n++;
        }
        return;
      }
      plays++;
      losses++;
      const sg = String(r.league || "?").toLowerCase() + "|" + String(r.mk || "?").toLowerCase();
      segs[sg] = segs[sg] || { n: 0, l: 0, key: sg };
      segs[sg].n++;
      segs[sg].l++;
      const p0 = Number(r.p0), line = Number(r.line), actual = Number(r.actual);
      if (fin(p0) && fin(line) && Math.abs(p0 - line) <= 0.5) cats.marginal++;
      if (fin(actual) && fin(line) && Math.abs(actual - line) <= 1) cats.nearMiss++;
      if (fin(actual) && fin(p0) && Math.abs(actual - p0) >= 5) cats.blowout++;
      const trap = m && m.features && m.features.omega && m.features.omega.trap;
      if (trap && trap.wouldVeto === true) cats.trapVetoed++;
    });
    if (plays < 1) return out;
    const overallLossRate = losses / plays;
    const hot = Object.keys(segs).map(k => {
      const s = segs[k];
      return {
        key: s.key,
        n: s.n,
        losses: s.l,
        lossRate: s.l / s.n,
        lowBound: wilsonLow(s.l, s.n, 1.645)
      };
    }).filter(s => s.n >= 8 && s.lowBound > overallLossRate + .1).sort((a, b) => b.losses * (b.lowBound - overallLossRate) - a.losses * (a.lowBound - overallLossRate)).slice(0, 5);
    out.summary = {
      plays: plays,
      wins: wins,
      losses: losses,
      winRate: +(wins / plays).toFixed(4),
      overallLossRate: +overallLossRate.toFixed(4),
      categories: Object.assign({}, cats),
      hotSegments: hot,
      at: (new Date).toISOString()
    };
    if (losses >= 15) {
      const topCat = Object.keys(cats).sort((a, b) => cats[b] - cats[a])[0];
      const pct = Math.round(cats[topCat] / losses * 100);
      out.findings.push({
        sev: "INFO",
        id: "loss-forensics",
        title: "Loss forensics over " + plays + " settled rows (played + blocked counterfactuals): " + losses + " losses; " + (cats[topCat] ? "top pattern is " + topCat + " (" + pct + "% of losses)" : "none of the known patterns explains them"),
        detail: "marginal (edge <= half a goal at pick): " + cats.marginal + " · near-miss (within 1 goal of the line): " + cats.nearMiss + " · blowout (missed projection by 5+ goals): " + cats.blowout + " · trap model wanted a veto: " + cats.trapVetoed + ". Descriptive only — nothing is auto-changed.",
        fix: ""
      });
    }
    hot.slice(0, 2).forEach(s0 => {
      out.findings.push({
        sev: s0.n >= 12 && s0.lowBound > overallLossRate + .15 ? "MED" : "INFO",
        id: "loss-hotseg-" + s0.key,
        title: "Loss hot spot " + s0.key + ": " + s0.losses + " losses in " + s0.n + " plays (" + Math.round(s0.lossRate * 100) + "%)",
        detail: "Loss rate is statistically above the overall " + Math.round(overallLossRate * 100) + "% (90% Wilson lower bound " + Math.round(s0.lowBound * 100) + "%). Descriptive only — no gate or config is changed by this finding.",
        fix: ""
      });
    });
    return out;
  }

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
