#!/usr/bin/env python3
"""
Data prep for the India states-and-districts map.

Sources (all downloaded once into data/raw/ and checked by SHA256):
  Boundaries   bharatlas "Districts (2026)", release bharatlas-lgd_districts-2026.12
               (Local Government Directory map as drawn by NIC Bharatmaps).
               Credit: "Boundaries: LGD / NIC Bharatmaps via bharatlas".
  Sub-districts bharatlas LGD sub-districts (NIC Bharatmaps, Dec 2023, compiled by ramSeraph,
               CC0), used only to trace which 2011 district each new district came from.
  Population   Census of India 2011, "Basic Population Figures of India/State/District/
               Sub-District/Village - 2011" (2011-IndiaStateDistSbDistTwn-0000.xlsx), ORGI.
  Projection   "Population Projections for India and States 2011-2036", Report of the
               Technical Group on Population Projections, National Commission on Population,
               MoHFW (2019/2020), Table 8: projected total population as on 1 March, 2026.

Usage:
  python prep/build_data.py              # build data/ and index.html
  python prep/build_data.py --simplify 200

Requires: geopandas pyarrow shapely openpyxl pdfplumber; mapshaper on PATH.
"""
from __future__ import annotations

import argparse, hashlib, json, re, shutil, subprocess, sys, tempfile, urllib.request
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data"
UA = {"User-Agent": "Mozilla/5.0 (compatible; india-map-prep/1.0)"}

SOURCES = {
    "districts": dict(
        url="https://data.bharatlas.com/admin/districts/LGD_Districts.cca2669d.parquet",
        file="LGD_Districts.cca2669d.parquet",
        sha="836b059b0505c33c839ccf302459f0651fc5d1b49993660858b49864c84371c0",
        note="bharatlas-lgd_districts-2026.12 (sha256 from the release manifest)"),
    "subdistricts": dict(
        url="https://data.bharatlas.com/admin/subdistricts/LGD_Subdistricts.1beccd3c.parquet",
        file="LGD_Subdistricts.1beccd3c.parquet",
        sha="90f3cd6fdf95e3df9a07755677fcc7a507a77d4d1b2985d2c715ad71bf64fdd6",  # as downloaded 2026-12-13 (no published checksum)
        note="bharatlas LGD sub-districts (NIC Bharatmaps, Dec 2023)"),
    "census": dict(
        url="https://censusindia.gov.in/nada/index.php/catalog/42559/download/46185",
        file="2011-IndiaStateDistSbDistTwn-0000.xlsx",
        sha="da487f7a1181fd9f43ccf354a8b5864ffca5920fc82b5183d644d483445cb380",
        note="Census of India 2011, Basic Population Figures (catalog 42559)"),
    "projection": dict(
        url="https://nhm.gov.in/New_Updates_2018/Report_Population_Projection_2019.pdf",
        file="Report_Population_Projection_2019.pdf",
        sha="9a9031c9c75d609e03ab94ce0ac6115cb9d8a9ab82d1b18a47b78e90ae01331b",
        note="Technical Group on Population Projections, 2011-2036 (NCP, MoHFW)"),
}
PINS = ROOT / "prep" / "pins.json"
# LGD districts in Pakistan-occupied Jammu & Kashmir: Census 2011 did not enumerate them
NOT_ENUMERATED = {"Muzaffarabad", "Mirpur"}   # sha256 of each download, written on first run when not known above

