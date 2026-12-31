/* PART of index.html. Inside , piece 4 of 4. */


  function evaluatePromotion(c) {
    c = c || {};
    var why = [];
    var hardOk = c.hardGatesOk !== false;
    if (!hardOk) return { status: PROMOTION.REJECTED, reasons: ["a hard safety gate failed: " + (c.hardGateFailure || "unspecified")] };
    var from = c.current || PROMOTION.RESEARCH;
    if (from === PROMOTION.REJECTED || from === PROMOTION.ROLLED_BACK) return { status: from, reasons: ["terminal state; a new candidate must start in RESEARCH"] };
    var forecastOk = c.forecast === "VALIDATED" || c.forecast === "NOT_APPLICABLE";
    var calibrationOk = c.calibrationNotWorse !== false;
    var bettingOk = c.betting === "VALIDATED" || c.betting === "NOT_APPLICABLE";
    var operationalOk = c.operationalOk !== false;
    if (from === PROMOTION.RESEARCH || from === PROMOTION.PROMISING) {
      if (c.forecast === "REJECTED" || c.betting === "REJECTED") return { status: PROMOTION.REJECTED, reasons: ["evidence contradicted the candidate"] };
      if (forecastOk && calibrationOk && bettingOk && operationalOk) return { status: PROMOTION.VALIDATED, reasons: ["forecast, calibration, betting and operational checks passed on unseen data"] };
      if (c.forecast === "PROMISING" || c.betting === "PROMISING") return { status: PROMOTION.PROMISING, reasons: ["early improvement; not yet proven on unseen data"] };
      return { status: from, reasons: ["insufficient evidence"] };
    }
    if (from === PROMOTION.VALIDATED) {
      if (c.authorizedForCanary === true) return { status: PROMOTION.CANARY, reasons: ["validated; limited forward canary authorized"] };
      return { status: PROMOTION.VALIDATED, reasons: ["awaiting canary authorization"] };
    }
    if (from === PROMOTION.CANARY) {
      var cm = c.canary || {};
      if (cm.verdict === "ROLLBACK") return { status: PROMOTION.ROLLED_BACK, reasons: ["forward canary deteriorated: " + (cm.reason || "")] };
      if (cm.verdict === "PASS" && c.authorizedForChampion === true) return { status: PROMOTION.CHAMPION, reasons: ["canary passed on fresh forward games"] };
      return { status: PROMOTION.CANARY, reasons: ["canary still collecting forward evidence"] };
    }
    if (from === PROMOTION.CHAMPION) {
      var mon = c.monitor || {};
      if (mon.verdict === "ROLLBACK") return { status: PROMOTION.ROLLED_BACK, reasons: ["champion monitoring deteriorated: " + (mon.reason || "")] };
      return { status: PROMOTION.CHAMPION, reasons: ["monitoring healthy"] };
    }
    return { status: from, reasons: why };
  }

  function canaryMonitor(perEventDiffs, opts) {
    opts = opts || {};
    var minN = opts.minEvents || 40;
    var bs = clusteredBootstrap(perEventDiffs, { seed: opts.seed || "canary" });
    if (bs.n < minN) return { verdict: "COLLECTING", n: bs.n, need: minN };
    if (bs.lo > 0) return { verdict: "ROLLBACK", n: bs.n, mean: round(bs.mean, 3), ci: [round(bs.lo, 3), round(bs.hi, 3)], reason: "candidate significantly worse than the prior champion on fresh games" };
    if (bs.mean <= 0) return { verdict: "PASS", n: bs.n, mean: round(bs.mean, 3), ci: [round(bs.lo, 3), round(bs.hi, 3)] };
    return { verdict: "WATCH", n: bs.n, mean: round(bs.mean, 3), ci: [round(bs.lo, 3), round(bs.hi, 3)] };
  }


