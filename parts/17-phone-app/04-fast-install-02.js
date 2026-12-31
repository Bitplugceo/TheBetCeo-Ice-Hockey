/* PART of index.html. */
      var j = r.ok ? await r.json() : null; snap = j && j.ok && j.rows ? j.rows[k] || null : null;
    } catch (_e) { snap = null; }
    seen[k] = { at: Date.now(), snap: snap }; return snap;
  }
  function tryApplyForSelectedFixture() {
    try {
      if (window.IH_SHADOW === true) {
        var vs = window.__ihFastVerifySnap; if (!vs) return null; window.__ihFastVerifySnap = null;
        return apply(vs) ? Promise.resolve({ ok: true, fast: true, verifying: true }) : null;
      }
      var o = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
      if (!o || !o.value) return null;
      var gen = window.__ihMatchGen;
      return (async function () {
        var snap = await fetchSnap(o.value);
        if (gen !== window.__ihMatchGen) return { ok: false, stale: true };
        if (usable(snap, o) && apply(snap)) {
          try { setStatusHTML(""); } catch (_s) {}
          try { engineDebug("Fast predict: stats saved by the automatic run", { eventId: snap.id, savedAt: new Date(snap.at).toISOString(), nA: snap.nA, nB: snap.nB }); } catch (_d) {}
          return { ok: true, fast: true, snapshotAt: snap.at, snap: snap };
        }
        return withErrorBoundary(fetchMatchData, "fetchESPN_pickFixture")();
      })();
    } catch (_e) { return null; }
  }
  function savedPicks(picks) {
    return (Array.isArray(picks) ? picks : []).filter(function (p) { return p && p.marketKey && p.marketKey !== "winner_total" && p.line != null && isFinite(Number(p.line)); }).map(function (p) {
      var play = !!p.confidence && p.trackable !== false && p.pick !== "NO PLAY", h = (p.meetingsForm || p.lastFive) && (p.meetingsForm || p.lastFive).h2h && (p.meetingsForm || p.lastFive).h2h.status;
      return { k: String(p.marketKey), n: String(p.name || ""), pick: String(play ? p.displayPick || p.pick : "NO PLAY"), line: Number(p.line), rc: p.reach || null, dq: p.dq || null, ml: Number(p.midLine != null ? p.midLine : p.line), s: String(p.side || ""), g: p.confidence || null, prob: p.winProbability, pu: p.pushProbability, pd: PriceRule.price(p.paid) || undefined, edge: p.edge, proj: p.proj != null ? p.proj : p.projection, play: play, th: Number(p.effectiveThreshold) > 0 ? Number(p.effectiveThreshold) : null, lk: p.isLock === true, h: h || null, why: play ? null : String(p.noPlayReason || "").slice(0, 160) || null };
    });
  }
  /* made by the formula that plays now? */
  function current(s) { return !!s && s.f === IHFormula.ID; }
  window.ihFastRepredict = { current: current, savedPicks: savedPicks, VERSION: VERSION, MAX_AGE_MS: MAX_AGE_MS, capture: capture, apply: apply, usable: usable, signature: signature, tryApplyForSelectedFixture: tryApplyForSelectedFixture };
})();
