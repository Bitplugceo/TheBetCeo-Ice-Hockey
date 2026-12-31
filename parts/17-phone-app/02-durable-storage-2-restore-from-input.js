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
