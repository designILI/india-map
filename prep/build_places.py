#!/usr/bin/env python3
"""Towns, district headquarters and state capitals for the map.

Towns:        Census 2011 Primary Census Abstract, town rows (name, 2011 population, 2011 district).
Where:        (1) the Swachh Bharat Mission (Urban) boundary of the urban local body with the same 2011 town
              code (via bharatlas): a point inside it; else (2) the GeoNames place of the same name (cities500,
              as packaged in geonamescache 3.0.2 on PyPI) that lies inside the town's 2011 district as drawn today.
              A town found by neither is left off the map.
Headquarters: Wikipedia, "List of districts in India" (Headquarters column).
Capitals:     Wikipedia, "List of state and union territory capitals in India" (administrative capital).
              Each is placed on a located town of that name in its district (or state), else on a GeoNames place
              of that name there, else at the coordinates of its Wikipedia article if those lie in the state.

Output: data/places.json
  t     [[lon, lat, name, pop2011 or null, district id, kind], ...]   kind: 0 town, 1 district HQ, 2 state capital
  hq    {district id: index into t}      cap {state_lgd: index into t}
  sources, review (what could not be matched)
"""
from __future__ import annotations

import collections
import difflib
import hashlib
import json
import os
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

import geopandas as gpd
import openpyxl
import pandas as pd
from shapely import wkb
from shapely.geometry import Point

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
WIKI = RAW / "wiki"
UA = {"User-Agent": "map-data-script/1.0 (one-off data download)"}
MIN_POP = 10000  # towns smaller than this are left off unless they are a headquarters or capital
URLS = dict(
    ulbs="https://data.bharatlas.com/boundaries/sbm-ulbs/SBM_ULBs.parquet",
    geonames="https://pypi.org/project/geonamescache/3.0.2/ (data/cities500.json, India rows)",
    hq="https://en.wikipedia.org/wiki/List_of_districts_in_India",
    cap="https://en.wikipedia.org/wiki/List_of_state_and_union_territory_capitals_in_India",
)
WSTATE = {"Andhra Pradesh": 28, "Arunachal Pradesh": 12, "Assam": 18, "Bihar": 10, "Chhattisgarh": 22, "Goa": 30,
          "Gujarat": 24, "Haryana": 6, "Himachal Pradesh": 2, "Jharkhand": 20, "Karnataka": 29, "Kerala": 32,
          "Madhya Pradesh": 23, "Maharashtra": 27, "Manipur": 14, "Meghalaya": 17, "Mizoram": 15, "Nagaland": 13,
          "Odisha": 21, "Punjab": 3, "Rajasthan": 8, "Sikkim": 11, "Tamil Nadu": 33, "Telangana": 36, "Tripura": 16,
          "Uttar Pradesh": 9, "Uttarakhand": 5, "West Bengal": 19, "Andaman and Nicobar": 35,
          "Andaman and Nicobar Islands": 35, "Chandigarh": 4, "Dadra and Nagar Haveli and Daman and Diu": 38,
          "Jammu and Kashmir": 1, "Ladakh": 37, "Lakshadweep": 31, "National Capital Territory of Delhi": 7,
          "Delhi": 7, "Puducherry": 34}
# Wikipedia district name -> map (LGD) district name, where fuzzy matching is not enough
DALIAS = {(18, "Karimganj"): "Sribhumi", (21, "Subarnapur"): "Sonepur", (27, "Ahmednagar"): "Ahilyanagar",
          (27, "Aurangabad"): "Chhatrapati Sambhajinagar", (27, "Osmanabad"): "Dharashiv",
          (23, "Hoshangabad"): "Narmadapuram", (29, "Bijapur"): "Vijayapura", (37, "Leh"): "Leh Ladakh",
          (28, "Nellore"): "Sri Potti Sriramulu Nellore", (10, "East Champaran"): "Purbi Champaran",
          (10, "West Champaran"): "Pashchim Champaran", (3, "Sahibzada Ajit Singh Nagar"): "S.A.S Nagar",
          (12, "Upper Dibang Valley"): "Dibang Valley", (21, "Debagarh"): "Deogarh", (21, "Kendujhar"): "Keonjhar",
          (24, "Kutch"): "Kachchh", (29, "Gadaga"): "Gadag", (9, "Lakhimpur Kheri"): "Kheri",
          (35, "South Andaman"): "South Andamans", (35, "Nicobar"): "Nicobars",
          (18, "Kamrup Metropolitan"): "Kamrup Metro", (22, "Baloda Bazar"): "Balodabazar-Bhatapara",
          (22, "Dantewada"): "Dakshin Bastar Dantewada", (22, "Kanker"): "Uttar Bastar Kanker",
          (29, "Bangalore Rural"): "Bengaluru Rural", (29, "Bangalore Urban"): "Bengaluru Urban", (29, "Mysore"): "Mysuru"}
