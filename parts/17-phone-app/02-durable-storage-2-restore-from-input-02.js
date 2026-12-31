/* PART of index.html. Inside ihDurableInstall, piece 2 of 2. */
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
