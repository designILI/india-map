#!/usr/bin/env python3
"""Census 2011 indicators per district and state, for the Explore view.

Source: Census 2011 Primary Census Abstract (the same workbook build_data.py uses), DISTRICT rows, Total and Urban.
Only counts are stored; the page derives rates (literacy, sex ratio, shares) from them, so that any sum of
districts or states (a group) gets correct rates.

Output: data/indicators.json
  keys   names of the counts, in order
  d      {2011 district code: [counts...]}
  s      {today's state_lgd: [counts...]}  (summed from the 2011 districts that lie in it today, as for ages.json)
  india  [counts...]
Run after build_data.py.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
EXTRA = {634: 34, 636: 34}  # Yanam, Mahe -> Puducherry (as in build_ages.py)

# name -> function of the PCA row (dict) giving the count
KEYS = {
    "hh": lambda r: r["No_HH"], "p": lambda r: r["TOT_P"], "m": lambda r: r["TOT_M"], "f": lambda r: r["TOT_F"],
    "p06": lambda r: r["P_06"], "m06": lambda r: r["M_06"], "f06": lambda r: r["F_06"],
    "sc": lambda r: r["P_SC"], "st": lambda r: r["P_ST"],
    "lit": lambda r: r["P_LIT"], "mlit": lambda r: r["M_LIT"], "flit": lambda r: r["F_LIT"],
    "work": lambda r: r["TOT_WORK_P"], "mwork": lambda r: r["TOT_WORK_M"], "fwork": lambda r: r["TOT_WORK_F"],
    "main": lambda r: r["MAINWORK_P"],
    "cl": lambda r: r["MAIN_CL_P"] + r["MARG_CL_P"], "al": lambda r: r["MAIN_AL_P"] + r["MARG_AL_P"],
    "hhi": lambda r: r["MAIN_HH_P"] + r["MARG_HH_P"], "ot": lambda r: r["MAIN_OT_P"] + r["MARG_OT_P"],
}


def main():
    pop = json.loads((ROOT / "data" / "population.json").read_text())
    wb = openpyxl.load_workbook(next(RAW.glob("2011-IndiaStateDistSbDistTwn-*.xlsx")), read_only=True)
    it = wb.active.iter_rows(values_only=True)
    head = next(it)
    keys = list(KEYS) + ["urb"]
    dist, india = {}, None
    for row in it:
        r = dict(zip(head, row))
        if r["Level"] not in ("DISTRICT", "India") or r["TRU"] not in ("Total", "Urban"):
            continue
        key = "india" if r["Level"] == "India" else int(r["District"])
        v = dist.setdefault(key, [0] * len(keys))
        if r["TRU"] == "Total":
            for i, k in enumerate(KEYS):
                v[i] = int(KEYS[k](r))
        else:
            v[-1] = int(r["TOT_P"])
    india = dist.pop("india")
    assert [sum(v[i] for v in dist.values()) for i in range(len(keys))] == india, "districts do not add up to India"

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
        s = states.setdefault(home[dc], [0] * len(keys))
        for i, x in enumerate(v):
            s[i] += x
    out = dict(keys=keys, note="Census of India 2011, Primary Census Abstract, district totals; urban = Urban rows.",
               d={str(k): v for k, v in sorted(dist.items())}, s={str(k): v for k, v in sorted(states.items())}, india=india)
    (ROOT / "data" / "indicators.json").write_text(json.dumps(out, separators=(",", ":")))
    p, lit, p06, urb = india[1], india[9], india[4], india[-1]
    print(f"indicators.json: {len(dist)} districts, {len(states)} states; India literacy {100 * lit / (p - p06):.2f}%, "
          f"urban {100 * urb / p:.2f}%, sex ratio {1000 * india[3] / india[2]:.0f}")


if __name__ == "__main__":
    main()
