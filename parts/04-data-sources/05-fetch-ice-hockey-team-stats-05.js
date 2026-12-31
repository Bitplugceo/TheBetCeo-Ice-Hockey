/* PART of index.html. Inside , piece 2 of 2. */
      return { ok: true, partial: partial, teamA: statsA, teamB: statsB, diagnostics: diagnostics };
    } catch (error) {
      setStatusText("❌ " + (error && error.message || String(error)), "err");
      try { engineDebug("Ice hockey fetch failed", { error: error && error.message || String(error), league: meta.name, tournamentId: meta.id, seasonId: meta.seasonId }); } catch (_e) {}
      return { ok: false, error: error && error.message || String(error) };
    } finally {
      if (button) button.disabled = false;
      unlockFetchBtn();
      if (window.__abortSignal === (g_activeFetchController && g_activeFetchController.signal)) window.__abortSignal = null;
    }
  };
  /* END LOCKED INPUT */
  function boot() {
    const select = document.getElementById("leagueSelect");
    if (!select) return;
    loadLeagueOptions();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
