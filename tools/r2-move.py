#!/usr/bin/env python3
"""Copy the ice hockey records from the old worker's storage to the new one.

The old ice hockey worker ran on the basketball Cloudflare account and kept its data in the bucket
"thebetceobrain", which it shared with basketball. Every ice hockey record (tracker, learning, history,
evidence) is filed under the hockey tracker key, so only keys that contain that key are copied. Basketball's
records are never read or written. Caches are not copied: the new worker rebuilds them.

  python3 tools/r2-move.py list   counts what would be copied (by top-level prefix), copies nothing
  python3 tools/r2-move.py copy   copies those records into the new bucket (overwrites same-named records)

Env: OLD_TOKEN, OLD_ACC, OLD_BUCKET, NEW_TOKEN, NEW_ACC, NEW_BUCKET, MATCH. Prints counts and key prefixes only,
never record contents or tokens.
"""
import json, os, sys, time, urllib.parse, urllib.request, urllib.error
from collections import Counter

API = "https://api.cloudflare.com/client/v4"


def req(method, url, token, body=None, ctype=None, raw=False):
    h = {"Authorization": "Bearer " + token}
    if ctype:
        h["Content-Type"] = ctype
    for attempt in range(5):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, data=body, method=method, headers=h), timeout=60)
            data = r.read()
            return data if raw else json.loads(data or b"{}")
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504) and attempt < 4:
                time.sleep(2 * (attempt + 1)); continue
            msg = e.read()[:300].decode("utf8", "replace")
            raise SystemExit(f"{method} {url.split('/r2/')[-1].split('?')[0][:80]}: HTTP {e.code} {msg}")
        except urllib.error.URLError:
            if attempt < 4:
                time.sleep(2 * (attempt + 1)); continue
            raise


def list_keys(token, acc, bucket):
    out, cursor = [], None
    while True:
        q = {"per_page": "1000"}
        if cursor:
            q["cursor"] = cursor
        d = req("GET", f"{API}/accounts/{acc}/r2/buckets/{bucket}/objects?" + urllib.parse.urlencode(q), token)
        if not d.get("success", True):
            raise SystemExit("list failed: " + json.dumps(d.get("errors"))[:300])
        out += [o for o in (d.get("result") or []) if isinstance(o, dict) and o.get("key")]
        info = d.get("result_info") or {}
        cursor = info.get("cursor")
        if not info.get("is_truncated") or not cursor:
            return out


def obj_url(acc, bucket, key):
    return f"{API}/accounts/{acc}/r2/buckets/{bucket}/objects/" + urllib.parse.quote(key, safe="")


def main():
    mode = (sys.argv[1] if len(sys.argv) > 1 else "list").strip()
    E = {k: os.environ.get(k, "").strip() for k in ("OLD_TOKEN", "OLD_ACC", "OLD_BUCKET", "NEW_TOKEN", "NEW_ACC", "NEW_BUCKET", "MATCH")}
    missing = [k for k, v in E.items() if not v]
    if missing:
        raise SystemExit("missing: " + ", ".join(missing))
    if E["OLD_ACC"] == E["NEW_ACC"] and E["OLD_BUCKET"] == E["NEW_BUCKET"]:
        raise SystemExit("old and new storage are the same: nothing to move")

    allk = list_keys(E["OLD_TOKEN"], E["OLD_ACC"], E["OLD_BUCKET"])
    mine = [o for o in allk if E["MATCH"] in o["key"]]
    print(f"old bucket: {len(allk)} records in all, {len(mine)} are ice hockey records")
    by = Counter(o["key"].split("/")[0].split(":")[0] for o in mine)
    for p, n in sorted(by.items()):
        print(f"  {p}: {n}")
    print(f"  size: {sum(int(o.get('size') or 0) for o in mine) / 1e6:.2f} MB")

    newk = {o["key"]: o for o in list_keys(E["NEW_TOKEN"], E["NEW_ACC"], E["NEW_BUCKET"])}
    print(f"new bucket before: {len(newk)} records ({sum(1 for k in newk if E['MATCH'] in k)} ice hockey)")
    if mode != "copy":
        print("list only: nothing copied")
        return

    done = failed = 0
    for o in mine:
        k = o["key"]
        try:
            data = req("GET", obj_url(E["OLD_ACC"], E["OLD_BUCKET"], k), E["OLD_TOKEN"], raw=True)
            ct = "application/json" if k.endswith(".json") or data[:1] in (b"{", b"[") else "application/octet-stream"
            req("PUT", obj_url(E["NEW_ACC"], E["NEW_BUCKET"], k), E["NEW_TOKEN"], body=data, ctype=ct)
            done += 1
        except SystemExit as e:
            failed += 1
            print("  failed:", str(e)[:200])
        if (done + failed) % 100 == 0:
            print(f"  ... {done + failed}/{len(mine)}")
    after = list_keys(E["NEW_TOKEN"], E["NEW_ACC"], E["NEW_BUCKET"])
    have = sum(1 for o in after if E["MATCH"] in o["key"])
    print(f"copied {done}, failed {failed}; new bucket now holds {have} ice hockey records (old has {len(mine)})")
    if failed or have < len(mine):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
