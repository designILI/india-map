#!/usr/bin/env python3
"""Government schools for the schools layer -> data/schools.json.

Source  UDISE+ (Ministry of Education) school locations as mapped by NCOG (BISAG-N),
        compiled by DataMeet (ramSeraph/indian_facilities, CC0 1.0) and served by bharatlas:
        https://data.bharatlas.com/education/udise-schools/NCOG_UDISE_Schools.parquet
        Save it as data/raw/NCOG_UDISE_Schools.parquet (sha256 below) before running.

States  The eight north-eastern states (STATES below). A state with no rows in either source is
        listed under "missing" and shown as having no data.

Tripura is not in the NCOG file, so it comes from a second source, on the user's request:
        NIC School GIS (geoportal.nic.in, SCHOOLGIS/Schooldata map service, UDISE+ codes and
        locations), as scraped by DataMeet in June 2021: github.com/datameet/udise_schools,
        commit de9b0aacf1ef6880bf3bb37978d8820513bd4e4b, files raw/ud_dt_n_1601..1608_page_01.geojson.
        Copy them to data/raw/schoolgis_tripura/ (TRI_SHA below is over their sha256sum lines).
        The repository has no licence file. Same UDISE management and category codes as the
        NCOG file. It has no enrolment or teacher counts, so those are null for Tripura and the
        app says so. Its district LGD codes are wrong for some districts (Khowai and Gomati carry
        South Tripura's), so the district is taken from the UDISE district code (16xx) instead.

Rules
  * One row per UDISE code (the source repeats some schools).
  * Government means run by a government body: state education department, tribal or social
    welfare departments, local bodies, other state government, Kendriya Vidyalaya, Navodaya,
    Sainik and railway schools, Central Tibetan Schools, other central government or PSU.
    Left out, and counted separately for the note: government-aided (privately run),
    private (including recognised madrasas) and unrecognised schools.
  * Stage is the highest stage the school teaches, following India's school stages
    (UDISE school category):
      0 primary           classes I-V      (category 1)
      1 upper primary     up to class VIII (2 primary with upper primary, 4 upper primary only)
      2 secondary         up to class X    (6, 7, 8)
      3 higher secondary  up to class XII  (3, 5, 10, 11)
    Pre-primary (nursery, LKG, UKG) is not a UDISE school category: those classes sit
    inside primary schools, so there is no separate count.
  * The district is the one UDISE gives (LGD code); the district counts use it. UDISE has not
    moved schools into the newest districts (Nagaland's 2021-24 districts, for example): those
    are counted in the district they came from, and the app says so.
  * Map points: many mapped locations lie outside the district UDISE names, some by tens of
    kilometres, so the location is wrong for those. A school is drawn (flag 1) if its location
    lies inside its own district or within 0.5 km of it, or inside a district of the same state
    that UDISE does not use yet (a newer district carved out of the old one). The others are
    kept, flagged 0, counted in their district but not drawn.

Output (columnar, to keep the page small)
  d      district -> [primary, upper primary, secondary, higher secondary]
  other  district -> [aided, private, unrecognised]
  p      {x, y: longitude and latitude in 1e-4 degrees, delta-coded; s: stage*2 + drawn flag;
          n: name; c: UDISE code; d: district; b, g: boys and girls enrolled; t: teachers;
          b, g and t are null where the source has no counts (Tripura)}
  noenr  states whose schools have no enrolment counts
  Enrolment: the source's tot_enr_cp is boys and tot_enr__1 girls (checked: girls' schools
  have girls in tot_enr__1, monastic schools boys in tot_enr_cp); tot_enr__2 is their sum,
  asserted for every school. The source does not say which school year the figures are for.
"""
import hashlib
import json
from pathlib import Path

import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq
import shapely

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "raw" / "NCOG_UDISE_Schools.parquet"
SHA = "5862d361e746a5f5a6e622fa6b041a27e70f0c77d02b435c8d912b9e4a52549c"
STATES = [11, 12, 13, 14, 15, 16, 17, 18]  # Sikkim, Arunachal, Nagaland, Manipur, Mizoram, Tripura, Meghalaya, Assam
GOVT = {1, 2, 3, 6, 90, 92, 93, 94, 95, 96, 101}
AIDED, PRIVATE, UNREC = {4}, {5, 97}, {7, 8, 98}
LEVEL = {1: 0, 2: 1, 4: 1, 6: 2, 7: 2, 8: 2, 3: 3, 5: 3, 10: 3, 11: 3}
TRI = ROOT / "data" / "raw" / "schoolgis_tripura"
TRI_SHA = "1951498165416d058e2d92bd7d94d3c42e5f04457ccf5484a0e047d7b7e8d78c"
TRI_D = {"1601": 272, "1602": 271, "1603": 269, "1604": 270, "1605": 653, "1606": 652, "1607": 654, "1608": 655}  # UDISE -> LGD district

h = hashlib.sha256(SRC.read_bytes()).hexdigest()
assert h == SHA, f"unexpected source file {h}"

cols = ["udise_sch_", "school_nam", "latitude", "longitude", "lgd_state_", "lgd_distri", "sch_mgmt_c", "sch_catego", "tot_enr_cp", "tot_enr__1", "tot_enr__2", "total_teac"]
t = pq.read_table(SRC, columns=cols)
t = t.filter(pc.is_in(t["lgd_state_"], value_set=pa.array(STATES, "int32")))
seen, uniq = set(), []
for r in t.to_pylist():
    if r["udise_sch_"] not in seen:
        seen.add(r["udise_sch_"]); uniq.append(r)
assert not any(r["lgd_state_"] == 16 for r in uniq), "Tripura is now in the NCOG file: drop the second source"