# Table 8, "Projected Total Population by Sex as on 1st March", columns per page (Persons
# columns, left to right). Some printed headers wrap, so the order is stated here.
PROJ_PAGES = {
    47: ["INDIA", "JAMMU & KASHMIR", "HIMACHAL PRADESH"],
    48: ["PUNJAB", "HARYANA", "NCT OF DELHI"],
    49: ["RAJASTHAN", "UTTAR PRADESH", "BIHAR"],
    50: ["ASSAM", "WEST BENGAL", "JHARKHAND"],
    51: ["ODISHA", "CHHATTISGARH", "MADHYA PRADESH"],
    52: ["GUJARAT", "MAHARASHTRA", "ANDHRA PRADESH"],
    53: ["KARNATAKA", "KERALA", "TAMIL NADU"],
    54: ["CHANDIGARH", "UTTARAKHAND", "SIKKIM"],
    55: ["ARUNACHAL PRADESH", "NAGALAND", "MANIPUR"],
    56: ["MIZORAM", "TRIPURA", "MEGHALAYA"],
    57: ["DAMAN & DIU", "DADRA & NAGAR HAVELI", "GOA"],
    58: ["LAKSHADWEEP", "PUDUCHERRY", "ANDAMAN & NICOBAR ISLANDS"],
    59: ["TELANGANA", "LADAKH"],
}
# projection names -> LGD state_lgd (DNH and Daman & Diu merged in 2020: summed)
PROJ_TO_LGD = {
    "JAMMU & KASHMIR": 1, "HIMACHAL PRADESH": 2, "PUNJAB": 3, "CHANDIGARH": 4, "UTTARAKHAND": 5,
    "HARYANA": 6, "NCT OF DELHI": 7, "RAJASTHAN": 8, "UTTAR PRADESH": 9, "BIHAR": 10, "SIKKIM": 11,
    "ARUNACHAL PRADESH": 12, "NAGALAND": 13, "MANIPUR": 14, "MIZORAM": 15, "TRIPURA": 16,
    "MEGHALAYA": 17, "ASSAM": 18, "WEST BENGAL": 19, "JHARKHAND": 20, "ODISHA": 21,
    "CHHATTISGARH": 22, "MADHYA PRADESH": 23, "GUJARAT": 24, "DAMAN & DIU": 38,
    "DADRA & NAGAR HAVELI": 38, "MAHARASHTRA": 27, "ANDHRA PRADESH": 28, "KARNATAKA": 29, "GOA": 30,
    "LAKSHADWEEP": 31, "KERALA": 32, "TAMIL NADU": 33, "PUDUCHERRY": 34,
    "ANDAMAN & NICOBAR ISLANDS": 35, "TELANGANA": 36, "LADAKH": 37,
}


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def sha256(p: Path) -> str:
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()


def fetch(key: str) -> Path:
    s = SOURCES[key]
    dest = RAW / s["file"]
    if not dest.exists():
        RAW.mkdir(parents=True, exist_ok=True)
        log(f"  downloading {s['url']}")
        tmp = dest.with_suffix(dest.suffix + ".part")
        try:
            with urllib.request.urlopen(urllib.request.Request(s["url"], headers=UA), timeout=300) as r, open(tmp, "wb") as f:
                shutil.copyfileobj(r, f, 1 << 20)
        except Exception as e:  # noqa: BLE001
            tmp.unlink(missing_ok=True)
            sys.exit(f"ERROR: could not download {s['url']}: {e}\nStopping; no other source is substituted.")
        tmp.rename(dest)
    pins = json.loads(PINS.read_text()) if PINS.exists() else {}
    want = pins.get(key) or s["sha"]
    got = sha256(dest)
    if want and got != want:
        sys.exit(f"ERROR: checksum mismatch for {dest.name}\n  expected {want}\n  got      {got}")
    if not want:
        pins[key] = got
        PINS.write_text(json.dumps(pins, indent=1) + "\n")
        log(f"  pinned {key} sha256 {got[:16]}… in prep/pins.json")
    log(f"  {dest.name}: sha256 OK ({got[:16]}…)")
    return dest


