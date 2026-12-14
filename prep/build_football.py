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

# Cluster detail pages, report A pp.20-27 and appendix pp.53-59, copied as printed.
# top5: [district, players, % pro minutes, % of state minutes, % of India's people]; split: [% I-League, % ISL] of the cluster's minutes;
# gs / champ: share of RF Development League national group stage / championship minutes, with rank.
# NW Punjab's printed "% pro minutes" column repeats the Kolkata++ page and South Goa's printed population repeats NW Punjab's,
# so those cells are left out (None) and flagged.
DETAIL = {
    "Imphal Valley+": {"split": [59.4, 40.6], "gs": [16.5, 2], "champ": [42.6, 1],
                       "top5": [["Imphal East", 63, 4.46, 26.06, 0.03], ["Imphal West", 49, 3.58, 20.90, 0.04], ["Thoubal", 40, 2.95, 17.26, 0.03],
                                ["Bishnupur", 32, 2.38, 13.90, 0.02], ["Churachandpur", 19, 2.25, 13.14, 0.02]],
                       "trend": {"isl": [8.66, 16.80, 11.58, 11.37, 13.85, 14.56, 14.59, 18.23, 15.96, 19.46, 19.51],
                                 "il": [14.53, 15.92, 10.13, 17.53, 16.58, 26.30, 27.33, 20.89, 24.56, 17.11, 11.75]},
                       "age": {"state": "Manipur", "v": [["Late teens", 8.2], ["Early 20s", 25.0], ["Mid 20s", 48.3], ["Late 20s", 14.0], ["Early 30s", 4.5]]},
                       "clubs": [["NEROCA", 1, "I-League", 7, 85, 14.22, 83.2], ["TRAU", 1, "I-League", 5, 65, 10.40, 79.45], ["Bengaluru FC", 0, "I-League, ISL", 11, 23, 6.42, 22.5],
                                 ["Punjab FC", 0, "I-League, ISL", 9, 32, 5.26, 24.4], ["Kerala Blasters", 0, "ISL", 11, 22, 5.07, 21.8], ["NorthEast United", 0, "ISL", 11, 22, 4.95, 21.6],
                                 ["FC Goa", 0, "ISL", 11, 13, 4.46, 18.4], ["Chennaiyin FC", 0, "ISL", 11, 16, 4.17, 17.4], ["East Bengal", 0, "I-League, ISL", 11, 26, 3.58, 13.5],
                                 ["Indian Arrows", 0, "I-League", 6, 16, 3.35, 20.3], ["Churchill Brothers", 0, "I-League", 9, 12, 2.94, 13.3], ["Mumbai City FC", 0, "ISL", 11, 16, 2.88, 12.1],
                                 ["Shillong Lajong", 0, "I-League", 7, 12, 2.79, 13.76], ["Jamshedpur FC", 0, "ISL", 8, 12, 2.59, 13.4], ["Rajasthan United", 0, "I-League", 4, 10, 2.54, 20.23]]},
    "Aizawl+": {"split": [66.1, 33.9], "gs": [11.2, 3], "champ": [5, 5],
                "top5": [["Aizawl", 96, 7.51, 51.19, 0.03], ["Lunglei", 29, 2.47, 16.82, 0.01], ["Champhai", 16, 1.48, 10.07, 0.009],
                         ["Kolasib", 19, 0.95, 6.49, 0.006], ["Serchhip", 11, 0.81, 5.51, 0.004]],
                "trend": {"isl": [6.77, 7.69, 10.13, 10.67, 11.65, 7.94, 10.86, 12.45, 11.67, 11.68, 15.61],
                          "il": [10.07, 22.76, 15.42, 14.24, 16.02, 15.45, 16.06, 18.29, 20.00, 17.81, 20.78]},
                "age": {"state": "Mizoram", "v": [["Late teens", 4.7], ["Early 20s", 45.7], ["Mid 20s", 32.5], ["Late 20s", 12.6], ["Early 30s", 4.5]]},
                "clubs": [["Aizawl FC", 1, "I-League", 10, 125, 29.86, 89.7], ["Odisha FC", 0, "ISL", 11, 24, 7.43, 8.8], ["Chennaiyin FC", 0, "ISL", 11, 11, 5.72, 20.5],
                          ["East Bengal", 0, "I-League, ISL", 11, 17, 5.17, 16.8], ["Mohammedan SC", 0, "I-League", 5, 19, 4.61, 29.4], ["Mumbai City FC", 0, "ISL", 11, 10, 3.89, 14],
                          ["Jamshedpur FC", 0, "ISL", 11, 8, 3.76, 16.8], ["Sreenidi Deccan", 0, "I-League", 4, 10, 3.11, 22.8], ["NorthEast United", 0, "ISL", 11, 15, 3.00, 11.2],
                          ["Real Kashmir", 0, "I-League", 7, 8, 2.92, 14.8], ["Shillong Lajong", 0, "I-League", 7, 9, 2.79, 11.8], ["Mohun Bagan", 0, "I-League, ISL", 11, 15, 2.58, 5.7],
                          ["Churchill Brothers", 0, "I-League", 9, 10, 2.55, 10], ["Sudeva Delhi", 0, "I-League", 3, 11, 2.37, 21.4], ["Bengaluru FC", 0, "I-League, ISL", 11, 14, 2.33, 7]]},
    "Kolkata++": {"split": [51.2, 48.8], "gs": [10.3, 5], "champ": [9.2, 4],
                  "top5": [["Hooghly", 29, 3.62, 30.15, 0.38], ["North 24 Parganas", 27, 3.57, 29.75, 0.68], ["South 24 Parganas", 13, 1.22, 10.13, 0.56],
                           ["Kolkata", 34, 1.14, 9.48, 0.31], ["Howrah", 10, 0.61, 5.11, 0.33]]},
    "North West Punjab + Chandigarh": {"split": [46.9, 53.1], "gs": [1.6, 13], "champ": [1.2, 12], "flag": "The report's % of pro minutes column on this page repeats the Kolkata++ page, so it is left out.",
                  "top5": [["Hoshiarpur", 18, None, 25.81, 0.11], ["Chandigarh", 15, None, 17.13, 0.07], ["Gurdaspur", 13, None, 14.82, 0.16],
                           ["Jalandhar", 12, None, 14.80, 0.15], ["Ludhiana", 15, None, 8.29, 0.24]]},
    "South Goa talukas": {"split": [48.9, 51.1], "gs": [11, 4], "champ": [1.2, 12], "flag": "The population printed on this page repeats North West Punjab's, so it is left out. Rows are talukas.",
                  "top5": [["Salcete", 53, 4, 43.8, 0.02], ["Sanguem", 17, 1.7, 18.3, 0.005], ["Bardez", 23, 1.4, 15.6, 0.02], ["Quepem", 8, 0.6, 6.9, 0.006], ["Bicholim", 9, 0.4, 4.4, 0.007]]},
    "North Central Kerala": {"split": [55.4, 44.6], "gs": [18, 1], "champ": [10.9, 2],
                  "top5": [["Malappuram", 38, 2.67, 32.87, 0.28], ["Thrissur", 19, 1.32, 16.20, 0.21], ["Kozhikode", 15, 1.22, 14.99, 0.21], ["Kasargod", 5, 0.70, 8.63, 0.09], ["Kannur", 7, 0.67, 8.25, 0.17]]},
    "Mumbai Metro": {"split": [53.4, 46.6], "gs": [5.2, 6], "champ": [1.3, 11],
                  "top5": [["Mumbai", 64, 3.28, 45.13, 0.85], ["Thane", 17, 2.76, 37.89, 0.75]]},
}
for k, v in DETAIL.items():
    CLUSTERS[k].update(v)