# headquarters Wikipedia names that the town lists hold under another name for the same place
# (twin or merged municipalities, older spellings). Only the same place, never a different town.
HALIAS = {"Kurukshetra": ["Thanesar"], "Dharwad": ["Hubli-Dharwad"], "Painavu": ["Idukki"],
          "Waidhan": ["Singrauli"], "Boudh": ["Baudhgarh", "Baud"], "Sahibzada Ajit Singh Nagar": ["Mohali"],
          "Sri Muktsar Sahib": ["Muktsar"], "Tarn Taran Sahib": ["Tarn Taran"], "Gopeshwar": ["Chamoli Gopeshwar"],
          "Chinsurah": ["Hugli"], "Bengaluru South": ["Ramanagara"], "Hanamkonda": ["Warangal"]}
# capital names as Wikipedia gives them -> the place to look for
CALIAS = {"Leh Kargil (Joint capital)": ["Leh"], "Pondicherry": ["Puducherry"],
          "Srinagar (summer)Jammu (winter)": ["Srinagar", "Jammu"]}


def H(s: str) -> str:
    s = re.sub(r"<sup.*?</sup>", "", s, flags=re.S)
    s = re.sub(r"<[^>]+>", "", s)
    s = s.replace("&amp;", "&").replace("&#91;", "[").replace("&#93;", "]").replace("&nbsp;", " ")
    return re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", s)).strip()


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\(.*?\)", " ", s)
    s = re.sub(r"\b(district|city|municipal corporation)\b", " ", s)
    return re.sub(r"[^a-z0-9]", "", s)


def clean_town(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"\(.*?\)", " ", s)).strip()


def need(p: Path, url: str) -> Path:
    if not p.exists():
        sys.exit(f"ERROR: {p} missing; download {url} into it. Stopping; no other source is used.")
    return p


WANT: set = set()


def wiki_coords(title: str, cache: dict):
    """coordinates of a Wikipedia article from the cache; otherwise note it for fetch_coords()"""
    if title in cache:
        return cache[title]
    WANT.add(title)
    return None


def fetch_coords(titles, cache: dict):
    """one API request per 50 titles (Wikipedia refuses rapid single requests), following redirects"""
    titles = sorted(titles)
    for k in range(0, len(titles), 50):
        chunk = titles[k:k + 50]
        q = urllib.parse.urlencode(dict(action="query", prop="coordinates", titles="|".join(chunk), redirects=1,
                                        format="json", formatversion=2, colimit="max"))
        for attempt in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request("https://en.wikipedia.org/w/api.php?" + q, headers=UA),
                                            timeout=60) as r:
                    j = json.load(r)
                break
            except Exception as e:
                print(f"  Wikipedia: {e}; waiting")
                time.sleep(30 * (attempt + 1))
        else:
            print("  Wikipedia did not answer; these stay unplaced and are listed for review")
            return
        alias = {}
        for x in j["query"].get("normalized", []) + j["query"].get("redirects", []):
            alias[x["from"]] = x["to"]
        got = {pg["title"]: pg.get("coordinates") for pg in j["query"]["pages"]}
        for t in chunk:
            tt = t
            while tt in alias:
                tt = alias[tt]
            c = got.get(tt)
            cache[t] = [round(c[0]["lon"], 5), round(c[0]["lat"], 5)] if c else None
        time.sleep(3)


def load_geo(p: Path) -> gpd.GeoDataFrame:
    df = pd.read_parquet(p)
    df["geometry"] = df["geometry"].apply(lambda b: wkb.loads(b) if isinstance(b, (bytes, bytearray)) else b)
    return gpd.GeoDataFrame(df, geometry="geometry", crs=4326)


