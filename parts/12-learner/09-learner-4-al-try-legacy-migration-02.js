/* PART of index.html. Inside installIHAutonomousLearner, piece 4 of 16. */
      if (!g_ihAL.legacyShadowScanned && (oldShadow.length > 0 || finalAttempt)) {
        for (let i = 0; i < oldShadow.length; i++) {
          try { if (ihALImportLegacyShadow(oldShadow[i])) importedShadow++; } catch (_e) {}
          if ((i + 1) % 100 === 0) await ihALYieldToBrowser();
        }
        g_ihAL.legacyShadowImported += importedShadow;
        sawShadow = true;
      }
    }
    if (await ihALImportsSaved()) { if (sawTracker) g_ihAL.legacyTrackerScanned = true; if (sawShadow) g_ihAL.legacyShadowScanned = true; }
    const hasTracker = g_ihAL.legacyTrackerScanned;
    const hasShadow = g_ihAL.legacyShadowScanned;
    if (hasTracker && hasShadow) {
      g_ihAL.legacyMigrationStatus = "COMPLETE · " + g_ihAL.legacyTrackerImported + " tracker records, " + g_ihAL.legacyShadowImported + " shadow records imported";
      g_ihAL.lastNotice = "Legacy migration completed before tracker cleanup. Old settled picks and shadow-blocked history are now in the independent learner ledger.";
      ihALSaveMeta(); ihALNotify();
      if (importedTracker + importedShadow > 0) { ihALScheduleTraining(); setTimeout(function () { try { if (window.ihOmegaRefreshFacts) window.ihOmegaRefreshFacts(); } catch (_e) {} }, 1200); }
      return true;
    }
    g_ihAL.legacyMigrationStatus = "WAITING FOR ORIGINAL TRACKER HYDRATION · " + (foundTrackerState ? "tracker scanned" : "tracker not ready");
    ihALSaveMeta(); ihALNotify();
    return false;
  }
  async function ihALForceLegacyMigration() {
     
    g_ihAL.legacyTrackerScanned = false;
    g_ihAL.legacyShadowScanned = false;
    const ok = await ihALTryLegacyMigration(true);
    g_ihAL.lastNotice = "Legacy import check finished. Imported tracker: " + g_ihAL.legacyTrackerImported + "; old shadow log: " + g_ihAL.legacyShadowImported + ". Records without pre-game identity/time remain history-only.";
    ihALSaveMeta(); ihALNotify();
    return ok;
  }
  function ihALScheduleLegacyMigration() {
     
    [1800, 5500, 12000, 25000].forEach((delay, idx) => setTimeout(() => {
      ihALTryLegacyMigration(idx === 3).catch((e) => {
        g_ihAL.legacyMigrationStatus = "IMPORT WARNING · " + String(e && e.message || e).slice(0, 180);
        ihALSaveMeta(); ihALNotify();
      });
    }, delay));
  }

  function ihALReadInputNames(meta) {
    const a = document.getElementById("teamAName")?.value || meta?.teamAName || meta?.homeTeam || "";
    const b = document.getElementById("teamBName")?.value || meta?.teamBName || meta?.awayTeam || "";
    return { teamAName: String(a).trim(), teamBName: String(b).trim() };
  }
  function ihALInferSide(p, teamAName, teamBName, roleA) {
    const mk = String(p && p.marketKey || "").toLowerCase();
    const currentPick = String(p && (p.pick || p.displayPick || p.bufferedPickText) || "").trim();
    const currentIsPlay = currentPick && !/^NO PLAY$|^NAN$|^—$/.test(currentPick.toUpperCase());
    const sourceText = currentIsPlay ? currentPick : (p && (p.blockedPick || currentPick) || "");
    const text = String(sourceText).trim().toUpperCase().replace(/^LEAN\s+/, "");
    if (/\bOVER\b/.test(text) || text.startsWith("OVER")) return "OVER";
    if (/\bUNDER\b/.test(text) || text.startsWith("UNDER")) return "UNDER";
    if (mk === "winner" || mk === "handicap") {
       
      if (text.startsWith("TEAM A")) return "TEAM_A";
      if (text.startsWith("TEAM B")) return "TEAM_B";
      if (text.startsWith("HOME")) return roleA === "home" ? "TEAM_A" : roleA === "away" ? "TEAM_B" : null;
      if (text.startsWith("AWAY")) return roleA === "away" ? "TEAM_A" : roleA === "home" ? "TEAM_B" : null;
      const na = ihALNormalizeName(teamAName), nb = ihALNormalizeName(teamBName), pt = ihALNormalizeName(text);
      if (na && (pt === na || pt.startsWith(na + " ") || na.startsWith(pt + " "))) return "TEAM_A";
      if (nb && (pt === nb || pt.startsWith(nb + " ") || nb.startsWith(pt + " "))) return "TEAM_B";
      const e = ihALNum(p && p.edge);
      if (roleA && roleA !== "unknown" && e != null && e !== 0) return e > 0 ? "TEAM_A" : "TEAM_B";
      return null;
    }
    const side = typeof getPickSideFromText === "function" ? getPickSideFromText(text) : "";
    if (side === "over") return "OVER";
    if (side === "under") return "UNDER";
    const edge = ihALNum(p && (p.edge != null ? p.edge : p.rawEdge));
    if (edge != null && edge !== 0 && (IH_AL_TOTAL_MARKETS.has(mk) || IH_AL_TEAM_MARKETS.has(mk))) return edge > 0 ? "OVER" : "UNDER";
    return null;
  }
  function ihALReason(p) {
    return String(p && (p.noPlayReason || p.note || p.whyPick || p.reason || p.gateReason || p.blockReason) || "").slice(0, 500);
  }
  function ihALGateClass(p, side, line, edge) {
    const pick = String(p && (p.pick || p.displayPick || "") || "").trim().toUpperCase();
    const reason = ihALReason(p).toLowerCase();
    const dataSuspect = !!(p && (p.dataErrorSuspect || p.marketIntegrity?.dataErrorSuspect));
    const hasLine = line != null || String(p && p.marketKey || "").toLowerCase() === "winner";
    const hardFlag = dataSuspect || /implausible|data error|missing\/invalid|invalid market|no projection|probability unavailable|integrity|contradiction|feed failed|period format|not eligible|not supported|insufficient data|injur(?:y|ies)|volatility|blowout|line unavailable|unverified|market disabled|not allowed|safety|lock restricted|stale|unsupported|price gate/.test(reason);
    if (!hasLine || edge == null || !side) return "INPUT_OR_SIDE_MISSING";
    if (/margin\s*check/i.test(reason) || !!(p && p.marginConsistencyBlocked)) return "MARGIN_BLOCK";
    if (pick && pick !== "NO PLAY" && pick !== "NAN" && pick !== "—") return "PLAY";
    if (/^probability unavailable/.test(reason)) return "SAFETY_OR_DATA_BLOCK";
    if (/grade|confidence/.test(reason)) return "GRADE_BLOCK";
    if (/\bform\b|form_fail|h2h|head.?to.?head/.test(reason)) return "FORM_H2H_BLOCK";
    if (hardFlag) return "SAFETY_OR_DATA_BLOCK";
    if (/edge|threshold|below required|did not clear|absolute margin|edge[_ -]?(low|below)|minimum edge/.test(reason)) return "THRESHOLD_BLOCK";
    const usedThreshold = ihALNum(p && (p.effectiveThreshold != null ? p.effectiveThreshold : p.baseThreshold));
    if (hasLine && side && edge != null && usedThreshold != null && usedThreshold > 0 && Math.abs(edge) + 1e-9 < usedThreshold) return "THRESHOLD_BLOCK";
    return "OTHER_NO_PLAY";
  }
