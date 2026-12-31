/* PART of index.html. Inside ihDurableInstall, piece 2 of 2. */
function restoreFromInput(input) {
    var f = input && input.files && input.files[0]; if (!f) return;

    if (input.files.length > 1 || /part\d+-of-\d+/i.test(f.name || "")) {
      var files = Array.prototype.slice.call(input.files).sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
      var okN = 0, idx = 0;
      var next = function () {
        if (idx >= files.length) { Promise.all([drainMainLedger(120000), flushDirty()]).then(function (r) { return flushLedger(); }).then(function () { alert("Restore finished: " + okN + " of " + files.length + " files imported. The app will reload."); try { location.reload(); } catch (_e) {} }); return; }
        var cur = files[idx++], r2 = new FileReader();
        r2.onerror = function () { next(); };
        r2.onload = function () {
          var data = null; try { data = JSON.parse(String(r2.result || "{}")); } catch (_e) {}
          if (!data || data.format !== "IH_AUTONOMOUS_LEARNER_BACKUP" || !window.ihALImportFile) { next(); return; }
          var t0 = Date.now(), want = (data.batches || []).map(function (b) { return b && b.id; }).filter(Boolean);
          window.ihALImportFile({ files: [new Blob([JSON.stringify(data)], { type: "application/json" })], value: "" });
          data = null;
          var poll = setInterval(function () {
            var gg = window.ihALGetState && window.ihALGetState(), have = new Set((gg && gg.batches || []).map(function (b) { return b && b.id; })), all = want.every(function (id) { return have.has(id); });
            if (all || Date.now() - t0 > 120000) { clearInterval(poll); if (all) okN++; setTimeout(next, 300); }
          }, 400);
        };
        r2.readAsText(cur);
      };
      if (!confirm("Restore " + files.length + " learner backup file(s)? Existing runs are kept; duplicates are skipped.")) { try { input.value = ""; } catch (_e) {} return; }
      hydrate().then(function () { return (window.ihALInit ? window.ihALInit() : null); }).then(next, next);
      return;
    }
    var rd = new FileReader();
    rd.onerror = function () { alert("Could not read that backup file."); };
    rd.onload = function () {
      var data = null; try { data = JSON.parse(String(rd.result || "{}")); } catch (_e) {}
      try { input.value = ""; } catch (_e) {}
      if (!data) { alert("That file is not valid JSON."); return; }
      if (data.format === "IH_AUTONOMOUS_LEARNER_BACKUP") { if (window.ihALImportFile) window.ihALImportFile({ files: [f], value: "" }); return; }
      if (data.format !== "IH_FULL_BACKUP_V1") { alert("This is not a valid Ice Hockey engine backup file."); return; }
var broken = brokenPart(data);
if (broken) {
alert("This backup file is damaged (" + broken + "). Nothing was changed.");
return;
}
var nLs = Object.keys(data.ls || {}).length, nLed = (data.ledger && data.ledger.batches || []).length;
      if (!confirm("Restore backup from " + (data.exportedAt || "unknown date") + "?\n" + nLs + " saved items, " + nLed + " learner runs. Team memory and learner runs are merged; saved items are replaced by the backup's copy. Your settings go back to that date. Items that are not in this file stay.")) { try { input.value = ""; } catch (_e) {} return; }
      var fails = 0, failed = [];
Object.keys(data.ls || {}).forEach(function (k) { if (skipKey(k) || NEVER_IN_FILE.test(k) || OTHER_ENGINE.test(k)) return; if (typeof data.ls[k] !== "string") failed.push(k + " (not text, refused)");
if (typeof data.ls[k] !== "string") { fails++; return; } try { ls.setItem(k, data.ls[k]);
} catch (_e) {
failed.push(k + (hasOwn.call(overflow, k) ? "" : " (not kept)"));
fails++; } });
      hydrate().then(function () {
        Object.keys(data.big || {}).forEach(function (k) {
          if (!BIG[k]) return;
          var merged = mergeStores([parse(data.big[k]), parse(getBig(k))]);
           
          bigMem[k] = JSON.stringify(merged); if (k === "IH_TEAM_RESULTS_V1") st.bigGames = Object.keys(merged.games).length; else if (k === "IH_PERIOD_STORE_V1") st.bigPeriodGames = Object.keys(merged.games).length; writeBigIdb(k); writeBigLs(k);
        });
        /* Design: the running app would write its own older copy over these two at the reload; the restored Auto Parlay copy is marked as the newest. */
        ["IH_OMEGA_STATE_V1", "IH_AUTOPARLAY_V1"].forEach(function (k) {
          var o = parse(data.ls && data.ls[k]); if (!o) return;
          if (k === "IH_AUTOPARLAY_V1") o.savedAt = now();
          try {
ls.setItem(k, JSON.stringify(o)); } catch (_e) { if (typeof trackerDebug === "function") trackerDebug("swallowed: backupRestoreWrite", { error: String(_e && _e.message || _e).slice(0, 200) }); }
        });
        var p = Promise.resolve();
        if ((nLed || Object.keys(data.ledger && data.ledger.learner || {}).length) && window.ihALImportFile) {
          var blob = new Blob([JSON.stringify({ format: "IH_AUTONOMOUS_LEARNER_BACKUP", batches: data.ledger.batches || [], learner: data.ledger.learner || {} })], { type: "application/json" });
          p = Promise.resolve(window.ihALImportFile({ files: [blob], value: "" }));
        }
        return p.then(function () { return trackerBack(data.tracker); }).then(function () { return importIdbStores(data.idb); });
      }).then(function () { return flushDirty(); }).then(function () {
        drainMainLedger(120000).then(function () { return flushLedger(); }).then(function () { alert("Backup restored" + (fails ? " (" + fails + (fails === 1 ? " item" : " items") + " not restored into browser storage: " + failed.join(", ") + ")" : "") + ". The app will reload."); try { location.reload(); } catch (_e) {} });
      });
    };
    rd.readAsText(f);
  }

   
