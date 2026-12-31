/* PART of index.html. Inside installIHAutonomousLearner, piece 9 of 16. */
  async function ihRLReq(method, sub, qs, body) {
    const ctrl = new AbortController, tm = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch(ihRLUrl(sub, qs), { method: method, headers: body ? { "Content-Type": "text/plain" } : {}, body: body, signal: ctrl.signal, cache: "no-store" });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.ok === false) throw new Error(method + " " + sub + " HTTP " + r.status + (j && j.error ? " " + j.error : ""));
      return j;
    } catch (e) {
      if (e && e.name === "AbortError") throw new Error(method + " " + sub + " timed out after 20s");
      throw e;
    } finally { clearTimeout(tm); }
  }
  function ihRLSeen() { try { return JSON.parse(localStorage.getItem(IH_RL_SEEN_KEY) || "{}") || {}; } catch (_e) { return {}; } }
  function ihRLSeenSave(m) { try { localStorage.setItem(IH_RL_SEEN_KEY, JSON.stringify(m)); } catch (_e) {} }
  function ihRLQueue(batch) {
    if (!batch || !batch.id || !ihRLEligible()) return;
    ihRL.q.set(String(batch.id), { b: batch, n: ++ihRL.seq });
    if (ihRL.q.size > 400) ihRL.q.delete(ihRL.q.keys().next().value);
    if (!ihRL.timer) ihRL.timer = setTimeout(ihRLFlush, 4000 + ihRL.backoff);
  }
  function ihRLPrep(b) {
    if (!b || b.regulationPeriods !== undefined) return b;
    let rp = null;
    try { rp = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(b.league || "") : null; } catch (_e) {}
    return Object.assign({}, b, { regulationPeriods: rp === 2 || rp === 4 ? rp : null });
  }
  async function ihRLFlush() {
    ihRL.timer = null;
    if (!ihRL.q.size) return true;
    if (!ihRLOn()) { ihRL.timer = setTimeout(ihRLFlush, 60000); return false; }
    const sent = [], parts = [];
    let bytes = 0;
    for (const [id, e] of ihRL.q) {
      let s; try { s = JSON.stringify(ihRLPrep(e.b)); } catch (_s) { ihRL.q.delete(id); continue; }
      if (sent.length && bytes + s.length > 1400000) break;
      parts.push(s); sent.push([id, e.n]); bytes += s.length;
      if (sent.length >= 10) break;
    }
    if (!parts.length) return true;
    try {
      const j = await ihRLReq("POST", "batches", "", '{"rows":[' + parts.join(",") + "]}");
      sent.forEach(function (p) { const cur = ihRL.q.get(p[0]); if (cur && cur.n === p[1]) ihRL.q.delete(p[0]); });
      try { const sm = ihRLSeen(), t = Date.now() + 5000; sent.forEach(function (p) { sm[p[0]] = t; }); ihRLSeenSave(sm); } catch (_sm) {}
      ihRL.uploaded += Number(j.stored) || 0;
      ihRL.backoff = 0;
      ihRL.st = "synced " + new Date().toLocaleTimeString() + " · " + ihRL.uploaded + " uploaded, " + ihRL.downloaded + " downloaded this session";
      if (ihRL.q.size) ihRL.timer = setTimeout(ihRLFlush, 500);
      return true;
    } catch (e) {
      ihRL.backoff = Math.min(300000, (ihRL.backoff || 5000) * 2);
      ihRL.st = "upload retry: " + String(e && e.message || e).slice(0, 80);
      ihRL.timer = setTimeout(ihRLFlush, ihRL.backoff);
      return false;
    }
  }
  async function ihRLDrain(maxMs) {
    const t0 = Date.now();
    while (ihRL.q.size && Date.now() - t0 < (maxMs || 60000)) {
      if (ihRL.timer) { clearTimeout(ihRL.timer); ihRL.timer = null; }
      const okFlush = await ihRLFlush();
      if (!okFlush) { if (ihRL.timer) { clearTimeout(ihRL.timer); ihRL.timer = null; } await new Promise((r) => setTimeout(r, 3000)); }
    }
    return { left: ihRL.q.size, uploaded: ihRL.uploaded, st: ihRL.st };
  }
  async function ihRLPull(force, opts) {
    if (!ihRLOn() || ihRL.busy) return false;
    if (!force && Date.now() - ihRL.pulledAt < 10 * 60000) return false;
    ihRL.busy = true; ihRL.pulledAt = Date.now();
    try {
      await ihALInit();
      const list = await ihRLReq("GET", "batches", "list=1&meta=1");
      const ids = Array.isArray(list.ids) ? list.ids : [], up = list.up || {}, seen = ihRLSeen();
      const have = new Map(g_ihAL.batches.map((b) => [b && b.id, b])), since = Number(opts && opts.sinceMs) || 0;
      const tombs = (Array.isArray(list.tombs) ? list.tombs : []).filter((id) => have.has(id));
      if (tombs.length) { try { await ihALDeleteBatches(tombs, true); } catch (_t) {} }
      const skip = ihRL.skip || {};
      const want = ids.filter((id) => (!since || Number(up[id]) > since) && !(skip[id] && !(Number(up[id]) > Number(skip[id]))) && (!have.has(id) || !(Number(seen[id]) > 0) || Number(up[id]) > Number(seen[id])));
      const stats = { added: 0, merged: 0, markets: 0, results: 0, bad: 0, cloud: true }, intern = new Map();
      for (let i = 0; i < want.length; i += 40) {
        ihRL.st = "downloading " + Math.min(want.length, i + 40) + "/" + want.length + "…";
        const page = want.slice(i, i + 40);
        const j = await ihRLReq("GET", "batches", "ids=" + page.map(encodeURIComponent).join(","));
        (j.rows || []).forEach((row) => { try { ihALMergeIncoming(row, have, intern, null, stats); } catch (_m) { stats.bad++; } });
        page.forEach((id) => { if (up[id]) seen[id] = up[id]; });
        await ihALYieldToBrowser();
      }
      const onServer = new Set(ids);
      g_ihAL.batches.forEach((b) => { if (b && b.id && !onServer.has(b.id) && !seen["up:" + b.id]) { ihRLQueue(b); seen["up:" + b.id] = 1; } });
      const keep = {}; ids.forEach((id) => { if (seen[id]) keep[id] = seen[id]; }); g_ihAL.batches.forEach((b) => { if (b && seen["up:" + b.id]) keep["up:" + b.id] = 1; });
      ihRLSeenSave(keep);
      ihRL.downloaded += stats.added + stats.merged;
      if (stats.added || stats.merged) ihALAfterMerge(stats, "Worker learner records");
      ihRL.st = "synced " + new Date().toLocaleTimeString() + " · " + ids.length + " records on the worker · " + ihRL.downloaded + " downloaded, " + ihRL.uploaded + " uploaded this session";
      return { listed: ids.length, wanted: want.length, added: stats.added, merged: stats.merged, results: stats.results };
    } catch (e) {
      ihRL.st = "download error: " + String(e && e.message || e).slice(0, 80);
      return false;
    } finally { ihRL.busy = false; try { ihALNotify(); } catch (_n) {} }
  }