# Standalone districts outside the 7 clusters, report A p.27: [state, district, rank, % of pro minutes, % I-League, % ISL]
SOLO = [["Meghalaya", "East Khasi Hills", 9, 3, 81.4, 18.6], ["Delhi", "Delhi", 14, 2.4, 57.2, 42.8], ["Jammu and Kashmir", "Srinagar", 21, 1.5, 75.6, 24.4],
        ["Karnataka", "Bengaluru Urban", 28, 1.05, 67.9, 32.1], ["Sikkim", "Namchi", 30, 0.85, 53.4, 46.6]]

# Northeast clubs: where their Indian players' minutes came from, report B appendix pp.110, 166, 169, 184, 186, 194 (2014-15 to 2022-23).
# home: the club's state id; s: [state, players, % of club minutes]
NECLUBS = [
    {"club": "Aizawl FC", "home": 15, "page": 110, "s": [["Mizoram", 90, 87.40], ["Punjab", 4, 4.43], ["Greater Mumbai", 3, 2.94], ["Manipur", 3, 2.02], ["Goa", 1, 1.63], ["West Bengal", 1, 1.54], ["Nagaland", 1, 0.05]]},
    {"club": "NEROCA", "home": 14, "page": 169, "s": [["Manipur", 65, 85.72], ["Mizoram", 5, 5.84], ["Goa", 1, 3.28], ["Greater Mumbai", 3, 2.46], ["Punjab", 3, 2.11]], "rest": 0.52},
    {"club": "TRAU", "home": 14, "page": 194, "s": [["Manipur", 44, 80.05], ["Delhi", 3, 6.64], ["Assam", 2, 4.98], ["West Bengal", 5, 3.65], ["Mizoram", 2, 1.31], ["Punjab", 2, 1.05], ["Goa", 2, 0.89]], "rest_note": "Jammu and Kashmir and Meghalaya, 2 players, under 1%"},
    {"club": "Shillong Lajong", "home": 17, "page": 186, "s": [["Meghalaya", 17, 29.88], ["Mizoram", 9, 18.02], ["Sikkim", 5, 16.27], ["Manipur", 12, 12.62], ["Assam", 6, 6.87], ["Himachal Pradesh", 1, 4.35], ["Kerala", 2, 2.59], ["Greater Mumbai", 1, 1.35], ["Tripura", 1, 0.05]]},
    {"club": "Royal Wahingdoh", "home": 17, "page": 184, "s": [["Manipur", 10, 48.07], ["Mizoram", 4, 29.91], ["Goa", 1, 8.62], ["Karnataka", 1, 7.94], ["Meghalaya", 3, 4.07], ["Sikkim", 2, 1.38]]},
    {"club": "NorthEast United", "home": 18, "page": 166, "s": [["Manipur", 14, 18.84], ["Kerala", 12, 18.47], ["Mizoram", 16, 15.17], ["West Bengal", 6, 9.57], ["Assam", 8, 9.05], ["Punjab", 9, 8.59], ["Sikkim", 4, 6.12], ["Meghalaya", 4, 5.24], ["Goa", 1, 4.80], ["Greater Mumbai", 5, 4.16]]},
]
# Report B p.21: the top 7 states (MZ, WB, MN, PB, Greater Mumbai, KL, GA) are 14.08% of people and give these shares of minutes
TOP7 = {"pop": 14.08, "isl": 81.28, "il": 79.40, "sr": 81.81, "u23": 72.28, "u20": 74.03, "u17": 76.08}

