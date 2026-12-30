/* PART of index.html. */
 

 

 
function hideTrackerDeleteConfirm(result) {
  const overlay = document.getElementById("trackerDeleteConfirm");
   
  if (overlay) {
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
  }
  g_trackerIgnoreBackdropUntil = Date.now() + 700;
  const resolver = g_trackerDeleteConfirmResolver;
  g_trackerDeleteConfirmResolver = null;
  if (typeof resolver === "function") resolver(!!result);
}
 
function showTrackerDeleteConfirm(pickName, matchName) {
   
  return new Promise((resolve) => {
    const overlay = document.getElementById("trackerDeleteConfirm");
    const textEl = document.getElementById("trackerDeleteConfirmText");
    const msg = `Are you sure you want to permanently delete "${pickName}" for ${matchName}?`;
     
    if (!overlay || !textEl) {
      const ok = window.confirm(msg);
      g_trackerIgnoreBackdropUntil = Date.now() + 700;
      resolve(ok);
      return;
    }
     
    if (typeof g_trackerDeleteConfirmResolver === "function") {
      g_trackerDeleteConfirmResolver(false);
    }
    g_trackerDeleteConfirmResolver = resolve;
    textEl.textContent = msg;
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    g_trackerIgnoreBackdropUntil = Date.now() + 86400000;
  });
}
 
function applyTrackedPickDeletion(signature) {
   
  const pools = [
    AppState.tracker.state.activePicks,
    AppState.tracker.state.archivedPicks];
  let pick = null;
   
  for (const arr of pools) {
    if (!Array.isArray(arr)) continue;
    pick = arr.find((p) => collectTrackedPickKeys(p).includes(signature));
    if (pick) break;
  }
  const keys = collectTrackedPickKeys(pick, signature);
  lockDeletedPickKeys(keys);
  ihTk3QueueDelete(pick, keys);
  const deleted = AppState.tracker.state.deletedSignatures || [];
   
  AppState.tracker.state.activePicks = (AppState.tracker.state.activePicks || []).filter(
    (p) => !isPickDeleted(p, deleted),
  );
   
  AppState.tracker.state.archivedPicks = (AppState.tracker.state.archivedPicks || []).filter(
    (p) => !isPickDeleted(p, deleted),
  );
  AppState.tracker.state.updatedAt = new Date().toISOString();
  rebuildTrackerStats();
  return { pick, keys };
}
 
async function deleteTrackedPickBySignature(signature) {
  if (!signature) return false;
   
  const pools = [
    AppState.tracker.state.activePicks,
    AppState.tracker.state.archivedPicks];
  let pick = null;
   
  for (const arr of pools) {
    if (!Array.isArray(arr)) continue;
    pick = arr.find((p) => collectTrackedPickKeys(p).includes(signature));
    if (pick) break;
  }
  if (!pick) return false;
  const pickName = pick.predictionText || "this prediction";
  const matchName = `${pick.homeTeam && pick.homeTeam !== "—" && pick.homeTeam !== "NaN" ? pick.homeTeam : "A"} vs ${pick.awayTeam && pick.awayTeam !== "—" && pick.awayTeam !== "NaN" ? pick.awayTeam : "B"}`;
  const ok = await showTrackerDeleteConfirm(pickName, matchName);
  if (!ok) return false;
  g_trackerDeleteInFlight = true;
   
  try {
    applyTrackedPickDeletion(signature);
    if (typeof renderTrackedPicks === "function") renderTrackedPicks();
    await forceTrackerSaveNow();
    if (typeof renderTrackedPicks === "function") renderTrackedPicks();
    trackerDebug("tracked pick deleted permanently", { signature, pickName, matchName });
    return true;
  } catch (err) {
    console.error("[IH Engine] deleteTrackedPickBySignature failed", err);
    return false;
  } finally {
    g_trackerDeleteInFlight = false;
  }
}
 
