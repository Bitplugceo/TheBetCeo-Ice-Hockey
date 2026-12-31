/* PART of index.html. Inside ihDurableInstall, piece 1 of 2. */
  function note(k) {
    if (skipKey(k) || BIG[k] || NO_COPY.test(k)) return;
    dirty[k] = 1; if (!st.hydrated) early[k] = 1;
    if (!dirtyTimer) dirtyTimer = setTimeout(function () { dirtyTimer = null; flushDirty(); }, 1500);
  }
  function currentVal(k) { if (hasOwn.call(overflow, k)) return overflow[k]; return lsGet(k); }
  function flushDirty() {
    if (dirtyFlushP) return dirtyFlushP.then(function (ok) { return ok && Object.keys(dirty).length ? flushDirty() : ok; });
    dirtyFlushP = flushDirtyNow();
    dirtyFlushP.then(function () { dirtyFlushP = null; }, function () { dirtyFlushP = null; });
    return dirtyFlushP;
  }
  function flushDirtyNow() {
    var keys = Object.keys(dirty); if (!keys.length) return Promise.resolve(true);
    dirty = {};
    return tx(["ls"], "readwrite", function (t) {
      var s = t.objectStore("ls");
      keys.forEach(function (k) { var v = currentVal(k); if (v == null) s.delete(k); else s.put({ v: String(v), t: now() }, k); });
    }).then(function (ok) { if (ok) { st.lastFlushAt = now(); if (lsGet(TOMB_KEY)) { var tb = tombs(), changed = false; keys.forEach(function (k) { if (!dirty[k] && tb[k]) { delete tb[k]; changed = true; } }); if (changed) setTombs(tb); } } else keys.forEach(function (k) { dirty[k] = 1; }); return !!ok; });
  }

  if (ls && typeof Storage !== "undefined" && Storage.prototype) {
    origSet = Storage.prototype.setItem; origGet = Storage.prototype.getItem; origRem = Storage.prototype.removeItem; origClear = Storage.prototype.clear;
    Storage.prototype.setItem = function (k, v) {
      if (this !== ls) return origSet.apply(this, arguments);
      var key = String(k);
       
      try { var r = origSet.apply(this, arguments); delete overflow[key]; if (key !== TOMB_KEY && lsGet(TOMB_KEY)) { var tb = tombs(); if (tb[key]) { delete tb[key]; setTombs(tb); } } note(key); return r; }
      catch (e) { if (!skipKey(key) && !BIG[key]) { overflow[key] = String(v); note(key); } throw e; }
    };
    Storage.prototype.getItem = function (k) {
      if (this === ls && hasOwn.call(overflow, k)) return overflow[k];
      return origGet.apply(this, arguments);
    };
    Storage.prototype.removeItem = function (k) {
      if (this !== ls) return origRem.apply(this, arguments);
      var key = String(k); delete overflow[key];
      var r = origRem.apply(this, arguments);
      if (BIG[key]) { addTomb(key); deleteBig(key); }
      else if (!NO_COPY.test(key)) { addTomb(key); note(key); }
      return r;
    };
    Storage.prototype.clear = function () {
      if (this !== ls) return origClear.apply(this, arguments);
      var keys = []; try { for (var i = 0; i < ls.length; i++) keys.push(ls.key(i)); } catch (_e) {}
      Object.keys(overflow).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
      overflow = {}; var r = origClear.apply(this, arguments);
      Object.keys(BIG).forEach(function (k) { addTomb(k); deleteBig(k); });
      keys.forEach(function (k) { if (k && !BIG[k]) { addTomb(k); note(k); } });
      return r;
    };
  }

   
  function parse(s) { try { var o = JSON.parse(s); return o && typeof o === "object" ? o : null; } catch (_e) { return null; } }
  function mergeStores(list) {
    var out = { games: {}, teams: {} };
    list.forEach(function (o) {
      if (!o) return;
      Object.keys(o).forEach(function (k) { if (k !== "games" && k !== "teams") out[k] = o[k]; });
      if (o.games && typeof o.games === "object" && !Array.isArray(o.games)) Object.keys(o.games).forEach(function (id) { out.games[id] = o.games[id]; });
      if (o.teams && typeof o.teams === "object" && !Array.isArray(o.teams)) Object.keys(o.teams).forEach(function (id) { out.teams[id] = o.teams[id]; });
    });
    return out;
  }
  function trimmedCopy(str) {
    var o = parse(str); if (!o || !o.games) return str;
    var ids = Object.keys(o.games); if (ids.length <= TRIM_GAMES) return str;
    ids.sort(function (a, b) { return ((o.games[b] && o.games[b].t) || 0) - ((o.games[a] && o.games[a].t) || 0); });
    var keep = {}, used = {}; ids.slice(0, TRIM_GAMES).forEach(function (id) { keep[id] = o.games[id]; var g = o.games[id]; if (g) { used[g.h] = 1; used[g.a] = 1; } });
    var teams = {}; if (o.teams) Object.keys(o.teams).forEach(function (id) { if (used[id]) teams[id] = o.teams[id]; });
    o.games = keep; o.teams = teams; return JSON.stringify(o);
  }
  function scheduleBigWrites(k) {
    if (!st.hydrated) return;
    

    if (!bigIdbTimer) bigIdbTimer = setTimeout(function () {
      bigIdbTimer = null;
      Object.keys(BIG).forEach(function (key) { if (bigMem[key] != null) writeBigIdb(key); });
    }, 1200);
    if (!st.idbOk && !bigLsTimer) bigLsTimer = setTimeout(function () {
      bigLsTimer = null;
      Object.keys(BIG).forEach(function (key) { if (bigMem[key] != null) writeBigLs(key); });
    }, 2500);
  }
  function writeBigIdb(k) {
    var v = bigMem[k]; if (v == null) return Promise.resolve(false);
    return tx(["ls"], "readwrite", function (t) { t.objectStore("ls").put({ v: v, t: now() }, k); }).then(function (ok) {
      if (ok) {
        st.lastFlushAt = now();
        