def mapshaper(*args):
    exe = shutil.which("mapshaper") or sys.exit("ERROR: mapshaper not found (npm install -g mapshaper)")
    r = subprocess.run([exe, *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"mapshaper failed: {' '.join(args)}\n{r.stderr}")


def read_geo(path: Path):
    import geopandas as gpd
    try:
        g = gpd.read_parquet(path)
    except Exception:
        import pyarrow.parquet as pq, shapely
        t = pq.read_table(path).to_pandas()
        g = gpd.GeoDataFrame(t.drop(columns=["geometry"]), geometry=shapely.from_wkb(t["geometry"]), crs="EPSG:4326")
    return g if g.crs else g.set_crs("EPSG:4326")


def parse_projection(pdf_path: Path) -> dict:
    import pdfplumber
    out = {}
    num = lambda s: int(s.replace(",", ""))
    with pdfplumber.open(pdf_path) as pdf:
        for page, names in PROJ_PAGES.items():
            text = pdf.pages[page - 1].extract_text()
            assert "as on 1st March" in text and "Projected Total Population" in text, f"page {page} is not Table 8"
            lines = text.splitlines()
            rows = {}
            for i, l in enumerate(lines):
                for y in ("2011", "2026"):
                    if l.strip() == y:
                        rows[y] = lines[i + 1].split()
                    elif l.startswith(y + " "):
                        rows[y] = l.split()[1:]
            for k, name in enumerate(names):
                out[name] = {y: num(rows[y][3 * k]) * 1000 for y in ("2011", "2026")}  # Persons, '000
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--simplify", type=float, default=250, help="mapshaper simplification interval in metres (default %(default)s)")
    ap.add_argument("--no-bake", action="store_true")
    args = ap.parse_args()

    import geopandas as gpd, pandas as pd

    log("1. downloads")
    p_d, p_s, p_c, p_p = (fetch(k) for k in ("districts", "subdistricts", "census", "projection"))

    log("2. census 2011")
    cen = pd.read_excel(p_c, sheet_name="Data", dtype=str, usecols=["State", "District", "Subdistt", "Town/Village", "Level", "Name", "TRU", "TOT_P"])
    cen = cen[cen.TRU == "Total"].copy()
    cen["TOT_P"] = cen.TOT_P.astype(int)
    india_2011 = int(cen[cen.Level == "India"].TOT_P.iloc[0])
    cdist = cen[cen.Level == "DISTRICT"].copy()
    cdist["code"] = cdist.District.astype(int)
    cdist = cdist.set_index("code")
    cstate = cen[cen.Level == "STATE"].set_index(cen[cen.Level == "STATE"].State.astype(int))
    csub = cen[cen.Level == "SUB-DISTRICT"]
    sub_to_dist = {int(r.Subdistt): int(r.District) for r in csub.itertuples()}
    log(f"  {len(cdist)} districts, {len(cstate)} states, India {india_2011:,}")

    log("3. boundaries")
    d = read_geo(p_d)
    d = d[d.geometry.notna()].copy()
    d["dist_lgd"] = d.dist_lgd.astype(int); d["state_lgd"] = d.state_lgd.astype(int)
    d["lgd_code"] = d.dist_lgd  # as published (0 for the two PoK districts)
    nocode = d.dist_lgd <= 0
    d.loc[nocode, "dist_lgd"] = -pd.to_numeric(d.loc[nocode, "dtcode11"]).astype(int)  # stable unique id, not an LGD code
    d["dt11"] = pd.to_numeric(d.dtcode11, errors="coerce").astype("Int64")
    s = read_geo(p_s)
    s = s.drop(columns="geometry")
    s["now"] = pd.to_numeric(s.dist_lgd_now, errors="coerce").fillna(pd.to_numeric(s.dist_lgd, errors="coerce")).astype("Int64")
    s["sd11"] = pd.to_numeric(s.sdtcode11, errors="coerce").astype("Int64")
    s["d11"] = s.sd11.map(lambda v: sub_to_dist.get(int(v)) if pd.notna(v) else None)

    # 2011 district -> current districts it now lies in (by its 2011 sub-districts)
    went = defaultdict(Counter)
    for r in s.itertuples():
        if pd.notna(r.d11) and pd.notna(r.now):
            went[int(r.d11)][int(r.now)] += 1
    # current district -> 2011 districts its sub-districts came from
    came = defaultdict(Counter)
    for r in s.itertuples():
        if pd.notna(r.d11) and pd.notna(r.now):
            came[int(r.now)][int(r.d11)] += 1

    name_of = dict(zip(d.dist_lgd, d.dtname))
    rows, issues = [], []
    dt11_used = Counter(int(v) for v in d.dt11.dropna() if int(v) in cdist.index)
    for r in d.itertuples():
        code = int(r.dt11) if pd.notna(r.dt11) else None
        rec = dict(id=int(r.dist_lgd), lgd=int(r.lgd_code) or None, name=r.dtname, state=r.stname, st=int(r.state_lgd))
        if code in cdist.index and dt11_used[code] == 1:
            rec.update(p11=int(cdist.loc[code, "TOT_P"]), c11=code, n11=cdist.loc[code, "Name"].strip())
            new_ids = set(d.dist_lgd[~d.dt11.isin(list(cdist.index)) | d.dt11.isna()])
            moved = [name_of[k] for k in went.get(code, {}) if k != r.dist_lgd and k in new_ids]
            if moved:
                rec["moved"] = sorted(moved)        # parts of the 2011 district now in these districts
        else:
            par = [k for k, _ in came.get(r.dist_lgd, Counter()).most_common()]
            rec["from"] = [dict(n11=cdist.loc[k, "Name"].strip(), p11=int(cdist.loc[k, "TOT_P"]), c11=int(k)) for k in par if k in cdist.index]
            if r.dtname in NOT_ENUMERATED:
                rec["noncensus"] = True             # Census 2011 did not enumerate this area
            elif not rec["from"]:
                issues.append(f"{r.dtname} ({r.stname}): created after 2011, parent district not traced")
        rows.append(rec)
    dpop = pd.DataFrame(rows)
    unmapped = sorted(set(cdist.index) - set(dt11_used))
    for c in unmapped:
        issues.append(f"2011 district {cdist.loc[c, 'Name'].strip()} ({c}) has no current district carrying its code")

    # 2011 state totals for today's states: each 2011 district counted once, in the state
    # where most of its 2011 sub-districts are today (or of the district carrying its code)
    st_of_dist = dict(zip(d.dist_lgd, d.state_lgd))
    home = {}
    for c in cdist.index:
        carriers = d[d.dt11 == c]
        if len(carriers):
            home[c] = int(carriers.state_lgd.iloc[0])
        elif went.get(c):
            home[c] = Counter({st_of_dist[k]: n for k, n in went[c].items() if k in st_of_dist}).most_common(1)[0][0]
    st_2011 = Counter()
    # count by 2011 sub-district where it can be placed (catches transfers between states,
    # e.g. Khammam mandals moved to Andhra Pradesh in 2014), else by whole district
    sub_state = {}
    for r in s.itertuples():
        if pd.notna(r.sd11) and pd.notna(r.now) and int(r.now) in st_of_dist:
            sub_state.setdefault(int(r.sd11), Counter())[st_of_dist[int(r.now)]] += 1
    placed = Counter()
    for r in csub.itertuples():
        sc, dc = int(r.Subdistt), int(r.District)
        st = sub_state[sc].most_common(1)[0][0] if sc in sub_state else home.get(dc)
        if st is not None:
            st_2011[st] += int(r.TOT_P); placed[dc] += int(r.TOT_P)
    missing11 = 0
    for c in cdist.index:  # districts whose sub-districts were not all placed: rest goes to home state
        rest = int(cdist.loc[c, "TOT_P"]) - placed[c]
        if rest and c in home:
            st_2011[home[c]] += rest
        elif rest:
            missing11 += rest

    log("4. projections (Table 8, 1 March 2026)")
    proj = parse_projection(p_p)
    assert abs(proj["INDIA"]["2011"] - india_2011) < 1000, "projection base does not match census"
    p26 = Counter()
    for name, v in proj.items():
        if name != "INDIA":
            p26[PROJ_TO_LGD[name]] += v["2026"]
    st_names = d.groupby("state_lgd").stname.first().to_dict()
    states = []
    for st, nm in sorted(st_names.items(), key=lambda kv: kv[1]):
        rec = dict(id=int(st), name=nm, p11=st_2011.get(st), p26=p26.get(st), districts=int((d.state_lgd == st).sum()))
        c = cstate.loc[st] if st in cstate.index else None
        if c is not None and int(c.TOT_P) != rec["p11"]:
            rec["note11"] = f"Census 2011 counted {c.Name.strip().title()} as {int(c.TOT_P):,} within its 2011 boundaries. This figure is the 2011 count for today's area."
        elif c is None:
            rec["note11"] = "Not a separate state or UT in 2011. This figure is the 2011 count for its area."
        undrawn = [cdist.loc[k, "Name"].strip() for k in unmapped if home.get(k) == st]
        if undrawn:
            rec["note11"] = (rec.get("note11", "") + f" Census 2011 districts {' and '.join(undrawn)} are not drawn on the LGD map; their people are in this total.").strip()
        states.append(rec)

    log("5. simplify")
    tmp = Path(tempfile.mkdtemp(prefix="indiamap_"))
    keep = d[["dist_lgd", "state_lgd", "dtname", "stname", "geometry"]].rename(columns={"dist_lgd": "id", "state_lgd": "st", "dtname": "n"})
    keep[["id", "st", "n", "geometry"]].to_file(tmp / "d.geojson", driver="GeoJSON")
    mapshaper("-i", str(tmp / "d.geojson"), "name=districts",
              "-simplify", f"interval={args.simplify}", "keep-shapes",
              "-clean", "-filter-islands", "min-area=0.5km2", "remove-empty",
              "-o", str(tmp / "ds.json"), "format=geojson")
    mapshaper("-i", str(tmp / "ds.json"), "name=districts",
              "-dissolve", "st", "+", "name=states",
              "-target", "districts,states",
              "-o", str(OUT / "india.topo.json"), "format=topojson", "quantization=200000", "target=*")
    shutil.rmtree(tmp, ignore_errors=True)
    kb = (OUT / "india.topo.json").stat().st_size / 1024
    log(f"  data/india.topo.json {kb:.0f} KB")

    pins = json.loads(PINS.read_text()) if PINS.exists() else {}
    meta = dict(
        credit="Boundaries: LGD / NIC Bharatmaps via bharatlas",
        pop_credit="Population: Census of India 2011 (ORGI); 2026 projection: Technical Group on Population Projections, National Commission on Population, MoHFW (2020), Table 8, as on 1 March",
        release="bharatlas-lgd_districts-2026.12", india_2011=india_2011, india_2026=proj["INDIA"]["2026"],
        sources={k: dict(url=v["url"], note=v["note"], sha256=pins.get(k, v["sha"])) for k, v in SOURCES.items()},
        simplify_m=args.simplify)
    pop = dict(meta=meta, states=states, districts=rows)
    (OUT / "population.json").write_text(json.dumps(pop, ensure_ascii=False, indent=0))

    # ---------------- report ----------------
    print(f"\nStates and UTs ({len(states)}), population")
    print(f"{'state / UT':<42} {'districts':>9} {'Census 2011':>15} {'Proj. 2026':>15}")
    print("-" * 85)
    for r in states:
        print(f"{r['name']:<42} {r['districts']:>9} {r['p11'] or 0:>15,} {r['p26'] or 0:>15,}" + ("  *" if r.get("note11") else ""))
    print("-" * 85)
    print(f"{'Sum':<42} {sum(r['districts'] for r in states):>9} {sum(r['p11'] or 0 for r in states):>15,} {sum(r['p26'] or 0 for r in states):>15,}")
    print(f"{'India (Census 2011 / Table 8)':<42} {'':>9} {india_2011:>15,} {proj['INDIA']['2026']:>15,}")
    for r in states:
        if r.get("note11"):
            print(f"  * {r['name']}: {r['note11']}")
    n_new = int(dpop.p11.isna().sum())
    n_chg = sum(1 for r in rows if r.get("moved"))
    print(f"\nDistricts drawn: {len(dpop)}; with a 2011 count: {len(dpop) - n_new} "
          f"({n_chg} of them have lost area to newer districts); created since 2011: {n_new}")
    print(f"2011 population not placed in any state: {missing11:,}")
    print(f"Issues ({len(issues)}):" + "".join(f"\n  - {i}" for i in issues))

    if not args.no_bake:
        subprocess.run([sys.executable, str(ROOT / "prep" / "bake.py")], check=True)


if __name__ == "__main__":
    main()
