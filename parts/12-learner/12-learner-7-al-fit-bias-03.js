/* PART of index.html. Inside installIHAutonomousLearner, piece 7 of 16. */
  function ihALAdvTrainAll(tests) {
    g_ihAL.advModels = g_ihAL.advModels && typeof g_ihAL.advModels === "object" ? g_ihAL.advModels : {};
    const now = Date.now();
    IH_AL_ADV_MARKETS.forEach((mk) => {
      const kept = g_ihAL.advModels[mk] || null, m = kept && kept.enabled && kept.formula !== IHFormula.ID ? null : kept, cur = m && m.enabled ? Number(m.w) || 0 : 0;
      if (m && m.enabled) {
        const fresh = ihALAdvRows(mk).filter((r) => r.t > Number(m.sinceMs || 0));
        if (fresh.length >= 40) {
          const ci = ihALBootCi(ihALAdvGain(fresh, m.w, 0), 500);
          m.monitor = { n: fresh.length, gain: ci.mean, ciLow: ci.low, ciHigh: ci.high, at: ihALNowIso() };
          if (ci.high < 0) {
            g_ihAL.advModels[mk] = { enabled: false, w: 0, rolledBackAt: now, cooldownUntil: now + IH_AL_ADV_COOLDOWN_MS, previous: m.w, monitor: m.monitor };
            g_ihAL.changes.push({ id: "ADV-RB-" + now.toString(36) + "-" + mk, at: ihALNowIso(), type: "ADVANCED_STATS_ROLLBACK", scope: mk, oldValue: { w: m.w }, newValue: { w: 0 }, evidence: m.monitor, reason: "The special-teams blend made " + mk + " projections worse on " + fresh.length + " games settled since it went live; switched off for 7 days." });
            tests["advanced:" + mk] = { status: "ROLLED_BACK", marketKey: mk, monitor: m.monitor };
            return;
          }
        }
      }
      const r = ihALAdvValidate(mk, cur);
      tests["advanced:" + mk] = r;
      if (r.status !== "PROVEN") return;
      if (m && !m.enabled && Number(m.cooldownUntil) > now) { r.note = "proven again but still in its 7-day cool-down after a rollback"; return; }
      if (m && m.enabled && Number(m.w) === Number(r.w)) return;
      g_ihAL.advModels[mk] = { enabled: true, formula: IHFormula.ID, w: Number(r.w), sinceMs: now, validatedAt: ihALNowIso(), evidence: { n: r.n, valN: r.valN, valGain: r.valGain, ciLow: r.ciLow, ciHigh: r.ciHigh, fwdN: r.fwdN, fwdGain: r.fwdGain } };
      g_ihAL.changes.push({ id: "ADV-" + now.toString(36) + "-" + mk, at: ihALNowIso(), type: "ADVANCED_STATS_VALIDATED", scope: mk, oldValue: { w: cur }, newValue: { w: Number(r.w) }, evidence: g_ihAL.advModels[mk].evidence, reason: "Special-teams stats (power plays, power-play goals, penalties) now blended into " + mk + " projections. " + r.reason, rollbackAvailable: true });
    });
  }
  function ihALBuildSampleFromPick(p, league, meta) {
    const mk = String(p && p.marketKey || "").toLowerCase();
    return {
      marketKey: mk, league: String(p && p.league || league || "unknown"),
      teamAName: String(p && (p.teamAName || p.teamA || p.team_a) || meta?.teamAName || document.getElementById("teamAName")?.value || ""),
      teamBName: String(p && (p.teamBName || p.teamB || p.team_b) || meta?.teamBName || document.getElementById("teamBName")?.value || ""),
      roleA: (function () { try { return typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "unknown"; } catch (_e) { return "unknown"; } })()
    };
  }
