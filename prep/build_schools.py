#!/usr/bin/env python3
"""Government schools for the schools layer -> data/schools.json.

Source  UDISE+ (Ministry of Education) school locations as mapped by NCOG (BISAG-N),
        compiled by DataMeet (ramSeraph/indian_facilities, CC0 1.0) and served by bharatlas:
        https://data.bharatlas.com/education/udise-schools/NCOG_UDISE_Schools.parquet
        Save it as data/raw/NCOG_UDISE_Schools.parquet (sha256 below) before running.

States  Sikkim only for now (STATES below). Add a state's LGD code to include it.

Rules
  * One row per UDISE code (the source repeats some schools).
  * Government means managed by a government body: state education department, tribal or
    social welfare department, other state government, Kendriya Vidyalaya, Navodaya, Central
    Tibetan Schools, other central government or PSU. Government-aided (privately managed)
    and private unaided schools are left out, and counted separately for the note.
  * Stage is the highest stage the school teaches, following India's school stages
    (UDISE school category):
      0 primary           classes I-V      (category 1)
      1 upper primary     up to class VIII (2 primary with upper primary, 4 upper primary only)
      2 secondary         up to class X    (6, 7, 8)
      3 higher secondary  up to class XII  (3, 5, 10, 11)
    Pre-primary (nursery, LKG, UKG) is not a UDISE school category: those classes sit
    inside primary schools, so there is no separate count.
  * The district is the one UDISE gives (LGD code); the district counts use it.
  * Map points: about one mapped location in five lies outside the district UDISE names, some
    by 60 km or more, so the location is wrong for those. A school is drawn on the map only
    if its location lies inside its own district or within 0.5 km of it (flag 1); the others
    are kept, flagged 0, counted in the district but not drawn.
"""
import hashlib
import json
from pathlib import Path

import pyarrow.compute as pc
import pyarrow.parquet as pq
import shapely

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "raw" / "NCOG_UDISE_Schools.parquet"
SHA = "5862d361e746a5f5a6e622fa6b041a27e70f0c77d02b435c8d912b9e4a52549c"
STATES = [11]  # Sikkim
GOVT = {1: "Department of Education", 2: "Tribal Welfare Department", 6: "Other government",
        90: "Social Welfare Department", 92: "Kendriya Vidyalaya", 93: "Jawahar Navodaya Vidyalaya",
        96: "Central Tibetan Schools", 101: "Other central government or PSU"}
LEVEL = {1: 0, 2: 1, 4: 1, 6: 2, 7: 2, 8: 2, 3: 3, 5: 3, 10: 3, 11: 3}

h = hashlib.sha256(SRC.read_bytes()).hexdigest()
assert h == SHA, f"unexpected source file {h}"

cols = ["udise_sch_", "school_nam", "latitude", "longitude", "lgd_state_", "lgd_distri", "sch_mgmt_c", "sch_catego"]
t = pq.read_table(SRC, columns=cols)
t = t.filter(pc.is_in(t["lgd_state_"], value_set=__import__("pyarrow").array(STATES, "int32")))
rows = t.to_pylist()
seen, uniq = set(), []
for r in rows:
    if r["udise_sch_"] in seen:
        continue
    seen.add(r["udise_sch_"]); uniq.append(r)

# district boundaries, for the check
dt = pq.read_table(ROOT / "data" / "raw" / "LGD_Districts.cca2669d.parquet", columns=["dist_lgd", "state_lgd", "geometry"]).to_pylist()
geo = {int(d["dist_lgd"]): shapely.from_wkb(d["geometry"]) for d in dt if int(d["state_lgd"] or 0) in STATES}

dist, pts, other, unk, outside, nocoord = {}, [], {}, [], 0, 0
for r in uniq:
    d, m, c = r["lgd_distri"], r["sch_mgmt_c"], r["sch_catego"]
    if m not in GOVT:
        other.setdefault(d, [0, 0])[0 if m == 4 else 1] += 1
        continue
    if c not in LEVEL:
        unk.append((r["udise_sch_"], c)); continue
    lv = LEVEL[c]
    e = dist.setdefault(d, [0, 0, 0, 0]); e[lv] += 1
    lon, lat = r["longitude"], r["latitude"]
    if lon is None or lat is None or not (88 <= lon <= 89.1 and 27 <= lat <= 28.2):
        nocoord += 1; continue
    ok = 1 if d in geo and geo[d].distance(shapely.Point(lon, lat)) * 111 <= 0.5 else 0
    outside += 1 - ok
    pts.append([round(lon, 5), round(lat, 5), lv, r["school_nam"].strip(), r["udise_sch_"], d, ok])

out = {
    "source": "UDISE+ (Ministry of Education), school locations mapped by NCOG (BISAG-N); compiled by DataMeet (CC0 1.0), via bharatlas",
    "states": STATES,
    "d": {str(k): v for k, v in sorted(dist.items())},
    "other": {str(k): v for k, v in sorted(other.items())},
    "p": sorted(pts, key=lambda p: p[4]),
}
(ROOT / "data" / "schools.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{len(rows)} rows, {len(uniq)} schools; government {sum(sum(v) for v in dist.values())}, "
      f"aided {sum(v[0] for v in other.values())}, private {sum(v[1] for v in other.values())}")
print("by district [primary, upper primary, secondary, higher secondary]:", out["d"])
print(f"no usable location: {nocoord}; more than 0.5 km outside their own district (not drawn): {outside}; unknown category: {unk}")