/* the name of a pick inside a button: half letters are packed, an apostrophe too; what can not be read back is used as it is */
function ihSigEncode(s) { return encodeURIComponent(String(s == null ? "" : s).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, m => "\uE000" + m.charCodeAt(0).toString(16) + "\uE001")).replace(/'/g, "%27"); }
function ihSigDecode(s) { try { return decodeURIComponent(String(s || "")).replace(/\uE000(d[89a-f][0-9a-f]{2})\uE001/g, (_m, h) => String.fromCharCode(parseInt(h, 16))); } catch (_e) { return String(s || ""); } }
function handleTrackedPicksActionClick(event) {
  const target = event?.target;
  if (!target) return;
  const deleteBtn = target.closest?.(".tracker-delete-pick-btn");
   
  if (deleteBtn) {
    event.preventDefault();
    event.stopPropagation();
    if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
    const encoded = deleteBtn.getAttribute("data-sig") || "";
    let sig = "";
     
    try {
      sig = encoded ? ihSigDecode(encoded) : "";
    } catch (decodeErr) {
      sig = encoded;
    }
     
    if (sig) {
       
      deleteTrackedPickBySignature(sig).catch((err) => {
        console.error("[IH Engine] delete click failed", err);
      });
    }
    return;
  }
  const dispToggle = target.closest?.(".tracker-disp-toggle");
   
  if (dispToggle) {
    const pid = dispToggle.dataset.pid || "";
    const encodedSettleSig = dispToggle.getAttribute("data-settle-sig") || "";
    let settleSig = "";
     
    try {
      settleSig = encodedSettleSig ? ihSigDecode(encodedSettleSig) : "";
    } catch (_decodeOpenSig) {
      settleSig = encodedSettleSig;
    }
     
    if (pid) {
      window.__ihTrackerOpenSettle = window.__ihTrackerOpenSettle || {};
      if (encodedSettleSig) window.__ihTrackerOpenSettle[encodedSettleSig] = true;
      dispToggle.style.display = "none";
      const actEl = document.getElementById("act-" + pid);
      if (actEl) actEl.style.display = "flex";
    }
    return;
  }
  const customBtn = target.closest?.(".tracker-custom-settle-btn");
   
  if (customBtn) {
    const encoded = customBtn.getAttribute("data-sig") || "";
    const sig = encoded ? ihSigDecode(encoded) : "";
    if (sig) settleTrackedPickManualFull(sig);
    return;
  }
  const settledEdit = target.closest?.(".tracker-settled-edit-btn");
   
  if (settledEdit) {
    const encoded = settledEdit.getAttribute("data-sig") || "";
    const sig = encoded ? ihSigDecode(encoded) : "";
    if (sig) settleTrackedPickManualFull(sig);
    return;
  }
  const btn = target.closest?.(".tracker-settle-btn");
  if (!btn) return;
  const resultStatus = String(btn.getAttribute("data-manual-settle") || "").toLowerCase();
  const encodedSig = String(btn.getAttribute("data-sig") || "");
  const signature = encodedSig ? ihSigDecode(encodedSig) : "";
  if (!signature || !["win", "loss", "push"].includes(resultStatus)) return;
  btn.disabled = true;
   
  const settle = async () => {
    g_manualSettleInFlight = true;
     
    try {

      const ok = await settleTrackedPick(signature, resultStatus);
       
      if (!ok) {
        trackerDebug("manual settle did not apply", { signature, result: resultStatus });
      }
    } finally {
      g_manualSettleInFlight = false;
    }
  };
   
  settle()
    .catch((err) => {
      console.error("[IH Engine] manual settle failed", err);
       
      trackerDebug("manual settle failed", {
        error: String(err?.message || err),
        result: resultStatus,
      });
    })
    .finally(() => {
      btn.disabled = false;
    });
}

 
 

function ihCompetitionNotPlayed(status) {
   
  try {
    var t = (status && typeof status === "object" && status.type) || status || {};
    var name = String(typeof t === "string" ? t : (t.name || t.state || "")).toUpperCase();
    var desc = String(typeof t === "object" ? (t.description || t.shortDetail || "") : "").toUpperCase();
    if (/^(now|wait)$/.test(ihNotPlayedKind(status)) && !/DELAY|INTERRUPT/i.test(name + " " + desc)) return true;
    return /POSTPONED|CANCEL|SUSPEND|ABANDON|FORFEIT|DELAY|WALKOVER/.test(name) || /POSTPONED|CANCEL|SUSPEND|ABANDON|FORFEIT|WALKOVER/.test(desc);
  } catch (_e) { return false; }
}

 
 
 
/* Design: A period of a running game is settled early only when the feed gave the same score of that period in two reads at least a minute apart, or at the first read when a
   later period has goals already and all period scores add up to the total. When the final is there, every early result is worked out again from it and corrected. */
const IH_EARLY_GAP_MS = 60000, IH_EARLY_SOURCES = new Set(["api_period_live", "api_period", "api_line_live"]), g_ihEarlySeen = new Map(), g_ihFinalAsked = new Map();
function ihEarlySure(eventId, marketKey, competition, at) {
  const id = String(eventId || ""), m = /^[pq]([1-3])$/.exec(String(marketKey || "").toLowerCase()), now = Number(at) || Date.now();
  const comps = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
  if (!id || !m || comps.length < 2) return false;
  const upTo = Number(m[1]), num = (v) => (v && typeof v === "object" ? (v.value ?? v.displayValue) : v);
  const sig = ["home", "away"].map((side, i) => { const c = comps.find((x) => x && x.homeAway === side) || comps[i]; return (Array.isArray(c.linescores) ? c.linescores : []).slice(0, upTo).map(num).join(","); }).join("|");
  const _g = ihLiveGame(competition), _r = _g && _g.read(1, upTo);
  if (_r && _r.firm) return true;
  const key = id + ":" + upTo, seen = g_ihEarlySeen.get(key);
  if (!seen || seen.sig !== sig) {
    if (g_ihEarlySeen.size > 600) g_ihEarlySeen.delete(g_ihEarlySeen.keys().next().value);
    g_ihEarlySeen.set(key, { sig, at: now });
    window.Decided.again(now + IH_EARLY_GAP_MS);
    return false;
  }
  return now - seen.at >= IH_EARLY_GAP_MS;
}
function ihLiveGame(competition) {
  const cs = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
  const h = cs.find((c) => c && c.homeAway === "home") || cs[0], a = cs.find((c) => c && c.homeAway === "away") || cs[1];
  if (!h || !a || h === a) return null;
  return window.Decided.game({ part: competition.status && competition.status.period, h: h.linescores || [], a: a.linescores || [], H: h.score, A: a.score, of: 3 });
}
/* Design: the goals that count for a pick in a running game, always the smaller of the two books (total, sum of the periods): null when it can not be said for sure.
   The bets on goals count the three periods only: once overtime is played after a draw, over is true. A period that has ended is judged by isPickPeriodComplete, not here. */
function ihCountNow(pick, competition) {
  if (!pick || !competition || pick.nowOff === true || ihCompetitionNotPlayed(competition.status) || ihIsCompetitionFinalStatus(competition) || !isCompetitionLive(competition.status).live) return null;
  const mk = String(pick.marketKey || "").toLowerCase(), lg = pick.league || "";
  if (getLeagueRegulationPeriods(lg) !== 3 || !getLeagueMarketEligibility(lg, mk).playable || !ihCompetitionMatchesTrackedPick(pick, competition)) return null;
  const g = ihLiveGame(competition), part = Number(competition.status && competition.status.period) || 0;
  if (!g) return null;
  const whole = /^(ft|team_a|team_b)$/.test(mk), q = /^[pq]1(_team_[ab])?$/.test(mk);
  const r = whole ? (part > 3 ? g.read(1, 3) : g.total()) : q ? g.read(1, 1) : null;
  if (!r) return null;
  const over = whole && part > 3 && g.extra(), team = /team_([ab])$/.exec(mk);
  const cs = competition.competitors, h = cs.find((c) => c && c.homeAway === "home") || cs[0], a = cs.find((c) => c && c.homeAway === "away") || cs[1];
  /* which side is Team A: the same reading as for the final, by number, else by both names (this feed has no number beside the score) */
  const now = { competitors: [Object.assign({}, h, { homeAway: "home", score: r.h }), Object.assign({}, a, { homeAway: "away", score: r.a })] }, as = (o) => ihPeriodScorelineForPick(Object.assign({}, pick, { marketKey: "handicap" }, o), now);
  const sl = as({}) || as({ homeId: "", teamAId: "" });
  if (team && !sl) return null;
  return { n: team ? (team[1] === "a" ? sl.a : sl.b) : r.n, over, firm: over && r.firm, text: sl ? sl.text : "" };
}
function ihTotalSide(pick) {
  const s = String(pick && pick.side != null ? pick.side : "").toUpperCase();
  if (/NO[_ ]?PLAY/.test(s)) return "";
  const t = /OVER|UNDER/.test(s) ? s : typeof getPickSideFromText === "function" ? String(getPickSideFromText(pick.predictionText || pick.pick || "") || "").toUpperCase() : "";
  return /OVER/.test(t) === /UNDER/.test(t) ? "" : /OVER/.test(t) ? "OVER" : "UNDER";
}
/* Design: the line of a running game was passed, or the three periods are over because overtime is played. The score at that moment is only shown ("so far"), never learned from: the
   real number comes with the final. */
function ihSettleDecided(pick, competition) {
  const c = ihCountNow(pick, competition), key = [pick.eventId, pick.marketKey, pick.line, ihTotalSide(pick)].join("|"), D = window.Decided;
  const st = c ? D.grade(ihTotalSide(pick), pick.line, c.n, c.over) : "";
  if (!st) { if (c) D.forget(key); return false; }
  if (!c.firm && !D.sure(key, c.n > Number(pick.line) ? "past" : "over " + c.text + " " + c.n, c.n)) return false;
  if (!applyAutoSettleStatus(pick, st, c.over ? "api_period_live" : "api_line_live")) return false;
  pick.engineResultStatus = st;
  if (c.over) pick.actualScore = c.text || c.n; else pick.soFar = (c.text ? c.text : String(c.n)) + " so far";
  return true;
}
