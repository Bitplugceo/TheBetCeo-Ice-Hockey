/* PART of index.html. Inside ihDurableInstall, piece 2 of 2. */

   
  function fmt(t) { return t ? new Date(t).toLocaleString() : "never"; }
  function panelHtml(esc) {
    esc = esc || function (s) { return String(s); };
    var last = st.lastBackup || Number(lsGet("IH_DUR_LAST_BACKUP")) || 0;
    var row = function (a, b) { return '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>"; };
    var h = row("Durable copy (IndexedDB)", st.idbOk ? "ON · " + st.bigGames + " team games · " + st.bigPeriodGames + " period games · " + st.lsKeysMirrored + " saved items" : '<b style="color:#f59e0b">unavailable</b>');
    h += row("Ledger mirror", st.idbOk ? st.ledgerMirror + " runs" + (st.ledgerRecovered ? " · recovered " + st.ledgerRecovered : "") : "NaN");
    h += row("Browser protection", st.persisted === true ? "Granted" : st.persisted === false ? "Not granted" : "Checking…");
    h += row("Last backup", esc(fmt(last)));
    if (st.restored.length) h += row("Recovered at start", st.restored.length + " items");
    if (st.error) h += '<div class="muted">' + esc(st.error) + "</div>";
    h += '<div style="margin-top:8px"><button type="button" onclick="window.ihDurable.backupNow()">Back up now</button> <button type="button" onclick="document.getElementById(\'ihDurFile\').click()">Restore backup</button><input id="ihDurFile" type="file" multiple accept=".json,application/json" style="display:none" onchange="window.ihDurable.restoreFromInput(this)"></div>';
    h += '<div class="muted" style="margin-top:6px">Saves to Files/iCloud via the share sheet. Restoring also accepts the old learner backup file.</div>';
    return h;
  }

   
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { flushDirty(); flushLedger(); if (st.hydrated) Object.keys(BIG).forEach(function (k) { if (bigMem[k] != null) writeBigIdb(k); }); } });
  window.addEventListener("pagehide", function () { flushDirty(); flushLedger(); if (st.hydrated) Object.keys(BIG).forEach(function (k) { if (bigMem[k] != null) writeBigIdb(k); }); });
  tx(["meta"], "readonly", function (t) { return reqP(t.objectStore("meta").get("lastBackup")); }).then(function (p) { return p; }).then(function (v) { if (v && Number(v) > st.lastBackup) st.lastBackup = Number(v); }).catch(function () {});
  hydrate();

  window.ihDurable = { getBig: getBig, setBig: setBig, mirrorBatch: mirrorBatch, deleteBatches: deleteBatches, mirrorMeta: mirrorMeta, syncLedger: syncLedger, backupNow: backupNow, restoreFromInput: restoreFromInput, panelHtml: panelHtml, status: function () { return st; }, ready: hydrate, flush: function () { return Promise.all([flushDirty(), flushLedger()]).then(function (rs) { return rs.every(Boolean); }); } };
})();
