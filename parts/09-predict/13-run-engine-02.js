/* PART of index.html. Inside , piece 4 of 4. */
  function seed(c) {
    if (!c) return;
    if (c.league && c.base && !baseCache.get(c.league)) baseCache.set(c.league, c.base);
    const st = ihAdvStore(); let n = 0;
    Object.keys(c.adv || {}).forEach(function (k) { if (/^\d{1,12}$/.test(k) && !(st[k] && st[k].s)) { st[k] = c.adv[k]; n++; } });
    if (n) ihAdvSave();
  }
  window.iceHockeyModel = { id: MODEL_ID, warm: warm, carry: carry, seed: seed, config: CFG, buildModel: buildModel, runModel: runModel, overUnder: overUnder, pmf: pmf, leagueStatsFromRows: leagueStatsFromRows, advProjection: ihAdvProjection, advLoad: ihAdvLoad };
})();
