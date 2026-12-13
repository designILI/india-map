# India: states and districts

A single-file map of India. Open `index.html` in any browser; it needs no internet.

- **India view:** all 36 states and union territories. Click one to open it.
- **State view:** the state's districts. Click a district for its population.
- **Groups:** make colour-coded groups of states or districts. Switch the map bar to **Add to group** (or shift-click), then click states, or districts inside a state. Each group shows its total population.
  - Groups are saved in this browser and can be copied out and loaded back as JSON (`india-map/groups@1`).
- **Search** finds any state or district.
- **Numbers** can be shown in Indian (lakh, crore) or international format.

Every map carries the credit **"Boundaries: LGD / NIC Bharatmaps via bharatlas"**.

## Population figures

| Level | Figure shown |
|---|---|
| India | Census 2011: 1,21,08,54,977. Projected 2026: 1,42,34,35,000 |
| State / UT | Census 2011 count, and the official projection for 1 March 2026 |
| District | Census 2011 count, if the district has kept its 2011 identity |

- **2026 is a projection, not a count.** It comes from the Technical Group on Population Projections (National Commission on Population, MoHFW, 2020), Table 8. There is no official district-level projection, so districts show 2011 only.
  - The two former UTs Daman & Diu and Dadra & Nagar Haveli are added together to match today's merged UT.
- **State 2011 totals follow today's boundaries.** Each 2011 sub-district is placed in the state it lies in today. This matters for Andhra Pradesh and Telangana, and for Jammu & Kashmir and Ladakh, which were not separate in 2011. Those states carry a note saying so.
  - All 36 totals add up to exactly 1,21,08,54,977, the Census India total.
- **Districts on the map: 786.**
  - **638** match a 2011 district and show its count. 120 of these have since given up land to newer districts; the panel names those newer districts, because the 2011 count covers the old, larger area.
  - **148** were created after 2011, so there is no separate 2011 count for them. The panel names the 2011 district(s) they were carved from and gives those districts' 2011 populations.
    - For 5 of these (Old Delhi; Unakoti, Gomati, Khowai and Sepahijala in Tripura), the parent district could not be traced from the boundary data, so no parent is shown.
  - **2** (Muzaffarabad and Mirpur) were not enumerated in Census 2011 and are marked that way.
- **Group totals.** A group shows its 2011 total. It also shows a 2026 total, but only when every member is a whole state. Districts with no separate 2011 count are listed in the group, but they add nothing to its 2011 total.
- **Puducherry:** Yanam and Mahe are not drawn in the boundary layer. Their people are still counted in Puducherry's total.

## Sources

Each file is checked against a fixed sha256. If a download fails or does not match, the prep stops; it never swaps in another source.

| Data | Source |
|---|---|
| District boundaries | bharatlas "Districts (2026)", release `bharatlas-lgd_districts-2026.12` (LGD / NIC Bharatmaps) |
| Sub-district boundaries (used only to trace 2011 codes) | bharatlas LGD sub-districts |
| 2011 population | Census of India 2011, State/District/Sub-district totals (`2011-IndiaStateDistSbDistTwn-0000.xlsx`), censusindia.gov.in |
| 2026 projection | *Population Projections for India and States 2011–2036*, Table 8 (nhm.gov.in copy) |

Exact URLs and checksums are in `prep/build_data.py` and in the `meta` block of `data/population.json`.

## Rebuilding

```bash
pip install geopandas pyarrow shapely openpyxl pdfplumber
```

```bash
npm install -g mapshaper
```

```bash
python3 prep/build_data.py
```

```bash
python3 prep/bake.py
```

- `build_data.py` downloads the sources into `data/raw/`, checks them, and writes `data/india.topo.json` and `data/population.json`.
  - The district map is simplified to about 250 m, keeping shared borders.
- `bake.py` inlines the data and the libraries from `vendor/` (d3-array, d3-geo, topojson-client) into `index.html`.
- The source for the page is `src/app.html`.
