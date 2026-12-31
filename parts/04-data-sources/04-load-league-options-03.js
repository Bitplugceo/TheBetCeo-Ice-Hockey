/* PART of index.html. Inside , piece 1 of 2. */
    select.setAttribute("aria-busy", "true");
    if (statusEl) statusEl.textContent = "Discovering current ice-hockey competitions from Sportradar...";
    try {
      await renderDayLeagues(window.__ihFixtureDay || 0);
      select.removeAttribute("aria-busy");
      try { if (!select.value) { const e = document.getElementById("espnSection"); if (e) { e.style.display = "block"; if (typeof unlockSection === "function") unlockSection("espnSection"); } if (typeof loadFixtures === "function") loadFixtures(window.__ihFixtureDay || 0); } } catch (_e) {}
      return;
    } catch (dayError) {
      try { engineDebug("Sportradar day schedule unavailable: full league catalogue instead", { error: String(dayError && dayError.message || dayError) }); } catch (_e) {}
    }
    try {
      const catalogue = await getCatalog();
      const rows = catalogue && Array.isArray(catalogue.rows) ? catalogue.rows : [];
      if (!rows.length) throw new Error("Sportradar returned no current ice-hockey competitions.");
      renderLeagueOptions(select, rows);
      if (statusEl) statusEl.textContent = catalogStatusText(catalogue.status, rows.length);
      window.__ihHockeyCatalogState = { count: rows.length, status: catalogue.status || {}, at: Date.now() };
      try { engineDebug("Ice hockey league catalogue loaded", { competitions: rows.length, provider: "Sportradar Gismo", status: catalogue.status, noSeason: rows.filter(function (r) { return !r.seasonId; }).length }); } catch (_e) {}
    } catch (error) {
      select.innerHTML = "";
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Could not load Sportradar competitions — retrying";
      select.appendChild(option);
      if (statusEl) statusEl.textContent = "❌ " + String(error && error.message || error);
      try { if (window.ihLeaguePicker && typeof window.ihLeaguePicker.refresh === "function") window.ihLeaguePicker.refresh(); } catch (_e) {}
      try { engineDebug("Ice hockey league catalogue unavailable", { error: String(error && error.message || error), diag: window.__ihHockeyCatalogDiag || null }); } catch (_e) {}
      const attempt = (window.__ihHockeyCatalogRetries = (window.__ihHockeyCatalogRetries || 0) + 1);
      if (attempt <= 5) setTimeout(loadLeagueOptions, Math.min(60000, 5000 * Math.pow(2, attempt - 1)));
    } finally {
      select.removeAttribute("aria-busy");
    }
  }
  window.loadIceHockeyLeagueOptions = loadLeagueOptions;

  const dayCache = new Map();
  function localDateOf(offset) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + (Number(offset) || 0)); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-"); }
  /* LOCKED INPUT dayInfo: owner order, do not change. */
  async function dayInfo(offset) {
    const localDate = localDateOf(offset);
    const hit = dayCache.get(localDate), now = Date.now(); if (hit && hit.p) return hit.p;
    /* Design: a day schedule already read is used at once, minus games that have started; past five minutes it is read again beside it. */
    if (hit && now - hit.at < 6 * 36e5) {
      if (now - hit.at >= 300000 && !hit.busy) { hit.busy = true; readDay(localDate).catch(function () { hit.busy = false; }); }
      return Object.assign({}, hit.v, { events: hit.v.events.filter(function (ev) { return ev.startTimestamp * 1000 > now; }) });
    }
    const p = readDay(localDate).catch(function (e) { if (hit) { dayCache.set(localDate, hit); if (Date.now() - hit.at < 6 * 36e5) return hit.v; } else dayCache.delete(localDate); throw e; });
    dayCache.set(localDate, { p: p }); return p;
  }
  /* END LOCKED INPUT */
  /* LOCKED INPUT readDay: owner order, do not change. */
  async function readDay(localDate) {
    const ymd = localDate.split("-").map(Number), t0 = new Date(ymd[0], ymd[1] - 1, ymd[2]).getTime();
    const utcDays = Array.from(new Set([new Date(t0).toISOString().slice(0, 10), new Date(t0 + 864e5 - 1).toISOString().slice(0, 10)]));
    const files = await Promise.all(utcDays.map(function (d) { return srGet("sport_matches/" + SR_HOCKEY_SPORT_ID + "/" + d + "/0", 120000, 18000); }));
    const leagues = new Map(), events = [], seen = new Set(), now = Date.now();
    files.forEach(function (data) {
      const cats = data && data.sport && Array.isArray(data.sport.realcategories) ? data.sport.realcategories : [];
      cats.forEach(function (c) {
        (c.tournaments || []).forEach(function (t) {
          const utid = t._utid != null ? String(t._utid) : "", name = txt(t.name), category = txt(c.name) || "International";
          if (!utid || !name || /\b(esport|e-sport|cyber|simulated|simulation|virtual|e-ice-hockey)\b/i.test(name + " " + category)) return;
          (t.matches || []).forEach(function (m) {
            if (!m || m.removed === true) return;
            const ev = srMatchToHockeyEvent(Object.assign({}, m, { time: m.time || m._dt, _tournamentName: name, _utid: utid, _seasonid: t.seasonid != null ? t.seasonid : m._seasonid }));
            if (!ev || !ev.id || seen.has(ev.id) || localDateKeyFromTimestamp(ev.startTimestamp) !== localDate) return;
            const t1 = ev.status.type;
            if (t1 !== "notstarted" || ev.startTimestamp * 1000 <= now || !(ev.homeTeam && ev.homeTeam.name && ev.awayTeam && ev.awayTeam.name)) return;
            seen.add(ev.id);
            ev.lkey = "ih_" + utid; ev.leagueName = category + " — " + name; ev.seasonId = t.seasonid != null ? String(t.seasonid) : "";
            events.push(ev);
            const L = leagues.get(utid) || { id: utid, name: name, category: category, seasonId: ev.seasonId, friendly: /friendly/i.test(name), n: 0 };
            L.n++; if (!L.seasonId && ev.seasonId) L.seasonId = ev.seasonId; leagues.set(utid, L);
          });
        });
      });
    });
    events.sort(function (a, b) { return a.startTimestamp - b.startTimestamp; });
    const v = { localDate: localDate, events: events, leagues: Array.from(leagues.values()) };
    dayCache.set(localDate, { at: Date.now(), v: v });
    return v;
  }
  /* END LOCKED INPUT */
