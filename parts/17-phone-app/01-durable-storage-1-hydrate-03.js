/* PART of index.html. Inside ihDurableInstall, piece 1 of 2. */

        try { if (ls && origRem) origRem.call(ls, k); } catch (_e) {}
      } else { writeBigLs(k); if (!bigRetryT[k]) bigRetryT[k] = setTimeout(function () { bigRetryT[k] = null; if (bigMem[k] != null) scheduleBigWrites(k); }, 30000); }
      return !!ok;
    });
  }
  function writeBigLs(k) {
    var v = bigMem[k]; if (v == null || !ls) return;
    var c = trimmedCopy(v);
    try { lsSet(k, c); } catch (_e) { st.error = "ls_write_failed"; /* the older copy stays: it is the last one that can be read */ }
  }
  function deleteBig(k) {
    delete bigMem[k]; delete bigPending[k]; delete overflow[k];
    if (bigRetryT[k]) { clearTimeout(bigRetryT[k]); bigRetryT[k] = null; }
    tx(["ls"], "readwrite", function (t) { t.objectStore("ls").delete(k); });
  }
  function getBig(k) {
    if (!BIG[k]) return null;
    if (bigMem[k] != null) return bigMem[k];
    return lsGet(k);
  }
  function setBig(k, str) {
    if (!BIG[k]) return false;
    if (lsGet(TOMB_KEY)) { var tb = tombs(); if (tb[k]) { delete tb[k]; setTombs(tb); } }
     
    str = String(str); bigMem[k] = str;     try { if (k === "IH_TEAM_RESULTS_V1") { if (!st.bigGames && str.length > 50) st.bigGames = 1; } else if (k === "IH_PERIOD_STORE_V1") { if (!st.bigPeriodGames && str.length > 50) st.bigPeriodGames = 1; }
      if (!bigCountT[k]) bigCountT[k] = setTimeout(function () { bigCountT[k] = null; try { var s2 = bigMem[k]; var p2 = s2 ? parse(s2) : null, n2 = p2 && p2.games ? Object.keys(p2.games).length : 0; if (k === "IH_TEAM_RESULTS_V1") st.bigGames = n2; else if (k === "IH_PERIOD_STORE_V1") st.bigPeriodGames = n2; } catch (_e2) {} }, 20000); } catch (_e) {}
    var o = null;
    if (!st.hydrated) { bigPending[k] = str; }
    else { scheduleBigWrites(k); }
    return true;
  }

   
  function hydrate() {
    if (hydrateP) return hydrateP;
    hydrateP = openDb().then(function (db) {
      if (!db) { st.hydrated = true; return; }
      return tx(["ls"], "readonly", function (t) {
        var s = t.objectStore("ls"), out = { keys: [], vals: [] };
        var c = s.openCursor();
        c.onsuccess = function () { var cur = c.result; if (cur) { out.keys.push(cur.key); out.vals.push(cur.value); cur.continue(); } };
        return out;
      }).then(function (all) {
        var restored = [], stale = [], gone = tombs();
        if (all) {
          var big = {};
          all.keys.forEach(function (k, i) {
            var rec = all.vals[i]; if (!rec || typeof rec.v !== "string") return;
            if (NO_COPY.test(k) || gone[k]) { stale.push(k); return; }
            if (BIG[k]) { big[k] = rec.v; return; }
            if (skipKey(k) || !ls) return;
            var cur = lsGet(k);
            if (cur == null && early[k] && !hasOwn.call(overflow, k)) return;
            var want = cur == null || (early[k] && cur.length < 2000 && rec.v.length > 20000);
            if (want && !hasOwn.call(overflow, k)) {
              try { lsSet(k, rec.v); } catch (_e) { overflow[k] = rec.v; }
              restored.push(k);
            }
          });
          if (stale.length) tx(["ls"], "readwrite", function (t) { var s = t.objectStore("ls"); stale.forEach(function (k) { s.delete(k); }); }).then(function (ok) { if (ok && lsGet(TOMB_KEY)) { var tb = tombs(); stale.forEach(function (k) { delete tb[k]; }); setTombs(tb); } });
          st.lsKeysMirrored = all.keys.length;
          Object.keys(BIG).forEach(function (k) {
            var merged = mergeStores([parse(big[k]), parse(lsGet(k)), parse(bigPending[k])]);
            var n = Object.keys(merged.games).length;
            if (n || big[k] != null || lsGet(k) != null) {
               
              bigMem[k] = JSON.stringify(merged); if (k === "IH_TEAM_RESULTS_V1") st.bigGames = n; else if (k === "IH_PERIOD_STORE_V1") st.bigPeriodGames = n;
              st.hydrated = true;
              if (st.idbOk) writeBigIdb(k); else writeBigLs(k);
            }
          });
        }
        st.hydrated = true;
        st.restored = restored;
        if (restored.length) {
          var last = 0; try { last = Number(sessionStorage.getItem("IH_DUR_RELOAD")) || 0; } catch (_e) {}
          if (now() - last > 120000) {
            try { sessionStorage.setItem("IH_DUR_RELOAD", String(now())); } catch (_e) {}
            try { console.warn("[ihDurable] restored " + restored.length + " keys from durable copy; reloading once."); } catch (_e) {}
            setTimeout(function () { try { location.reload(); } catch (_e) {} }, 150);
          }
        }
        askPersist();
      });
    }).catch(function (e) { st.hydrated = true; st.error = String(e && e.message || e); });
    return hydrateP;
  }

