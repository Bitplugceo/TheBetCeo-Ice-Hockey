/* PART of index.html. Inside installIHAutonomousLearner, piece 13 of 16. */

  function ihoBacktest(rows) {
    const o = { base: { n: 0, w: 0 }, shadow: { n: 0, w: 0 }, down: { n: 0, w: 0 }, up: { n: 0, w: 0 } };
    if (!Array.isArray(rows) || !rows.length) return o;
    const hl = IHO.HALF_LIFE_DAYS * 864e5, K = IHO.PRIOR_K, maps = {
      g: new Map(), f: new Map(), gr: new Map(), l: new Map(), c: new Map(),
    };
    const key = (parts) => JSON.stringify(parts);
    const sorted = rows.every((r, i) => Number.isFinite(Number(r.t)) && (i === 0 || Number(rows[i - 1].t) <= Number(r.t)));
    if (!sorted) {
       
      const prev = [];
      rows.forEach((r) => {
        const v = ihoVerdict(ihoEstimate(prev, r), r.play), hit = r.win ? 1 : 0;
        if (r.play) { o.base.n++; o.base.w += hit; }
        if (v === "DOWNGRADE") { o.down.n++; o.down.w += hit; } else if (r.play) { o.shadow.n++; o.shadow.w += hit; }
        if (v === "PROMOTE") { o.up.n++; o.up.w += hit; o.shadow.n++; o.shadow.w += hit; }
        prev.push(r);
      });
      return o;
    }
    const touch = (map, k, t) => {
      let a = map.get(k);
      if (!a) { a = { s: 0, z: 0, n: 0, wins: 0, t }; map.set(k, a); return a; }
      if (t > a.t) {
        const decay = Math.pow(0.5, (t - a.t) / hl);
        a.s *= decay; a.z *= decay; a.t = t;
      }
      return a;
    };
    const add = (map, k, r, t) => {
      const a = touch(map, k, t); a.z += 1; if (r.win) { a.s += 1; a.wins++; } a.n++;
    };
    const stat = (a) => [a.s, a.z, a.n, a.wins];
    let i = 0;
    while (i < rows.length) {
      const t = Number(rows[i].t); let j = i + 1;
      while (j < rows.length && Number(rows[j].t) === t) j++;
      for (let q = i; q < j; q++) {
        const r = rows[q], fam = r.fam, grp = r.grp, league = r.league, mk = r.mk;
        const lv = {
          g: stat(touch(maps.g, "*", t)),
          f: stat(touch(maps.f, key([fam]), t)),
          gr: stat(touch(maps.gr, key([fam, grp]), t)),
          l: stat(touch(maps.l, key([fam, grp, league]), t)),
          c: stat(touch(maps.c, key([fam, grp, league, mk]), t)),
        };
        let p = lv.g[1] ? lv.g[0] / lv.g[1] : 0.5;
        ["f", "gr", "l", "c"].forEach((k) => { p = (lv[k][0] + K * p) / (lv[k][1] + K); });
        const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1)), be = window.IH_MIN_WIN_RATE;
        const e = { p, ne: lv.c[1], n: lv.c[2], w: lv.c[3], sd,
          pGood: 1 - ihoCdf((be - p) / sd), pBad: ihoCdf((be - p) / sd),
          clearsLow: p - 0.84 * sd > be };
        const v = ihoVerdict(e, r.play), hit = r.win ? 1 : 0;
        if (r.play) { o.base.n++; o.base.w += hit; }
        if (v === "DOWNGRADE") { o.down.n++; o.down.w += hit; } else if (r.play) { o.shadow.n++; o.shadow.w += hit; }
        if (v === "PROMOTE") { o.up.n++; o.up.w += hit; o.shadow.n++; o.shadow.w += hit; }
      }
       
      for (let q = i; q < j; q++) {
        const r = rows[q], fam = r.fam, grp = r.grp, league = r.league, mk = r.mk;
        add(maps.g, "*", r, t);
        add(maps.f, key([fam]), r, t);
        add(maps.gr, key([fam, grp]), r, t);
        add(maps.l, key([fam, grp, league]), r, t);
        add(maps.c, key([fam, grp, league, mk]), r, t);
      }
      i = j;
    }
    return o;
  }
  function ihoCells(rows) {
    const m = new Map();
    rows.forEach((r) => {
const k = JSON.stringify([ r.league, r.mk ]), c = m.get(k) || {
league: r.league, mk: r.mk, fam: r.fam, grp: r.grp, n: 0, w: 0 }; c.n++; if (r.win) c.w++; m.set(k, c); });
    return Array.from(m.values());
  }
  function ihoBinomP(w, n, p) {
    const lf = [0]; for (let i = 1; i <= n; i++) lf[i] = lf[i - 1] + Math.log(i);
    let s = 0; for (let k = w; k <= n; k++) s += Math.exp(lf[n] - lf[k] - lf[n - k] + k * Math.log(p) + (n - k) * Math.log(1 - p));
    return Math.min(1, s);
  }
   
  function ihoFdr(cells) {
    const ps = cells.filter((c) => c.n >= IHO.MIN_CELL).map((c) => ihoBinomP(c.w, c.n, window.IH_MIN_WIN_RATE)).sort((a, b) => a - b);
    let pass = 0; ps.forEach((p, i) => { if (p <= IHO.FDR_Q * (i + 1) / ps.length) pass = i + 1; });
    return { tested: ps.length, pass };
  }
   
