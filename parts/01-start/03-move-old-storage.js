/* PART of index.html. */
(function () {
  "use strict";
  var VERSION = "ih-namespace-migration-v3";
  var DB_MOVES = [
    { old: ["IH_BB_DURABLE_V1"], next: "IH_DURABLE_V1" },
    { old: ["IH_BB_AUTONOMOUS_LEARNER_DB_V1"], next: "IH_AUTONOMOUS_LEARNER_DB_V1" },
    { old: ["IH_BBEngineData"], next: "IH_ENGINE_DATA" },
    { old: ["IH_BB_AUTOPARLAY_DB"], next: "IH_AUTOPARLAY_DB" },
    { old: ["IH_BB_OMEGA_DB_V1"], next: "IH_OMEGA_DB_V1" }
  ];
  var status = { version: VERSION, localStorageCopied: 0, databasesCopied: [], errors: [] };
  window.__ihNamespaceMigrationStatus = status;

  function v2Target(key) {
    var target = null;
    if (/^BKARCH_BB_OMEGA_KV_/i.test(key)) target = key.replace(/^BKARCH_BB_OMEGA_KV_/i, "IH_LEARNER_KV_");
        else if (/^BKARCH_BB_QX_STORE_V1$/i.test(key)) target = "IH_PERIOD_STORE_V1";
        else if (/^BKARCH_BB_AP_REVERSE_INTEL_V1$/i.test(key)) target = "IH_REVERSE_INTEL_V1";
        else if (/^BKARCH_BB_/i.test(key)) target = key.replace(/^BKARCH_BB_/i, "IH_");
        else if (/^BKARCH_bb(?=[A-Za-z0-9_])/i.test(key)) target = key.replace(/^BKARCH_bb/i, "ih");
        else if (/^BB_OMEGA_KV_/i.test(key)) target = key.replace(/^BB_OMEGA_KV_/i, "IH_LEARNER_KV_");
        else if (/^BB_QX_STORE_V1$/i.test(key)) target = "IH_PERIOD_STORE_V1";
        else if (/^BB_AP_REVERSE_INTEL_V1$/i.test(key)) target = "IH_REVERSE_INTEL_V1";
        else if (/^BB_/i.test(key)) target = key.replace(/^BB_/i, "IH_");
        else if (/^bb(?=[A-Za-z0-9_])/.test(key)) target = key.replace(/^bb/, "ih");
    return target === key ? null : target;
  }
  function migrateLocalStorage() {
    try {
      var ls = window.localStorage, keys = [];
      if (ls.getItem("IH_STORAGE_NAMESPACE_VERSION") === VERSION) return;
      for (var i = 0; i < ls.length; i++) keys.push(ls.key(i));
      var purgeShadow = false, PURGED = /^(IH_LOCKED_CONFIG_V1$|IH_TUNABLE_PARAM_|IH_TUNER_PROPOSAL_|IH_TUNER_APPLY_HISTORY_)/;
      keys.forEach(function (key) {
        if (!key || !/^(BB_|bb[A-Za-z0-9_]|BKARCH_BB_|BKARCH_bb)/.test(key)) return;
        var t = v2Target(key); if (!t) return;
        try {
          var bv = ls.getItem(key), iv = ls.getItem(t);
          if (iv != null && bv != null && iv === bv && iv.length > 32) { ls.removeItem(t); status.localStorageRemoved = (status.localStorageRemoved || 0) + 1; if (t === "IH_SHADOW_BLOCKED") purgeShadow = true; }
        } catch (_u) {}
      });
      if (purgeShadow) { try { ls.setItem("IH_PURGE_BB_SHADOW_V1", "1"); } catch (_p) {} }
      keys.forEach(function (key) {
        if (key && PURGED.test(key)) { try { ls.removeItem(key); } catch (_t) {} }
      });
      keys.forEach(function (key) {
        if (!key) return;
        var target = /^IH_BB_/.test(key) ? key.replace(/^IH_BB_/, "IH_") : null;
        if (!target || target === key || PURGED.test(target)) return; /* what was thrown away does not come back from its second copy */
        try {
          if (ls.getItem(target) == null) {
            var value = ls.getItem(key);
            if (value != null) { ls.setItem(target, value); status.localStorageCopied++; }
          }
        } catch (copyError) { status.errors.push("localStorage " + key + ": " + String(copyError && copyError.message || copyError)); }
      });
      if (!status.errors.length) { try { ls.setItem("IH_STORAGE_NAMESPACE_VERSION", VERSION); } catch (_e) {} } /* a copy that failed is tried again at the next start */
    } catch (e) { status.errors.push("localStorage migration: " + String(e && e.message || e)); }
  }

