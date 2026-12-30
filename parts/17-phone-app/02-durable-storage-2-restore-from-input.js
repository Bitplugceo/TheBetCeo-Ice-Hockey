/* PART of index.html. Inside ihDurableInstall, piece 2 of 2. */
  function syncLedger(api) {
    return hydrate().then(function () { return openDb(); }).then(function (db) {
      if (!db) return null;
      return tx(["ledger"], "readonly", function (t) { return reqP(t.objectStore("ledger").count()); });
    }).then(function (cnt) {
      var mirrorN = Number(cnt) || 0, local = api.getBatches() || [];
      st.ledgerMirror = mirrorN;
      if (mirrorN > 0) {
        return tx(["ledger", "meta"], "readonly", function (t) {
          var out = { rows: [], meta: null }, c = t.objectStore("ledger").openCursor();
          c.onsuccess = function () { var cur = c.result; if (cur) { out.rows.push(cur.value); cur.continue(); } };
          var mr = t.objectStore("meta").get("ledgerMeta"); mr.onsuccess = function () { out.meta = mr.result || null; };
          return out;
        }).then(function (out) {
          if (!out) return;
          var have = new Set(local.map(function (b) { return b && b.id; })), added = 0, wasEmpty = local.length === 0;
          var pendNow = pendingDeletes(), mirrorIds = new Set();
          out.rows.forEach(function (b) { if (b && b.id) mirrorIds.add(String(b.id)); if (b && b.id && !have.has(b.id) && !hasOwn.call(pendNow, String(b.id))) { have.add(b.id); api.add(b); added++; } });
          if (added && wasEmpty && out.meta) { try { api.mergeMeta(out.meta); } catch (_e) {} }
          st.ledgerRecovered = added;
          if (added) { try { api.finish(added); } catch (_e) {} }
          var goneIds = Object.keys(pendNow).filter(function (id) { return mirrorIds.has(id); });
          var missing = local.filter(function (b) { return b && b.id && !mirrorIds.has(String(b.id)) && !hasOwn.call(pendNow, String(b.id)); });
          var chain = Promise.resolve();
          if (goneIds.length) chain = chain.then(function () { return deleteBatches(goneIds); });
          if (missing.length) chain = chain.then(function () {
            var i = 0, chunk = 150;
            var step2 = function () {
              if (i >= missing.length) return Promise.resolve();
              var part = missing.slice(i, i + chunk); i += chunk;
              return tx(["ledger"], "readwrite", function (t) { var s = t.objectStore("ledger"); part.forEach(function (b) { s.put(b); }); }).then(written).then(step2);
            };
            return step2().then(countLedger);
          });
          return chain;
        });
      }
      if (local.length > mirrorN) {
        var i = 0, chunk = 150;
        var step = function () {
          if (i >= local.length) return Promise.resolve();
          var part = local.slice(i, i + chunk); i += chunk;
          return tx(["ledger"], "readwrite", function (t) { var s = t.objectStore("ledger"); part.forEach(function (b) { if (b && b.id) s.put(b); }); }).then(written).then(step);
        };
        return step().then(countLedger);
      }
    }).catch(function (e) { st.error = String(e && e.message || e); });
  }

   
  /* Design: the backup file holds the tracked picks too, and never the unlock or a cloud key: a file that is sent around must open nothing. A restore puts the
     picks of the file together with those on this phone; a pick deleted here stays deleted. */
  var NEVER_IN_FILE = /^(engineUnlock|engineLockFails|BB_LOCK_TOKEN|BB_CLOUD_TOKEN|IH_LOCK_TOKEN|IH_CLOUD_TOKEN)/;
  NEVER_IN_FILE = new RegExp(NEVER_IN_FILE.source + "|^(?:bb|ih)_engine_tracker_(?:user_key$|state_)");
  /* Design: all engines stand at one web address and share the phone's small storage. The file of this engine holds nothing of another one: not its unlock, and a restore never puts an
     old copy over its picks. */
  var OTHER_ENGINE = /^(BB|AF|TN|BZ|FB|BKARCH)_|^IH_(PHONE_ROOM_V1|STORAGE_NAMESPACE_VERSION)$/;
  function trackerNow() {
    var t = null; try { t = g_trackerState; } catch (_e) {}
    var n = function (x) { return x ? (x.activePicks || []).length + (x.archivedPicks || []).length : 0; }, w = window.__bbTrackerHydratedState;
    if (!n(t) && n(w)) t = w;
    return t && typeof t === "object" ? t : null;
  }
  function trackerWait() { var p = null; try { p = g_trackerHydratePromise; } catch (_e) {} return p ? Promise.race([ Promise.resolve(p).catch(function () {}), new Promise(function (r) { setTimeout(r, 4000); }) ]) : null; }
  async function trackerBack(t) {
    if (!t || typeof t !== "object" || !Array.isArray(t.activePicks) && !Array.isArray(t.archivedPicks)) return;
    await trackerWait();
    g_trackerState = mergeTrackerStates(trackerNow() || {}, normalizeTrackerState(t));
    await saveTrackerStateToLocal();
  }
  function collectLs() {
    var out = {}; if (!ls) return out;
    for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k == null || skipKey(k) || BIG[k] || NEVER_IN_FILE.test(k) || OTHER_ENGINE.test(k)) continue; var v = lsGet(k); if (v != null) out[k] = v; }
    Object.keys(overflow).forEach(function (k) { if (!skipKey(k) && !BIG[k] && !NEVER_IN_FILE.test(k) && !OTHER_ENGINE.test(k)) out[k] = overflow[k]; });
    return out;
  }
  function buildBackup() {
    var big = {}; Object.keys(BIG).forEach(function (k) { var v = getBig(k); if (v != null) big[k] = v; });
    var led = { batches: [], learner: {} };
    try {
      var g = window.ihALGetState && window.ihALGetState();
      if (g) {
        led.batches = []; led.runCount = Array.isArray(g.batches) ? g.batches.length : 0;  
        led.learner = { mode: g.mode, thresholdMultipliers: g.thresholdMultipliers, models: g.models, advModels: g.advModels, changes: g.changes, canaries: g.canaries, lastTrainingAt: g.lastTrainingAt, lastTrainingSettledKeys: g.lastTrainingSettledKeys, lastTrainingSummary: g.lastTrainingSummary };
      }
    } catch (_e) {}
    return { format: "IH_FULL_BACKUP_V1", exportedAt: new Date().toISOString(), note: "App-data backup: saved app data, tracked picks, team-results memory, learner settings, the Auto Parlay and the Omega store. Not in it: the learner RUNS (the worker keeps them, and the Export full brain parts hold them too), the unlock and the cloud key, caches and the ready predictions.", ls: collectLs(), tracker: trackerNow(), big: big, ledger: led };
  }
  function setLastBackup() { st.lastBackup = now(); try { lsSet("IH_DUR_LAST_BACKUP", String(st.lastBackup)); } catch (_e) {} tx(["meta"], "readwrite", function (t) { t.objectStore("meta").put(st.lastBackup, "lastBackup"); }); }
  function ledgerFollowUp() {
    try {
      var g = window.ihALGetState && window.ihALGetState(); if (!g || !g.batches || !g.batches.length) return;
      setTimeout(function () { alert("App data saved. Next: save the learner runs. Tap each Part."); if (window.ihALExport) window.ihALExport(); }, 400);
    } catch (_e) {}
  }
  function backupNow() { var wait = trackerWait(); return wait ? wait.then(backupGo) : backupGo(); }
