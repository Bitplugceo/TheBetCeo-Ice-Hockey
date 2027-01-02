/* PART of index.html. Inside ihEdgeLab2Module, piece 2 of 2. */
  function afterTools(body) {
    function on(id, fn) { var el = body.querySelector("#" + id); if (el) el.onclick = fn; }
    function msg(t) { var m = body.querySelector("#tlMsg"); if (m) m.textContent = t; }
    on("tlSync", function () { syncNow(); });
    on("tlBackup", async function () { msg(await exportBackup()); });
    on("tlPicks", async function () { msg(await exportPicksCsv()); });
    on("tlLedger", async function () { msg(await exportLedgerCsv()); });
    on("tlRestore", function () { pickBackupFile(async function (t) { try { msg(await restoreFrom(t)); } catch (e) { msg("Restore failed: " + (e && e.message || e)); } }); });
    ["ntAlerts:alerts", "ntSettled:settled", "ntPause:pause"].forEach(function (x) { var p = x.split(":"), el = body.querySelector("#" + p[0]); if (el) el.onchange = function () { var s = loadS(); s.notify[p[1]] = el.checked; saveS(s); }; });
    on("ntEnable", async function () {
      if (notifPerm() === "granted") { var ok = await notify("test", "🏒 Ice Hockey", "Notifications are working.", "test"); var b = body.querySelector("#ntEnable"); if (b) b.textContent = ok ? "Sent ✓" : "Could not send"; return; }
      try { if (typeof Notification !== "undefined") await Notification.requestPermission(); } catch (e) {}
      EL.refresh();
    });
  }
  EL.registerTab("lines", "Lines", renderLines, function (body) { var b = body.querySelector("#elLineNow"); if (b) b.onclick = async function () { b.disabled = true; b.textContent = "Checking…"; await lineWatchTick(true); EL.refresh(); }; });
  EL.registerTab("dq", "Quality", renderQuality);
  EL.registerTab("tools", "Tools", renderTools, afterTools);
  EL.dq = { dq: dq, dqOfPick: dqOfPick };
  EL.sync = { fingerprint: fingerprint, now: syncNow };
  EL._pure2 = { dq: dq, fingerprint: fingerprint, toCsv: toCsv, fnv: fnv };
  function init() {
    wrap("pushTrackerStateToServer", function (r, e) { if (e) { sync.lastErr = String(e.message || e).slice(0, 100); } else if (r && r.ok === false) { sync.lastErr = "push rejected"; } else { sync.lastPush = Date.now(); } });
    wrap("hydrateTrackedPicks", function (r, e) { if (e) sync.lastErr = String(e.message || e).slice(0, 100); else if (typeof g_ihHydrateMiss !== "undefined" && g_ihHydrateMiss) sync.lastErr = "the server did not answer"; else { sync.lastPull = Date.now(); sync.lastErr = ""; } });
    setTimeout(function () { try { refreshScopes(); } catch (e) {} }, 15000);
    setInterval(function () { if (!document.hidden && (!window.ihBgOk || window.ihBgOk())) { try { EL.scopes(false); } catch (e) {} } }, 300000);
    setInterval(function () { settledWatch(); }, 30000);
    setTimeout(settledWatch, 5000);
    setTimeout(function () { if (!window.ihBgOk || window.ihBgOk()) lineWatchTick(false); }, 45000);
    setInterval(function () { if (!window.ihBgOk || window.ihBgOk()) lineWatchTick(false); }, 4 * 60000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) setTimeout(function () { if (!window.ihBgOk || window.ihBgOk()) lineWatchTick(false); }, 15000); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