def main():
    pop = json.loads((ROOT / "data" / "population.json").read_text())
    D = {d["id"]: d for d in pop["districts"]}
    # today's districts that hold (part of) each 2011 district
    from11 = collections.defaultdict(set)
    for d in pop["districts"]:
        if d.get("c11"):
            from11[d["c11"]].add(d["id"])
        for f in d.get("from", []):
            from11[f["c11"]].add(d["id"])
    dg = load_geo(next(RAW.glob("LGD_Districts.*.parquet")))[["dist_lgd", "state_lgd", "geometry"]]
    dg = dg[dg.dist_lgd.isin(D)]
    sidx = dg.sindex

    wcache = {}

    def where(lon, lat):
        if (lon, lat) in wcache:
            return wcache[(lon, lat)]
        wcache[(lon, lat)] = r = where0(lon, lat)
        return r

    def where0(lon, lat):
        pt = Point(lon, lat)
        for i in sidx.query(pt, predicate="within"):
            r = dg.iloc[i]
            return int(r.dist_lgd), int(r.state_lgd)
        return None, None

    # --- Census 2011 towns
    towns = {}
    wb = openpyxl.load_workbook(next(RAW.glob("2011-IndiaStateDistSbDistTwn-*.xlsx")), read_only=True)
    for r in wb.active.iter_rows(values_only=True):
        if r[6] == "TOWN":
            t = towns.setdefault(r[3], dict(code=r[3], st11=int(r[0]), d11=int(r[1]), name=clean_town(r[7]), pop=0))
            t["pop"] += r[10]
    print(f"Census 2011 towns: {len(towns)}")

    # location 1: SBM ULB boundary with the same code
    ulb = load_geo(need(RAW / "SBM_ULBs.parquet", URLS["ulbs"]))
    ulb["pt"] = ulb.geometry.make_valid().representative_point()
    ulbpt = {str(r.ulbcode).strip(): (r.pt.x, r.pt.y) for r in ulb.itertuples()}
    # location 2: GeoNames
    gn = json.loads(need(RAW / "geonames" / "IN_cities500.json", URLS["geonames"]).read_text())
    gnames = collections.defaultdict(list)
    for g in gn:
        for n in {g["name"], *g.get("alternatenames", [])}:
            k = norm(n)
            if len(k) >= 3:
                gnames[k].append(g)

    def gn_in(name, ok):
        """GeoNames places called `name` whose point lies in a district accepted by ok(district, state)"""
        out = []
        for g in gnames.get(norm(name), []):
            d, s = where(g["longitude"], g["latitude"])
            if d is not None and ok(d, s):
                out.append((g, d, s))
        return sorted(out, key=lambda x: -(x[0].get("population") or 0))

    placed, thow = [], collections.Counter()
    for t in sorted(towns.values(), key=lambda t: -t["pop"]):
        p = ulbpt.get(t["code"])
        d = s = None
        if p:
            d, s = where(*p)
            ok_st = {D[x]["st"] for x in from11.get(t["d11"], ())}
            if d is not None and ok_st and D[d]["st"] not in ok_st:
                d = None  # the code points to another state: do not trust it
            if d is not None:
                thow["sbm"] += 1
        if d is None:
            ok11 = from11.get(t["d11"], set())
            hit = gn_in(t["name"], lambda dd, ss: dd in ok11)
            if hit:
                g, d, s = hit[0]
                p = (g["longitude"], g["latitude"])
                thow["geonames"] += 1
        if d is None:
            thow["not found"] += 1
            continue
        placed.append([round(p[0], 4), round(p[1], 4), t["name"], t["pop"], d, 0, s])
    print("towns located:", dict(thow))

    # --- Wikipedia headquarters
    page = json.loads(need(WIKI / "List_of_districts_in_India.json", URLS["hq"]).read_text())["parse"]
    text = page["text"]
    heads = [(m.start(), H(m.group(1))) for m in re.finditer(r"<h[234][^>]*>(.*?)</h[234]>", text, re.S)]
    rows = []
    for m in re.finditer(r'<table class="wikitable.*?</table>', text, re.S):
        tb = m.group(0)
        if "Headquarters" not in [H(h) for h in re.findall(r"<th[^>]*>(.*?)</th>", tb, re.S)]:
            continue
        st = WSTATE[re.sub(r"\s*\([A-Z]{2}\)$", "", [h for h in heads if h[0] < m.start()][-1][1])]
        for row in re.findall(r"<tr>(.*?)</tr>", tb, re.S):
            c = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
            if len(c) >= 4:
                link = re.search(r'href="/wiki/([^"#]+)"', c[3])
                rows.append(dict(st=st, district=H(c[2]), hq=H(c[3]),
                                 title=urllib.parse.unquote(link.group(1)).replace("_", " ") if link else None))
    # match to map districts: alias, exact, then close spelling within the state
    names = collections.defaultdict(dict)
    for d in pop["districts"]:
        k = norm(d["name"])
        if d["st"] == 7:
            k = k.replace("delhi", "")
        names[d["st"]][k] = d["id"]
    fuzzy, unmatched = [], []
    for r in rows:
        k = norm(DALIAS.get((r["st"], r["district"]), r["district"]))
        if r["st"] == 7:
            k = k.replace("delhi", "")
        did = names[r["st"]].get(k)
        if did is None:
            m = difflib.get_close_matches(k, list(names[r["st"]]), n=1, cutoff=0.8)
            if m:
                did = names[r["st"]][m[0]]
                fuzzy.append(f'{r["district"]} -> {D[did]["name"]}')
        r["did"] = did
        if did is None:
            unmatched.append(f'{r["district"]} ({r["st"]})')
    print("district names matched by close spelling:", fuzzy)
    print("Wikipedia districts not on the map:", unmatched)

    cache_p = WIKI / "coords.json"
    cache = json.loads(cache_p.read_text()) if cache_p.exists() else {}
    base = [t[:] for t in placed]
    fuzzy_hq = []
    for pass_no in (1, 2):
        placed = [t[:] for t in base]
        fuzzy_hq.clear()
        by_d, by_s = collections.defaultdict(list), collections.defaultdict(list)
        for i, t in enumerate(placed):
            by_d[t[4]].append(i)
            by_s[t[6]].append(i)

        def add(lon, lat, name, d, s):
            placed.append([round(lon, 4), round(lat, 4), name, None, d, 0, s])
            by_d[d].append(len(placed) - 1)
            by_s[s].append(len(placed) - 1)
            return len(placed) - 1

        def place(name, title, st, did):
            n = norm(name)
            for pool in ([by_d[did]] if did else []) + [by_s[st]]:
                hit = [i for i in pool if norm(placed[i][2]) == n]
                if hit:
                    return max(hit, key=lambda i: placed[i][3] or 0), "town"
            hit = gn_in(name, (lambda dd, ss: dd == did) if did else (lambda dd, ss: ss == st))
            if not hit and did:
                hit = gn_in(name, lambda dd, ss: ss == st)
            if hit:
                g, d, s = hit[0]
                return add(g["longitude"], g["latitude"], name, d, s), "geonames"
            if did:  # close spelling, within the district only
                cands = {norm(placed[i][2]): ("t", i) for i in by_d[did]}
                for k2, gl in gnames.items():
                    if abs(len(k2) - len(n)) <= 3 and k2[:2] == n[:2]:
                        for g in gl:
                            if where(g["longitude"], g["latitude"])[0] == did:
                                cands.setdefault(k2, ("g", g))
                m = difflib.get_close_matches(n, list(cands), n=1, cutoff=0.8)
                if m:
                    kind_, v = cands[m[0]]
                    fuzzy_hq.append(f"{name} ~ {m[0]}")
                    if kind_ == "t":
                        return v, "town (close spelling)"
                    return add(v["longitude"], v["latitude"], name, did, st), "geonames (close spelling)"
            c = wiki_coords(title, cache) if title else None
            if c:
                d, s = where(*c)
                if s == st:
                    return add(c[0], c[1], name, d, s), "wikipedia"
                return None, "wikipedia point outside state"
            return None, "not found"

        hq, unplaced, how = {}, [], collections.Counter()
        for r in rows:
            if r["did"] is None:
                continue
            i, h = place(r["hq"], r["title"], r["st"], r["did"])
            for alt in (HALIAS.get(r["hq"], []) if i is None else []):
                i, h2 = place(alt, None, r["st"], r["did"])
                if i is not None:
                    h = h2 + " (other name)"
                    fuzzy_hq.append(f'{r["hq"]} = {alt}')
                    break
            how[h] += 1
            if i is None:
                unplaced.append(f'{r["hq"]} (HQ of {r["district"]}): {h}')
            elif r["did"] not in hq:
                hq[r["did"]] = i
        cache_p.write_text(json.dumps(cache, indent=0, sort_keys=True))
        print("HQ placed by:", dict(how))
        print("HQ not placed:", unplaced)

        html = need(WIKI / "caps.html", URLS["cap"]).read_text()
        cap, capmiss = {}, []
        for m in list(re.finditer(r'<table[^>]*class="wikitable.*?</table>', html, re.S))[:2]:
            for row in re.findall(r"<tr[^>]*>(.*?)</tr>", m.group(0), re.S)[1:]:
                c = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, re.S)
                if len(c) < 2:
                    continue
                sname, name = H(c[0]), H(c[1])
                st = WSTATE.get(sname)
                if st is None:
                    capmiss.append(f"{sname}: state not recognised")
                    continue
                link = re.search(r'href="\./([^"#]+)"', c[1])
                for nm in CALIAS.get(name, [name]):
                    i, h = place(nm, urllib.parse.unquote(link.group(1)).replace("_", " ") if link and nm == name else None, st, None)
                    if i is None:  # a capital outside the state (Chandigarh for Punjab and Haryana)
                        hit = [j for j, t in enumerate(placed) if norm(t[2]) == norm(nm) and t[5] != 0 or norm(t[2]) == norm(nm)]
                        i = max(hit, key=lambda j: placed[j][3] or 0) if hit else None
                    if i is None:
                        capmiss.append(f"{nm} ({sname}): {h}")
                        continue
                    cap.setdefault(st, [])
                    if i not in cap[st]:
                        cap[st].append(i)
        cache_p.write_text(json.dumps(cache, indent=0, sort_keys=True))
        print(f"capitals: {len(cap)}", {st: [placed[i][2] for i in v] for st, v in sorted(cap.items())}, "not placed:", capmiss)
        if pass_no == 1 and WANT and not os.environ.get("NOWIKI"):
            print(f"fetching Wikipedia coordinates for {len(WANT)} places")
            fetch_coords(WANT, cache)
            cache_p.write_text(json.dumps(cache, indent=0, sort_keys=True))
            WANT.clear()
            continue
        break

    for i in hq.values():
        placed[i][5] = 1
    for v in cap.values():
        for i in v:
            placed[i][5] = 2
    # keep towns of at least MIN_POP, and every HQ / capital
    keep = [i for i, t in enumerate(placed) if t[5] or (t[3] or 0) >= MIN_POP]
    new = {o: n for n, o in enumerate(keep)}
    no_hq = [f'{D[d]["name"]} ({D[d]["state"]})' for d in D if d not in hq]
    out = dict(
        t=[placed[i][:6] for i in keep],
        hq={str(k): new[v] for k, v in sorted(hq.items())}, cap={str(k): [new[i] for i in v] for k, v in sorted(cap.items())},
        min_pop=MIN_POP,
        sources=dict(
            towns="Census of India 2011, Primary Census Abstract (town rows)",
            ulbs=dict(url=URLS["ulbs"], sha256=hashlib.sha256((RAW / "SBM_ULBs.parquet").read_bytes()).hexdigest()),
            geonames=dict(url=URLS["geonames"], licence="CC BY 4.0, GeoNames (geonames.org)"),
            hq=dict(url=URLS["hq"], revision=page["revid"]),
            capitals=dict(url=URLS["cap"], revision=re.search(r"revision/(\d+)", html).group(1))),
        review=dict(districts_not_on_map=unmatched, fuzzy=fuzzy, hq_close_spelling=fuzzy_hq, hq_not_placed=unplaced, capitals_not_placed=capmiss,
                    map_districts_without_hq=no_hq, towns_located=dict(thow)))
    (ROOT / "data" / "places.json").write_text(json.dumps(out, separators=(",", ":"), ensure_ascii=False))
    print(f"map districts with no HQ: {len(no_hq)} {no_hq}")
    print(f"places.json: {len(keep)} points ({sum(1 for i in keep if placed[i][5] == 1)} HQ, "
          f"{sum(1 for i in keep if placed[i][5] == 2)} capitals), {(ROOT / 'data' / 'places.json').stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