/* the two stores that live beside the saved app data: every value under its name */
var KV_FILES = [ "IH_AUTOPARLAY_DB", "IH_OMEGA_DB_V1" ];
function kvFile(name, values) {
return new Promise(function(res) {
var out = {}, end = function(v) { clearTimeout(clock); res(v); }, clock = setTimeout(function() { res(null); }, 4e3), rq;
try { rq = indexedDB.open(name); } catch (_e) { end(null); return; }
rq.onupgradeneeded = function() { try { rq.result.createObjectStore("kv"); } catch (_e) {} };
rq.onerror = rq.onblocked = function() { end(null); };
rq.onsuccess = function() {
var db = rq.result, close = function(v) { try { db.close(); } catch (_e) {} end(v); };
try {
var tx = db.transaction("kv", values ? "readwrite" : "readonly"), st = tx.objectStore("kv");
if (values) Object.keys(values).forEach(function(k) { st.put(values[k], k); });
else st.openCursor().onsuccess = function(e) { var c = e.target.result; if (c) { out[String(c.key)] = c.value; c.continue(); } };
tx.oncomplete = function() { close(values ? true : out); };
tx.onerror = tx.onabort = function() { close(null); };
} catch (_e) { close(null); }
};
});
}
async function exportIdbStores() {
var out = {};
for (var i = 0; i < KV_FILES.length; i++) { var v = await kvFile(KV_FILES[i]); if (v && Object.keys(v).length) out[KV_FILES[i]] = v; }
return out;
}
async function importIdbStores(all) {
for (var i = 0; i < KV_FILES.length; i++) { var v = all && all[KV_FILES[i]]; if (v && typeof v === "object" && !Array.isArray(v)) await kvFile(KV_FILES[i], v); }
}
async function backupGo() {
var stores = await exportIdbStores().catch(function() { return {}; });
return new Promise(function(res) {
var payload;
try {
payload = JSON.stringify(Object.assign(buildBackup(), { idb: stores })); } catch (e) { alert("Backup failed: " + String(e && e.message || e)); res(false); return; }
      var name = "ih-full-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      var file = null; try { file = new File([payload], name, { type: "application/json" }); } catch (_e) {}
      function dl() {
        try {
          var blob = new Blob([payload], { type: "application/json;charset=utf-8" }), url = URL.createObjectURL(blob), a = document.createElement("a");
          a.href = url; a.download = name; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          setLastBackup(); ledgerFollowUp(); res(true);
        } catch (e) { alert("Backup failed: " + String(e && e.message || e)); res(false); }
      }
      try {
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
          navigator.share({ files: [file], title: "Ice hockey engine backup" }).then(function () { setLastBackup(); ledgerFollowUp(); res(true); }).catch(function (e) { if (e && e.name === "AbortError") res(false); else dl(); });
          return;
        }
      } catch (_e) {}
      dl();
    });
  }
  function drainMainLedger(maxMs) {
    return new Promise(function (res0) {
      var t0 = now(), ov = null;
      try { ov = document.createElement("div"); ov.setAttribute("style", "position:fixed;left:0;right:0;top:0;z-index:2147483600;background:#0f172a;color:#fff;padding:12px;font:14px -apple-system,system-ui,sans-serif;text-align:center;border-bottom:2px solid #38bdf8"); ov.textContent = "Saving restored runs… do not close this page"; document.body.appendChild(ov); } catch (_e) {}
      var res = function (v) { try { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); } catch (_e) {} res0(v); };
      var check = function () {
        var g = null; try { g = window.ihALGetState && window.ihALGetState(); } catch (_e) {}
        var want = g && g.batches ? g.batches.length : 0;
        if (!window.indexedDB || !want) { res(true); return; }
        var rq; try { rq = indexedDB.open("IH_AUTONOMOUS_LEARNER_DB_V1"); } catch (_e) { res(false); return; }
        /* Design: this only counts. When the learner's storage is not there yet it must not be made here, empty and without its tables. */
        rq.onupgradeneeded = function () { rq.transaction.abort(); };
        rq.onerror = function () { res(false); };
        rq.onsuccess = function () {
          var db = rq.result, n = 0;
          try {
            var c = db.transaction(["batches"], "readonly").objectStore("batches").count();
            c.onsuccess = function () { n = c.result || 0; try { db.close(); } catch (_e) {} try { if (ov) ov.textContent = "Saving restored runs… " + n + " / " + want + " — do not close this page"; } catch (_e) {} if (n >= want || now() - t0 > (maxMs || 90000)) res(n >= want); else setTimeout(check, 700); };
            c.onerror = function () { try { db.close(); } catch (_e) {} res(false); };
          } catch (_e) { try { db.close(); } catch (_f) {} res(false); }
        };
      };
      check();
    });
  }
  /* what is broken in a backup file, in words; "" when it is whole. Old files have no part for the picks or the runs */
function brokenPart(d) {
var plain = function(o) { return !!o && typeof o === "object" && !Array.isArray(o); };
if (!plain(d.ls)) return "the saved items are missing";
if (d.big != null && (!plain(d.big) || Object.keys(d.big).some(function(k) { var o = null; try { o = JSON.parse(d.big[k]); } catch (_e) {} return !!BIG[k] && !(plain(o) && plain(o.games)); }))) return "the team memory can not be read";
if (d.ledger != null && (!plain(d.ledger) || d.ledger.batches != null && (!Array.isArray(d.ledger.batches) || d.ledger.batches.some(function(b) { return !plain(b) || !b.id || !Array.isArray(b.markets); })) || d.ledger.learner != null && !plain(d.ledger.learner))) return "the learner runs can not be read";
if (d.tracker != null && (!plain(d.tracker) || !Array.isArray(d.tracker.activePicks) || !Array.isArray(d.tracker.archivedPicks))) return "the picks can not be read";
return "";
}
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
