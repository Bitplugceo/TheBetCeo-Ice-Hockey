/* PART of index.html. Inside installIHOmega, piece 2 of 12. */
  function labRows() {
    const raw = ownRowsRaw().filter(({ b, m }) => {
      if (!SUP.has(String(m.marketKey || "").toLowerCase())) return false;
      if (!fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(b.capturedAtMs < b.eventDateMs)) return false;
      if (!b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified === false || b.homeAwayReversedWarning) return false;
      if (!histCompetition(b).id) return false;
      if (!fin(m.line) || !fin(m.actualValue) || !(fin(m.baseProjection) || fin(m.projection))) return false;
      if (!fin(m.thresholdUsed) && !fin(m.baseThreshold)) return false;
      if (!m.settledAt || !Number.isFinite(Date.parse(m.settledAt))) return false;
      if (!/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))) return false;
      const g = String(m.gateClass || "");
      return g === "PLAY" || g === "THRESHOLD_BLOCK";
    });
    const rows = latestPerEventMarket(raw).map(({ b, m }) => {
      const mk = String(m.marketKey).toLowerCase();
      const p0 = fin(m.projection) ? Number(m.projection) : Number(m.baseProjection) + (Number(m.appliedCorrection) || 0);
      const thr = fin(m.thresholdUsed) ? Number(m.thresholdUsed) : Number(m.baseThreshold);
      const played = String(m.gateClass) === "PLAY" && String(m.decision || "PLAY").toUpperCase() !== "NO PLAY";
      const baseRes = /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")) ? String(m.result).toUpperCase() : null;
      return { b, m, mk, t: b.eventDateMs, cap: b.capturedAtMs, line: Number(m.line), p0, thr, actual: Number(m.actualValue), played,
        baseRes, teamA: b.teamAName, teamB: b.teamBName, roleA: b.roleA,
        league: b.league, competitionId: String(histCompetition(b).id) };
    });
    rows.sort((a, c) => a.t - c.t);
    return rows;
  }
