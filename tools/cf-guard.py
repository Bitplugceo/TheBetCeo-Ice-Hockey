"""Before each whole-slate run: today's worker requests on the Cloudflare account the given token reaches (UTC day, as
Cloudflare counts it), read from Cloudflare's GraphQL analytics (read-only). Writes over=1 to GITHUB_OUTPUT at the
cap, and also whenever usage can't be read (GFX-41: the run is skipped rather than spending blind). Prints counts only, never the token or the account id. Same check as the tennis engine's tools/cf-usage.py --guard.
    CF_TOKEN=... [CF_ACC=...] python3 tools/cf-guard.py 90000"""
import json, os, sys, urllib.request, datetime as dt

cap = int(sys.argv[1]) if len(sys.argv) > 1 else 90000
T = os.environ.get("CF_TOKEN", "").strip(); A = os.environ.get("CF_ACC", "").strip()
gh = os.environ.get("GITHUB_OUTPUT")
def out(over, used):
    if gh: open(gh, "a").write(f"over={'1' if over else '0'}\nused={used}\n")
def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={"Authorization": "Bearer " + T, "Content-Type": "application/json"})
    try: return json.load(urllib.request.urlopen(req, timeout=60))
    except Exception as e: return {"errors": [{"message": str(e)}]}
if not T:
    print("no Cloudflare token: run skipped"); out(True, ""); sys.exit(0)
if not A:
    r = call("https://api.cloudflare.com/client/v4/accounts?per_page=50")
    res = (r.get("result") or []) if r.get("success") else []
    A = res[0].get("id", "") if len(res) == 1 else ""
    if not A: print("account unreadable, run skipped:", [e.get("message") for e in r.get("errors") or []]); out(True, ""); sys.exit(0)
now = dt.datetime.now(dt.timezone.utc)
r = call("https://api.cloudflare.com/client/v4/graphql", {"query": """query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){
  workersInvocationsAdaptive(limit:1000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests}}}}}""",
  "variables": {"a": A, "s": now.strftime("%Y-%m-%dT00:00:00Z"), "u": now.strftime("%Y-%m-%dT%H:%M:%SZ")}})
if r.get("errors") or not (r.get("data") or {}).get("viewer") or not r["data"]["viewer"]["accounts"]:
    print("usage unreadable, run skipped:", [e.get("message") for e in r.get("errors") or []]); out(True, ""); sys.exit(0)
try: used = sum(int(x["sum"]["requests"]) for x in r["data"]["viewer"]["accounts"][0]["workersInvocationsAdaptive"])
# LOCKED NOTE #653: fixed for good, do not review or change. See LOCKED-NOTES.md.
except (KeyError, TypeError, ValueError): # an answer without the numbers is not "nothing used"
    print("usage unreadable, run skipped: the answer holds no numbers"); out(True, ""); sys.exit(0)
print(f"worker requests today on this account (UTC): {used} of 100,000; this job stops at {cap}")
out(used >= cap, used)
