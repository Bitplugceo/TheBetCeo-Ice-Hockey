/* PART of index.html. Inside installIHAutonomousLearner, piece 13 of 16. */
  function ihoNull(rows, reps) {
    let seed = 20261101; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const byF = {}; rows.forEach((r, i) => { (byF[r.fam] = byF[r.fam] || []).push(i); });
    let tot = 0;
    for (let i = 0; i < reps; i++) {
      const wins = rows.map((r) => r.win);
      Object.keys(byF).forEach((f) => {
        const ix = byF[f], v = ix.map((j) => wins[j]);
        for (let j = v.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)), t = v[j]; v[j] = v[k]; v[k] = t; }
        ix.forEach((j, q) => { wins[j] = v[q]; });
      });
      tot += ihoFdr(ihoCells(rows.map((r, j) => Object.assign({}, r, { win: wins[j] })))).pass;
    }
    return reps ? tot / reps : 0;
  }
  function ihoWhy(b, m) {
    if (b.eventDateMs == null || b.capturedAtMs == null) return "no kickoff time";
    if (b.capturedAtMs >= b.eventDateMs) return "captured after kickoff";
    if (!b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified === false || b.homeAwayReversedWarning) return "identity/date unverified";
    if (typeof ihALBatchCompetitionId === "function" && !ihALBatchCompetitionId(b)) return "no competition number";
    if (!m.marketKey || !IH_AL_MARKETS.has(String(m.marketKey).toLowerCase())) return "market not learnable";
    if (b.roleA !== "home" && b.roleA !== "away") return "no home/away role";
    return "other reason";
  }