tri_files = sorted(TRI.glob("ud_dt_n_16*_page_*.geojson"))
lines = "".join(sorted(f"{hashlib.sha256(f.read_bytes()).hexdigest()}  {f.name}\n" for f in tri_files))
assert hashlib.sha256(lines.encode()).hexdigest() == TRI_SHA, "unexpected Tripura source files"
for f in tri_files:
    fc = json.loads(f.read_text(encoding="utf-8"))
    assert not fc.get("exceededTransferLimit"), f"{f.name} is a partial page"
    for ft in fc["features"]:
        q = ft["properties"]
        assert q["udise_stco"] == "16" and q["schcd"] not in seen, q["schcd"]
        seen.add(q["schcd"])
        lon, lat = ft["geometry"]["coordinates"]
        uniq.append({"udise_sch_": q["schcd"], "school_nam": q["schname"], "latitude": lat, "longitude": lon, "lgd_state_": 16,
                     "lgd_distri": TRI_D[q["udise_dtco"]], "sch_mgmt_c": q["schmgt"], "sch_catego": q["schcat"],
                     "tot_enr_cp": None, "tot_enr__1": None, "tot_enr__2": None, "total_teac": None, "noenr": True})

pop = json.loads((ROOT / "data" / "population.json").read_text(encoding="utf-8"))
app_d = {d["id"]: d["st"] for d in pop["districts"]}
dt = pq.read_table(ROOT / "data" / "raw" / "LGD_Districts.cca2669d.parquet", columns=["dist_lgd", "state_lgd", "geometry"]).to_pylist()
geo = {int(d["dist_lgd"]): shapely.from_wkb(d["geometry"]) for d in dt if int(d["state_lgd"] or 0) in STATES}
for g in geo.values():
    shapely.prepare(g)
used = {r["lgd_distri"] for r in uniq}
unused = {}  # state -> districts UDISE does not use yet
for d, st in app_d.items():
    if st in STATES and d not in used and d in geo:
        unused.setdefault(st, []).append(d)

dist, other, pts, unk, nocoord, notdrawn, missing_d = {}, {}, [], [], 0, 0, set()
for r in uniq:
    d, m, c, st = r["lgd_distri"], r["sch_mgmt_c"], r["sch_catego"], r["lgd_state_"]
    if d not in app_d:
        missing_d.add(d); continue
    if m not in GOVT:
        k = 0 if m in AIDED else 1 if m in PRIVATE else 2 if m in UNREC else None
        if k is None:
            unk.append(("mgmt", m)); continue
        other.setdefault(d, [0, 0, 0])[k] += 1
        continue
    if c not in LEVEL:
        unk.append(("category", c)); continue
    lv = LEVEL[c]
    dist.setdefault(d, [0, 0, 0, 0])[lv] += 1
    lon, lat = r["longitude"], r["latitude"]
    if lon is None or lat is None:
        nocoord += 1; continue
    P = shapely.Point(lon, lat)
    ok = d in geo and (geo[d].distance(P) * 111 <= 0.5 or any(geo[u].contains(P) for u in unused.get(st, [])))
    notdrawn += not ok
    if r.get("noenr"):
        b = g = tch = None
    else:
        b, g, tot = (r["tot_enr_cp"] or 0), (r["tot_enr__1"] or 0), (r["tot_enr__2"] or 0)
        assert b + g == tot, r["udise_sch_"]
        tch = r["total_teac"] or 0
    pts.append((round(lon * 1e4), round(lat * 1e4), lv * 2 + int(ok), " ".join(r["school_nam"].split()), r["udise_sch_"], d, b, g, tch))

pts.sort(key=lambda p: (p[5], p[1], p[0]))
xs, ys, px, py = [], [], 0, 0
for p in pts:
    xs.append(p[0] - px); ys.append(p[1] - py); px, py = p[0], p[1]
present = sorted({app_d[d] for d in dist})
out = {
    "source": "UDISE+ (Ministry of Education), school locations mapped by NCOG (BISAG-N); compiled by DataMeet (CC0 1.0), via bharatlas. Tripura: NIC School GIS, scraped by DataMeet in June 2021",
    "noenr": [16],
    "states": present,
    "missing": [s for s in STATES if s not in present],
    "newer": {str(s): v for s, v in sorted(unused.items()) if s in present},
    "d": {str(k): v for k, v in sorted(dist.items())},
    "other": {str(k): v for k, v in sorted(other.items())},
    "p": {"x": xs, "y": ys, "s": [p[2] for p in pts], "n": [p[3] for p in pts], "c": [p[4] for p in pts], "d": [p[5] for p in pts],
          "b": [p[6] for p in pts], "g": [p[7] for p in pts], "t": [p[8] for p in pts]},
}
assert not missing_d, f"districts not on the map: {missing_d}"
assert not unk, f"unknown codes: {set(unk)}"
(ROOT / "data" / "schools.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
by_st = {}
for d, v in dist.items():
    s = by_st.setdefault(app_d[d], [0, 0, 0, 0])
    for i in range(4): s[i] += v[i]
print(f"{len(uniq)} schools in the source for these states; government {sum(map(sum, dist.values()))}; "
      f"aided {sum(v[0] for v in other.values())}, private {sum(v[1] for v in other.values())}, unrecognised {sum(v[2] for v in other.values())}")
print("by state [primary, upper primary, secondary, higher secondary]:", by_st)
print("missing states:", out["missing"], "| districts UDISE does not use yet:", out["newer"])
print(f"no location: {nocoord}; located outside their district (not drawn): {notdrawn} of {len(pts)}")
