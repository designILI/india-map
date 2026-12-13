#!/usr/bin/env python3
"""Children by age band and sex, per district and per state, from Census 2011 table C-13.

C-13 ("Single year age returns by residence and sex") is published as one .xls per 2011 state/UT
on censusindia.gov.in. Each file has, for the state and each 2011 district, a row per completed
year of age with persons/males/females. We keep total (rural + urban) males and females and add
single years into the bands below. "Age not stated" rows are left out.

Output: data/ages.json
  bands      band labels, in completed years
  d          {2011 district code: [males per band..., females per band...]}
  s          {today's state_lgd: same}  (summed from the 2011 districts that lie in it today)
  sources    file, URL and sha256 of every C-13 file used

Run after build_data.py (it reads data/population.json for 2011 codes). Needs xlrd.
"""
from __future__ import annotations

import hashlib
import json
import sys
import urllib.request
from pathlib import Path

import xlrd

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "c13"
CATALOG = "https://censusindia.gov.in/nada/index.php/catalog/{cat}/download/{dl}/{file}"
# 2011 state code -> (catalog id, download id); file name is DDW-{code:02d}00C-13.xls
FILES = {0: (1436, 4513), 35: (1437, 4514), 28: (1438, 4515), 12: (1439, 4516), 18: (1440, 4517), 10: (1441, 4518),
         4: (1442, 4519), 22: (1443, 4520), 26: (1444, 4521), 25: (1445, 4522), 7: (1446, 4523), 30: (1447, 4524),
         24: (1448, 4525), 6: (1449, 4526), 2: (1450, 4527), 1: (1451, 4528), 20: (1452, 4529), 29: (1453, 4530),
         32: (1454, 4531), 31: (1455, 4532), 23: (1456, 4533), 27: (1457, 4534), 14: (1458, 4535), 17: (1459, 4536),
         15: (1460, 4537), 13: (1461, 4538), 21: (1462, 4539), 34: (1463, 4540), 3: (1464, 4541), 8: (1465, 4542),
         11: (1466, 4543), 33: (1467, 4544), 16: (1468, 4545), 9: (1469, 4546), 5: (1470, 4547), 19: (1471, 4548)}
BANDS = [("Under 5", 0, 4), ("5 to 7", 5, 7), ("8 to 9", 8, 9), ("10 to 11", 10, 11), ("12 to 13", 12, 13),
         ("14 to 15", 14, 15), ("16 to 17", 16, 17)]
# 2011 districts with no current district carrying their code, placed by hand
EXTRA = {634: 34, 636: 34}  # Yanam, Mahe -> Puducherry


def fetch(code: int) -> Path:
    cat, dl = FILES[code]
    name = f"DDW-{code:02d}00C-13.xls"
    p = RAW / name
    if not p.exists():
        RAW.mkdir(parents=True, exist_ok=True)
        url = CATALOG.format(cat=cat, dl=dl, file=name)
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (india-map prep)"})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
        except Exception as e:
            sys.exit(f"ERROR: could not download {url}: {e}. Stopping; no other source is used.")
        if not data.startswith(b"\xd0\xcf\x11\xe0"):
            sys.exit(f"ERROR: {url} did not return an Excel file. Stopping.")
        p.write_bytes(data)
    return p


def band_of(age: int):
    for i, (_, lo, hi) in enumerate(BANDS):
        if lo <= age <= hi:
            return i
    return None


def main():
    pop = json.loads((ROOT / "data" / "population.json").read_text())
    nb = len(BANDS)
    dist, sources, state11 = {}, [], {}
    for code in sorted(FILES):
        p = fetch(code)
        sources.append(dict(file=p.name, url=CATALOG.format(cat=FILES[code][0], dl=FILES[code][1], file=p.name),
                            sha256=hashlib.sha256(p.read_bytes()).hexdigest()))
        sh = xlrd.open_workbook(str(p)).sheet_by_index(0)
        for r in range(sh.nrows):
            row = sh.row_values(r)
            age = row[4]
            if not isinstance(age, float):
                continue  # header, "All ages", "Age not stated"
            b = band_of(int(age))
            if b is None:
                continue
            if not str(row[1]).strip():
                continue
            if code == 0 and int(row[1]) != 0:
                continue  # the India file repeats every state; those come from the state files
            m, f = int(row[6]), int(row[7])
            dc = int(row[2]) if str(row[2]).strip() else 0
            key = dc if dc else ("state", int(row[1]))
            v = dist.setdefault(key, [0] * (2 * nb))
            v[b] += m
            v[nb + b] += f
    india = dist.pop(("state", 0))
    for k in [k for k in dist if isinstance(k, tuple)]:
        state11[k[1]] = dist.pop(k)
    # sanity: districts add up to their 2011 state, and states to India
    tot = [sum(v[i] for v in state11.values()) for i in range(2 * nb)]
    assert tot == india, "2011 states do not add up to India"
    assert [sum(v[i] for v in dist.values()) for i in range(2 * nb)] == india, "2011 districts do not add up to India"

    # today's states: sum the 2011 districts that lie in each today (own code, or parent of a new district)
    home = {}
    for d in pop["districts"]:
        if d.get("c11"):
            home[d["c11"]] = d["st"]
    for d in pop["districts"]:
        for f in d.get("from", []):
            home.setdefault(f["c11"], d["st"])
    home.update(EXTRA)
    missing = sorted(set(dist) - set(home))
    if missing:
        sys.exit(f"ERROR: 2011 districts not placed in a current state: {missing}")
    states = {}
    for dc, v in dist.items():
        s = states.setdefault(home[dc], [0] * (2 * nb))
        for i, x in enumerate(v):
            s[i] += x
    assert [sum(v[i] for v in states.values()) for i in range(2 * nb)] == india

    out = dict(bands=[b[0] for b in BANDS],
               note="Census 2011, table C-13: total (rural and urban) population by completed years of age and sex. "
                    "'Age not stated' is left out.",
               india=india, d={str(k): v for k, v in sorted(dist.items())}, s={str(k): v for k, v in sorted(states.items())},
               sources=sources)
    (ROOT / "data" / "ages.json").write_text(json.dumps(out, separators=(",", ":")))
    u18 = sum(india)
    print(f"ages.json: {len(dist)} districts of 2011, {len(states)} states today; India under 18: {u18:,} "
          f"(boys {sum(india[:nb]):,}, girls {sum(india[nb:]):,})")


if __name__ == "__main__":
    main()