BENCH = {  # A pp.12, 32-33, 40-41, 43
    "start_age": "4 to 6", "engaged_pct": [8, 20], "weeks": 40, "matches": [35, 50], "hours": [4, 10],
    "phases": [["5 to 9", 30, "scaled format", 120], ["9 to 13", 30, "scaled format", 240], ["13 to 16", 35, "11-a-side", 380], ["16 to 20", 40, "11-a-side", 540]],
    "india_games_by_20": 200, "elite_games_by_20": 550,
    "porto": {"players": 19600, "matches": 25600, "games_5_20": 570}, "catalunya": {"players": 120000, "matches": 65000, "games_5_20": 500},
    "centres": {"France": 16, "Japan": 47, "Ireland": 13, "Georgia": 4, "Uruguay": 2},
}

out = {
    "sources": {
        "by": "Richard Hood",
        "A": {"title": "Our Talent Clusters: Indian football's hotbeds & how to develop them", "period": "ISL and I-League 2014-15 to 2024-25; RF Development League 2022-23 to 2024-25"},
        "B": {"title": "Mapping Our Minutes: Birthplace (place of early development) in Indian football", "period": "ISL and I-League 2014-15 to 2022-23; national teams"},
        "note": "Both reports say they are not formal documents and do not represent any organization or individual. Figures are copied from them as printed.",
    },
    "d": [{"n": n, "ds": ds, "pro": pro, "rfdl": rf, "pl": pl, "cl": cl} for n, ds, pro, rf, pl, cl in E],
    "st": ST, "stnote": STNOTE, "clusters": CLUSTERS, "bench": BENCH,
    "solo": SOLO, "neclubs": NECLUBS, "top7": TOP7, "seasons": [f"{y}-{(y + 1) % 100:02d}" for y in range(2014, 2025)],
    "headline": {"pro_top35": 80, "pro_top35_pop": 7.4, "pro_top20": 63.9, "pro_top20_pop": 4.9, "pro_districts": 198, "rfdl_top35": 77, "rfdl_match": 88},
}
(ROOT / "data" / "football.json").write_text(json.dumps(out, indent=1))
print("football.json:", len(E), "report districts,", len(ST), "states")
