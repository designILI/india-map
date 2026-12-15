#!/usr/bin/env python3
"""Wikipedia's sports venues in one state, with coordinates -> data/raw/wiki/grounds_<name>.json
(default Sikkim; for another state: fetch_wiki_grounds.py assam Assam 89.681 96.038 24.116 27.991)

Reads the category "Sports venues in <State>" and its sub-categories, and a search for stadiums and
grounds in the state, through the MediaWiki API (en.wikipedia.org), one request at a time. Wikipedia
limits how often a client may ask: on HTTP 429 the script waits as long as it is told (at least a
minute, longer each time) and tries again. Every answer is kept in data/raw/wiki/api/, so a second
run asks Wikipedia nothing. Text from Wikipedia is CC BY-SA 4.0; only titles and coordinates are used.

If the API keeps refusing (it rate-limits shared cloud addresses), run with --html: the same category
pages, search and articles are read as ordinary Wikipedia pages instead (one every few seconds, kept in
data/raw/wiki/html/), and each article's coordinates are taken from its page.
"""
import json, re, sys, time, hashlib, html as H, urllib.parse, urllib.request, urllib.error
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "wiki"; CACHE = RAW / "api"; CACHE.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "pitchmap-data-build/1.0 (research script)"}

def api(**q):
    q = {"action": "query", "format": "json", **q}; url = "https://en.wikipedia.org/w/api.php?" + urllib.parse.urlencode(q)
    f = CACHE / (hashlib.sha1(url.encode()).hexdigest()[:16] + ".json")
    if f.exists(): return json.loads(f.read_text())
    for attempt in range(10):
        try:
            body = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read(); f.write_bytes(body); time.sleep(20); return json.loads(body)
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            w = max(int(e.headers.get("Retry-After") or 0), 60 * (attempt + 1)); print("  Wikipedia asks to wait; waiting", w, "s", flush=True); time.sleep(w)
    raise SystemExit("Wikipedia kept refusing; run again later (answers so far are kept)")

HTML = "--html" in sys.argv; sys.argv = [a for a in sys.argv if a != "--html"]
HCACHE = RAW / "html"; HCACHE.mkdir(parents=True, exist_ok=True)

def page(url):
    f = HCACHE / (hashlib.sha1(url.encode()).hexdigest()[:16] + ".html")
    if f.exists(): return f.read_text()
    for attempt in range(10):
        try:
            body = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read().decode(); f.write_text(body); time.sleep(4); return body
        except urllib.error.HTTPError as e:
            if e.code == 404: f.write_text(""); return ""
            if e.code != 429: raise
            w = max(int(e.headers.get("Retry-After") or 0), 60 * (attempt + 1)); print("  Wikipedia asks to wait; waiting", w, "s", flush=True); time.sleep(w)
    raise SystemExit("Wikipedia kept refusing; run again later (answers so far are kept)")

def wiki(t): return "https://en.wikipedia.org/wiki/" + urllib.parse.quote(t.replace(" ", "_"))
def links(body, div):  # titles linked inside <div id=div>, up to the next category section
    i = body.find(f'id="{div}"')
    if i < 0: return []
    j = min([k for k in (body.find('id="mw-pages"', i + 5), body.find('class="printfooter"', i), body.find('id="catlinks"', i)) if k > 0] or [len(body)])
    return [H.unescape(t) for t in re.findall(r'<a href="/wiki/[^"#?]+" title="([^"]+)"', body[i:j])]
def coords(t):
    m = re.search(r'class="geo"[^>]*>\s*(-?[\d.]+)\s*;\s*(-?[\d.]+)', page(wiki(t)))
    return {"lat": float(m.group(1)), "lon": float(m.group(2))} if m else None

NAME, STATE, X0, X1, Y0, Y1 = (sys.argv[1], sys.argv[2], *map(float, sys.argv[3:7])) if len(sys.argv) > 6 else ("sikkim", "Sikkim", 88.0, 88.95, 27.0, 28.2)
pages, cats, seen = {}, [f"Category:Sports venues in {STATE}"], set()
WORDS = ("stadium", "ground", "maidan", "arena")
if HTML:
    while cats:
        c = cats.pop(0)
        if c in seen: continue
        seen.add(c); print("category", c, flush=True); body = page(wiki(c))
        cats += [t for t in links(body, "mw-subcategories") if t.startswith("Category:")]
        for t in links(body, "mw-pages"):
            co = coords(t)
            if co: pages[t] = co
    print("search", flush=True)
    q = urllib.parse.urlencode({"search": f'stadium OR ground OR maidan "{STATE}"', "fulltext": 1, "limit": 50, "ns0": 1})
    body = page("https://en.wikipedia.org/w/index.php?" + q)
    for t in dict.fromkeys(H.unescape(t) for t in re.findall(r'class="mw-search-result-heading"><a href="[^"]+" title="([^"]+)"', body)):
        if t in pages or not any(w in t.lower() for w in WORDS): continue
        co = coords(t)
        if co and Y0 <= co["lat"] <= Y1 and X0 <= co["lon"] <= X1: pages[t] = co
else:
    while cats:
        c = cats.pop(0)
        if c in seen: continue
        seen.add(c); print("category", c, flush=True)
        d = api(generator="categorymembers", gcmtitle=c, gcmlimit=100, gcmtype="page|subcat", prop="coordinates", colimit=100)
        for p in d.get("query", {}).get("pages", {}).values():
            if p["ns"] == 14: cats.append(p["title"])
            elif p.get("coordinates"): pages[p["title"]] = p["coordinates"][0]
    print("search", flush=True)
    d = api(generator="search", gsrsearch=f'stadium OR ground OR maidan "{STATE}"', gsrlimit=50, prop="coordinates", colimit=100)
    for p in d.get("query", {}).get("pages", {}).values():
        co = (p.get("coordinates") or [None])[0]; t = p["title"]
        if co and Y0 <= co["lat"] <= Y1 and X0 <= co["lon"] <= X1 and any(w in t.lower() for w in ("stadium", "ground", "maidan", "arena")): pages[t] = co
out = [{"title": t, "lat": round(c["lat"], 6), "lon": round(c["lon"], 6)} for t, c in sorted(pages.items())]
(RAW / f"grounds_{NAME}.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
print(len(out), "venues:", ", ".join(o["title"] for o in out))
