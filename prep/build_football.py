#!/usr/bin/env python3
"""Football talent data from two reports, typed in by hand with page references, matched to map districts.

Sources (both say: "not a formal document nor does it represent any organization or individual"):
  A = "Our Talent Clusters: Indian football's hotbeds & how to develop them"
      (ISL and I-League 2014-15 to 2024-25; RF Development League 2022-23 to 2024-25)
  B = "Mapping Our Minutes: Birthplace (place of early development) in Indian football"
      (ISL and I-League 2014-15 to 2022-23; national teams)
Writes data/football.json. Stdlib only.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
pop = json.loads((ROOT / "data" / "population.json").read_text())
BY = {}
for d in pop["districts"]:
    BY.setdefault(d["name"], []).append(d)


def ids(*names, st=None):
    out = []
    for n in names:
        ds = [d for d in BY.get(n, []) if st is None or d["st"] == st]
        assert len(ds) == 1, (n, ds)
        out.append(ds[0]["id"])
    return out


# report district -> map districts; pro = % of ISL + I-League minutes by Indian players, 2014-15 to 2024-25 (A p.51);
# rfdl = % of RF Development League national group stage and championship minutes (A p.52);
# players = players counted in the cluster pages (A pp.20-25); cluster = A p.18 and pp.20-27
E = [
    # name,                 map districts,                                   pro,  rfdl, players, cluster
    ("Aizawl", ids("Aizawl"), 7.52, 6.17, 96, "Aizawl+"),
    ("South Goa", ids("South Goa"), 6.99, 8.23, 95, "South Goa talukas"),
    ("Imphal East", ids("Imphal East"), 4.47, 4.31, 63, "Imphal Valley+"),
    ("Hooghly", ids("Hooghly"), 3.63, 2.01, 29, "Kolkata++"),
    ("Imphal West", ids("Imphal West"), 3.58, 6.67, 49, "Imphal Valley+"),
    ("North 24 Parganas", ids("North 24 Parganas"), 3.58, 1.93, 27, "Kolkata++"),
    ("Mumbai", ids("Mumbai", "Mumbai Suburban"), 3.29, 2.62, 64, "Mumbai Metro"),
    ("East Khasi Hills", ids("East Khasi Hills"), 3.09, 1.59, None, "Solo district"),
    ("Thoubal", ids("Thoubal"), 2.96, 2.93, 40, "Imphal Valley+"),
    ("Navi Mumbai - Thane", ids("Thane"), 2.76, 1.11, 17, "Mumbai Metro"),
    ("Hoshiarpur", ids("Hoshiarpur"), 2.75, None, 18, "North West Punjab + Chandigarh"),
    ("Malappuram", ids("Malappuram"), 2.67, 5.08, 38, "North Central Kerala"),
    ("Lunglei", ids("Lunglei"), 2.47, 1.08, 29, "Aizawl+"),
    ("Delhi", [d["id"] for d in pop["districts"] if d["st"] == 7], 2.47, 1.30, None, "Solo district"),
    ("Bishnupur", ids("Bishnupur"), 2.38, 1.57, 32, "Imphal Valley+"),
    ("Churachandpur", ids("Churachandpur"), 2.25, 2.07, 19, "Imphal Valley+"),
    ("North Goa", ids("North Goa"), 2.15, 2.69, 44, "South Goa talukas"),
    ("Chandigarh", ids("Chandigarh"), 1.82, None, 15, "North West Punjab + Chandigarh"),
    ("Gurdaspur", ids("Gurdaspur"), 1.58, None, 13, "North West Punjab + Chandigarh"),
    ("Jalandhar", ids("Jalandhar"), 1.57, None, 12, "North West Punjab + Chandigarh"),
    ("Srinagar", ids("Srinagar"), 1.54, None, None, "Solo district"),
    ("Champhai", ids("Champhai"), 1.48, 1.86, 16, "Aizawl+"),
    ("Thrissur", ids("Thrissur"), 1.32, 1.25, 19, "North Central Kerala"),
    ("South 24 Parganas", ids("South 24 Parganas"), 1.22, None, 13, "Kolkata++"),
    ("Kozhikode", ids("Kozhikode"), 1.22, 2.76, 15, "North Central Kerala"),
    ("Kolkata", ids("Kolkata"), 1.14, 1.69, 34, "Kolkata++"),
    ("Bengaluru", ids("Bengaluru Urban"), 1.05, 3.14, None, "Solo district"),
    ("Kolasib", ids("Kolasib"), 0.95, None, 19, "Aizawl+"),
    ("Ludhiana", ids("Ludhiana"), 0.88, None, 15, "North West Punjab + Chandigarh"),
    ("Namchi", ids("Namchi"), 0.85, None, None, "Solo district"),
    ("Chennai", ids("Chennai"), 0.85, 0.80, None, None),
    ("Serchhip", ids("Serchhip"), 0.81, None, 11, "Aizawl+"),
    ("Mamit", ids("Mamit"), 0.75, None, None, "Aizawl+"),
    ("Kasargod", ids("Kasaragod"), 0.70, 0.90, 5, "North Central Kerala"),
    ("Ukhrul", ids("Ukhrul"), 0.67, 0.57, None, "Imphal Valley+"),
    # in the RF Development League top 35 only
    ("Trivandrum", ids("Thiruvananthapuram"), None, 2.14, None, None),
    ("Palakkad", ids("Palakkad"), None, 1.96, None, None),
    ("Kangpokpi", ids("Kangpokpi"), None, 1.77, None, None),
    ("Ernakulam", ids("Ernakulam"), None, 1.28, None, None),
    ("Kanyakumari", ids("Kanniyakumari"), None, 1.04, None, None),
    ("Darjeeling", ids("Darjeeling"), None, 1.04, None, None),
    ("Pune", ids("Pune"), None, 1.03, None, None),
    ("Nadia", ids("Nadia"), None, 0.85, None, None),
    ("Ri Bhoi", ids("Ri Bhoi"), None, 0.73, None, None),
    ("Burdwan", ids("Purba Bardhaman", "Paschim Bardhaman"), None, 0.72, None, None),
    ("Chandel", ids("Chandel"), None, 0.70, None, None),
    # on a cluster page (A p.22 and p.25) but outside both top-35 lists
    ("Kannur", ids("Kannur"), None, None, 7, "North Central Kerala"),
    ("Howrah", ids("Howrah"), None, None, 10, "Kolkata++"),
]
assert sum(1 for e in E if e[2] is not None) == 35 and sum(1 for e in E if e[3] is not None) == 35

# B: states in the top 10 of each category, 2014-15 to 2022-23: [share of minutes by Indian players (%), players, rank]
# pages: all p.19; ISL p.31; I-League p.36; debuts p.56; senior p.68; U-23 p.80; U-20 p.90; U-17 p.100
ST = {
    14: {"all": [17.58, None, 1], "isl": [14.75, 62, 2], "il": [19.53, 163, 1], "isl_deb": [18.63, 40, 1], "il_deb": [23.63, 117, 1],
         "sr": [13.11, 24, 3], "u23": [12.81, 14, 3], "u20": [23.54, 23, 1], "u17": [38.54, 26, 1]},
    15: {"all": [13.41, None, 2], "isl": [10.47, 50, 5], "il": [16.15, 145, 2], "isl_deb": [15.53, 32, 2], "il_deb": [20.24, 98, 2],
         "sr": [5.10, 10, 8], "u23": [10.68, 10, 4], "u20": [14.88, 12, 3], "u17": [6.35, 10, 4]},
    19: {"all": [13.35, None, 3], "isl": [15.35, 59, 1], "il": [11.38, 103, 3], "isl_deb": [10.03, 25, 4], "il_deb": [10.88, 51, 3],
         "sr": [16.48, 21, 2], "u23": [16.45, 12, 1], "u20": [11.71, 13, 4], "u17": [12.63, 10, 2]},
    3: {"all": [11.46, None, 4], "isl": [14.49, 46, 3], "il": [8.87, 82, 4], "isl_deb": [12.41, 27, 3], "il_deb": [6.59, 40, 5],
        "sr": [16.69, 20, 1], "u23": [14.65, 18, 2], "u20": [16.28, 15, 2], "u17": [12.33, 12, 3]},
    30: {"all": [9.71, None, 5], "isl": [11.87, 46, 4], "il": [8.22, 91, 5], "isl_deb": [5.21, 18, 7], "il_deb": [4.56, 33, 7],
         "sr": [13.09, 23, 4], "u23": [5.28, 4, 7]},
    32: {"all": [7.14, None, 7], "isl": [6.97, 35, 7], "il": [7.30, 74, 7], "isl_deb": [7.32, 19, 5], "il_deb": [7.62, 43, 4],
         "sr": [9.39, 16, 5], "u23": [7.12, 7, 5]},
    33: {"all": [3.51, None, 8], "isl": [2.63, 13, 9], "il": [4.42, 34, 8], "isl_deb": [5.10, 8, 8], "il_deb": [4.51, 16, 8]},
    17: {"all": [2.98, None, 9], "il": [4.16, 28, 9], "il_deb": [3.39, 18, 9], "u20": [3.02, 3, 7]},
    11: {"all": [2.65, None, 10], "isl": [2.95, 11, 8], "il": [2.44, 18, 10], "isl_deb": [3.05, 7, 9]},
    18: {"isl": [2.55, 12, 10], "isl_deb": [2.95, 9, 10], "u23": [4.49, 4, 10], "u20": [4.99, 4, 5], "u17": [4.20, 5, 6]},
    7: {"isl": [2.55, 8, 10], "sr": [5.85, 3, 6], "u23": [5.16, 3, 8]},
    29: {"il_deb": [2.31, 12, 10], "sr": [2.86, 7, 9], "u23": [4.57, 4, 9]},
}
STNOTE = {27: "Greater Mumbai is ranked on its own in report B: 7.44% of minutes, 6th (p.19)."}

CLUSTERS = {
    "Imphal Valley+": {"pop_m": 2.85, "pop_pct": 0.23, "nt": {"sr": [24, 13.03, 3], "u23": [17, 14.8, 1], "u20": [20, 21.3, 1], "u17": [31, 39.2, 1]},
                       "reserve": [21, 1], "local": 95, "local_of": "Manipuri clubs", "page": 20},
    "Aizawl+": {"pop_m": 1.2, "pop_pct": 0.09, "nt": {"sr": [11, 5.5, 8], "u23": [11, 10.6, 4], "u20": [14, 18.6, 2], "u17": [12, 7.5, 4]},
                "reserve": [7.5, 5], "local": 95, "local_of": "Mizo clubs", "page": 21},
    "Kolkata++": {"pop_m": 100, "pop_pct": 7, "nt": {"sr": [22, 15.8, 2], "u23": [13, 13.1, 2], "u20": [17, 12, 4], "u17": [10, 12.4, 2]},
                  "reserve": [7.5, 5], "local": 44, "local_of": "West Bengal clubs", "page": 22},
    "North West Punjab + Chandigarh": {"pop_m": 31, "pop_pct": 2.2, "nt": {"sr": [20, 16, 1], "u23": [16, 12.9, 3], "u20": [15, 13.4, 3], "u17": [12, 11.7, 3]},
                                       "reserve": [2.6, 10], "local": 27, "local_of": "Punjab-based clubs", "page": 23},
    "South Goa talukas": {"nt": {"sr": [21, 12.9, 4], "u23": [4, 2.68, 12], "u20": [2, 1.65, 13], "u17": [3, 1.09, 16]},
                          "reserve": [11.2, 3], "local": 71, "local_of": "Goan clubs", "page": 24},
    "North Central Kerala": {"pop_m": 36, "pop_pct": 2.5, "nt": {"sr": [15, 8.9, 5], "u23": [10, 10.6, 5], "u20": [4, 2.5, 10], "u17": [2, 0.8, 17]},
                             "reserve": [12.4, 2], "local": 82, "local_of": "Kerala-based clubs", "page": 25},
    "Mumbai Metro": {"pop_m": 26, "pop_pct": 1.78, "nt": {"sr": [12, 6.5, 6], "u23": [7, 6.1, 6], "u20": [3, 3.9, 7], "u17": [3, 4.1, 5]},
                     "reserve": [3.7, 7], "local": 56.2, "local_of": "Mumbai-based clubs", "page": 26},
}

BENCH = {  # A pp.12, 32-33, 40-41, 43
    "start_age": "4 to 6", "engaged_pct": [8, 20], "weeks": 40, "matches": [35, 50], "hours": [4, 10],
    "phases": [["5 to 9", 30, "scaled format", 120], ["9 to 13", 30, "scaled format", 240], ["13 to 16", 35, "11-a-side", 380], ["16 to 20", 40, "11-a-side", 540]],
    "india_games_by_20": 200, "elite_games_by_20": 550,
    "porto": {"players": 19600, "matches": 25600, "games_5_20": 570}, "catalunya": {"players": 120000, "matches": 65000, "games_5_20": 500},
    "centres": {"France": 16, "Japan": 47, "Ireland": 13, "Georgia": 4, "Uruguay": 2},
}

out = {
    "sources": {
        "A": {"title": "Our Talent Clusters: Indian football's hotbeds & how to develop them", "period": "ISL and I-League 2014-15 to 2024-25; RF Development League 2022-23 to 2024-25"},
        "B": {"title": "Mapping Our Minutes: Birthplace (place of early development) in Indian football", "period": "ISL and I-League 2014-15 to 2022-23; national teams"},
        "note": "Both reports say they are not formal documents and do not represent any organization or individual. Figures are copied from them as printed.",
    },
    "d": [{"n": n, "ds": ds, "pro": pro, "rfdl": rf, "pl": pl, "cl": cl} for n, ds, pro, rf, pl, cl in E],
    "st": ST, "stnote": STNOTE, "clusters": CLUSTERS, "bench": BENCH,
    "headline": {"pro_top35": 80, "pro_top35_pop": 7.4, "pro_top20": 63.9, "pro_top20_pop": 4.9, "pro_districts": 198, "rfdl_top35": 77, "rfdl_match": 88},
}
(ROOT / "data" / "football.json").write_text(json.dumps(out, indent=1))
print("football.json:", len(E), "report districts,", len(ST), "states")
