/* PART of new-worker.js. */
      if (!userKey) {
        return jsonResponse(
          { ok: false, error: "Missing or invalid X-Engine-User header" },
          400,
          TRACKER_NO_STORE_HEADERS
        );
      }
      const _frozenTk3Legacy = await bbMaintGate(env, "tracker_sync_legacy");
      if (_frozenTk3Legacy) return _frozenTk3Legacy;
      if (request.method === "GET") {
        return tk3LegacyGet(env, userKey);
      }
      if (request.method === "POST") {
        const _m = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(tk3Key(userKey, "m"), { type: "stream" });
        if (_m) {
          try {
            await _m.cancel();
          } catch (_) {
          }
          return jsonResponse({ ok: false, error: "tracker_upgraded_v3", detail: "This app version is out of date. Reload the latest app to sync." }, 409, TRACKER_NO_STORE_HEADERS);
        }
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400, TRACKER_NO_STORE_HEADERS);
        }
        let state;
        try {
          state = await writeTrackerState(env, userKey, body);
        } catch (_eW) {
          if (String(_eW && _eW.message || _eW) === "tk3_write_conflict")
            return jsonResponse({ ok: false, error: "tk3_write_conflict", retryable: true }, 503, TRACKER_NO_STORE_HEADERS);
          throw _eW;
        }
        return jsonResponse({ ok: true, state }, 200, TRACKER_NO_STORE_HEADERS);
      }
      return jsonResponse({ ok: false, error: "Method not allowed" }, 405, TRACKER_NO_STORE_HEADERS);
    }
    const target = url.searchParams.get("url");
    if (!target) {
      return textResponse("Missing url param", 400);
    }
    if (request.method !== "GET" || (url.pathname !== "/" && url.pathname !== "/bb/c")) return textResponse("not found", 404);
    const proxyConfig = getAllowedProxyConfig(target);
    if (!proxyConfig) {
      return textResponse("Blocked target host", 403);
    }
    try {
      const _ck = sbSrGetCacheKey(target);
      if (_ck) {
        try {
          const _c = await env.BRAIN_BUCKET.get(_ck.key);
          if (_c) {
            const _age = Date.now() - (Number(_c.customMetadata && _c.customMetadata.at) || 0);
            if (_age >= 0 && _age < _ck.ttl) {
              return new Response(await _c.text(), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": (_c.customMetadata && _c.customMetadata.ct) || "application/json; charset=utf-8", "X-Sr-Cache": "hit", "X-Sr-Cache-Age": String(Math.round(_age / 1000)) } });
            }
          }
        } catch (_e) {}
      }
      const upstream = await fetch(target, {
        signal: AbortSignal.timeout(10000),
        method: "GET",
        headers: { Accept: "application/json, text/plain, */*" }
      });
      const data = await upstream.text();
      const contentType = upstream.headers.get("content-type") || "application/json; charset=utf-8";
      if (_ck && upstream.status === 200 && !/"event"\s*:\s*"exception"/.test(data)) {
        let good = false; try { good = Array.isArray(JSON.parse(data).doc); } catch (_e) {}
        if (good) try { await env.BRAIN_BUCKET.put(_ck.key, data, { customMetadata: { at: String(Date.now()), ct: contentType } }); } catch (_e) {}
      }
      return new Response(data, {
        status: upstream.status,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": contentType,
          "X-Sr-Cache": _ck ? "miss" : "bypass"
        }
      });
    } catch (err) {
      return textResponse(String(err?.message || "Proxy fetch failed"), 500);
    }
  }
};
export {
  worker_v3_default as default, srmFind, srmTeamScore
};

/* Design: The page is also served by this worker, so the Home Screen app updates without a VPN. */
const APP_MIRROR_ORIGIN = "https://bitplugceo.github.io";
