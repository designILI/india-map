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
  p26        2026 estimates (not official): the same, scaled per sex and 5-year age group by the state's
             projected change 2011->2026 (projections report, Table 18); see the note inside

Run after build_data.py (it reads data/population.json for 2011 codes and the projections PDF). Needs xlrd, pdfplumber.
"""
from __future__ import annotations

import hashlib
import json
import re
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
PROJ_PDF = ROOT / "data" / "raw" / "Report_Population_Projection_2019.pdf"
PROJ_URL = "https://nhm.gov.in/New_Updates_2018/Report_Population_Projection_2019.pdf"
# Table 18 (projected population by age and sex, '000): first page index (0-based) -> today's state_lgd(s).
# The page for Uttarakhand (index 181) is headed "PUNJAB" in the report; its totals (10,086 thousand in 2011)
# are Uttarakhand's, so it is placed by its figures. "North-East States (excluding Assam)" is one table for 7 states.
T18 = {164: [0], 169: [1], 173: [2], 177: [3], 181: [5], 185: [6], 189: [7], 193: [8], 197: [9], 201: [10],
       205: [18], 209: [19], 213: [20], 217: [21], 221: [22], 225: [23], 229: [24], 233: [27], 237: [28],
       241: [29], 245: [32], 249: [33], 253: [36], 257: [11, 12, 13, 14, 15, 16, 17]}
T18_TOTAL_2011 = {181: 10086}  # check for the mis-headed page
GROUPS = ["0-4", "5-9", "10-14", "15-19"]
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


def parse_t18():
    """{state_lgd: {'m': [ratio per 5-year group], 'f': [...]}} with ratio = 2026 / 2011, from Table 18."""
    import pdfplumber
    out = {}
    with pdfplumber.open(str(PROJ_PDF)) as pdf:
        for i, states in T18.items():
            t = pdf.pages[i].extract_text() + "\n" + pdf.pages[i + 1].extract_text()
            assert "TABLE-18" in t, f"page {i + 1} is not Table 18"
            rows, tot = {}, []
            for line in t.split("\n"):
                w = line.split()
                if len(w) < 4 or not re.fullmatch(r"[\d,]+", w[1]):
                    continue  # skip percentages (Table 19) and headers
                if w[0] in GROUPS:
                    rows.setdefault(w[0], []).append([int(x.replace(",", "")) for x in w[1:4]])
                if w[0] == "Total":
                    tot.append(int(w[1].replace(",", "")))
            if i in T18_TOTAL_2011:
                assert tot[0] == T18_TOTAL_2011[i], f"page {i + 1}: 2011 total {tot[0]}"
            r = {}
            for k, sx in (("m", 1), ("f", 2)):
                r[k] = []
                for g in GROUPS:
                    y11, y26 = rows[g][0], rows[g][1]
                    assert y11[0] == y11[1] + y11[2] or abs(y11[0] - y11[1] - y11[2]) <= 1, (i, g, y11)
                    r[k].append(y26[sx] / y11[sx])
            for st in states:
                out[st] = r
    return out


def group_of(age: int) -> int:
    return min(age // 5, 3)


def band_of(age: int):
    for i, (_, lo, hi) in enumerate(BANDS):
        if lo <= age <= hi:
            return i
    return None


def main():
    pop = json.loads((ROOT / "data" / "population.json").read_text())
    nb = len(BANDS)
    dist, sources, state11, single = {}, [], {}, {}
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
            if dc:
                a = single.setdefault(dc, [[0] * 18, [0] * 18])
                a[0][int(age)] += m
                a[1][int(age)] += f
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

    # 2026 estimate: each single year of age (2011) x its state's projected change 2011->2026 for that sex and
    # 5-year group (Table 18). States not in Table 18 take India's change for that sex and group.
    t18 = parse_t18()
    india_r = t18.pop(0)
    d26, s26, method = {}, {}, {}
    for dc, (ma, fa) in single.items():
        st = home[dc]
        r = t18.get(st, india_r)
        method[st] = "state" if st in t18 else "india"
        v = [0.0] * (2 * nb)
        for age in range(18):
            b, g = band_of(age), group_of(age)
            v[b] += ma[age] * r["m"][g]
            v[nb + b] += fa[age] * r["f"][g]
        d26[dc] = [round(x) for x in v]
        s = s26.setdefault(st, [0] * (2 * nb))
        for i, x in enumerate(d26[dc]):
            s[i] += x
    india26 = [sum(v[i] for v in s26.values()) for i in range(2 * nb)]
    # check the single-year sums agree with the band sums
    for dc, v in dist.items():
        ma, fa = single[dc]
        assert sum(ma) + sum(fa) == sum(v), dc

    out = dict(bands=[b[0] for b in BANDS],
               note="Census 2011, table C-13: total (rural and urban) population by completed years of age and sex. "
                    "'Age not stated' is left out.",
               india=india, d={str(k): v for k, v in sorted(dist.items())}, s={str(k): v for k, v in sorted(states.items())},
               sources=sources,
               p26=dict(note="Estimate, not official. Each district's 2011 count for each year of age and sex, "
                             "multiplied by its state's projected change 2011 to 2026 for that sex and 5-year age group "
                             "(Technical Group on Population Projections, MoHFW 2020, Table 18, as on 1 March). "
                             "Sikkim, Arunachal Pradesh, Nagaland, Manipur, Mizoram, Tripura and Meghalaya use the "
                             "report's combined North-East table. Goa, Ladakh and the smaller Union Territories are not "
                             "in Table 18 and use India's change.",
                        india=india26, d={str(k): v for k, v in sorted(d26.items())},
                        s={str(k): v for k, v in sorted(s26.items())},
                        method={str(k): v for k, v in sorted(method.items())},
                        source=dict(file=PROJ_PDF.name, url=PROJ_URL,
                                    sha256=hashlib.sha256(PROJ_PDF.read_bytes()).hexdigest())))
    (ROOT / "data" / "ages.json").write_text(json.dumps(out, separators=(",", ":")))
    u18 = sum(india)
    print(f"ages.json: {len(dist)} districts of 2011, {len(states)} states today; India under 18: {u18:,} "
          f"(boys {sum(india[:nb]):,}, girls {sum(india[nb:]):,}); 2026 estimate {sum(india26):,} "
          f"(boys {sum(india26[:nb]):,}, girls {sum(india26[nb:]):,}); India ratios used for "
          f"{sorted(k for k, v in method.items() if v == 'india')}")


if __name__ == "__main__":
    main()
