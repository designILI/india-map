# India: states and districts

A single-file map of India. Open `index.html` in any browser; it needs no internet.

- **One continuous map.** Scroll or pinch to zoom, drag to move. The +, −, **India** and **Fit state** buttons do the same. A small overview of India appears in the corner when you zoom in; click or drag on it to jump.
- **Open a state** by clicking it. The map flies into the state, dims the rest of India, and the panel shows the state's population. Click a district for its population.
- **Move between states without going back.** Click a neighbouring state on the map, use a neighbour button in the panel, pick a state from the list at the top, or press **←** / **→** (or the ‹ › buttons) for the previous or next state.
- **Zoom and panel stay in step.** Zoom in on any part of India and the state in the middle of the map opens. Zoom right out and you are back at All India.
- **Links and the back button work.** The address changes as you move (for example `#/sikkim/pakyong`), so you can share a link to a state or district. The browser's back and forward buttons retrace your steps.
- **Groups:** make colour-coded groups of states or districts. Switch the map bar to **Add to group** (or shift-click), then click states, or districts inside the open state. Each group shows its total population.
  - Groups are saved in this browser and can be copied out and loaded back as JSON (`india-map/groups@1`).
- **Show only groups.** Each group has a **Show only** button, and **Show only groups** shows them all. Everything outside the chosen group(s) is muted and the map zooms to them. **Show everything** or **Esc** brings the rest back.
- **Census 2011 / Projected 2026 switch** ("Figures", above the map). It sets which figures the panel, tooltips, district list, group totals, children by age and saved pictures use. The choice is remembered. In Projected 2026, every district and age figure is an estimate and is marked "estimate, not official" (see below).
- **Save picture** (on the map) downloads a PNG of what is on screen, with a legend of the groups shown (their population and children under 18, for the figures chosen) and the boundary credit.
- **Children by age and sex.** India, every state and every district show boys and girls in the age bands under 5, 5 to 7, 8 to 9, 10 to 11, 12 to 13, 14 to 15 and 16 to 17 (completed years), from Census 2011. Groups show their children under 18.
- **Search** finds any state or district.
- **Keys:** **+** / **−** zoom, **0** goes back to All India, **Esc** steps back one level.
- **Numbers** can be shown in Indian (lakh, crore) or international format.

Every map carries the credit **"Boundaries: LGD / NIC Bharatmaps via bharatlas"**.

## Population figures

| Level | Figure shown |
|---|---|
| India | Census 2011: 1,21,08,54,977. Projected 2026: 1,42,34,35,000 |
| State / UT | Census 2011 count, and the official projection for 1 March 2026 |
| District | Census 2011 count, if the district has kept its 2011 identity |

- **2026 is a projection, not a count.** It comes from the Technical Group on Population Projections (National Commission on Population, MoHFW, 2020), Table 8. There is no official district-level projection.
- **2026 district figures are estimates, not official.** With Projected 2026 chosen, a district shows its 2011 count times its state's official change from 2011 to 2026 (Table 8), rounded to the nearest hundred. This assumes every district grew at its state's rate. A district created after 2011 has no 2011 count and so no 2026 estimate.
- **2026 children by age are estimates, not official.** Each district's 2011 count for each single year of age and sex (C-13) is multiplied by its state's projected change from 2011 to 2026 for that sex and 5-year age group (Table 18, *Projected population by age and sex*). States are sums of their districts and India is the sum of the states: 40,57,28,944 under 18. Table 18 covers India, 22 states and one combined table for the seven north-eastern states other than Assam, which those seven use. Goa, Ladakh, Chandigarh, Puducherry, Lakshadweep, Andaman & Nicobar and Dadra & Nagar Haveli and Daman & Diu are not in it and use India's change. Table 18's Uttarakhand page is headed "Punjab" in the report; it is placed by its 2011 total (10,086 thousand).
  - The two former UTs Daman & Diu and Dadra & Nagar Haveli are added together to match today's merged UT.
- **State 2011 totals follow today's boundaries.** Each 2011 sub-district is placed in the state it lies in today. This matters for Andhra Pradesh and Telangana, and for Jammu & Kashmir and Ladakh, which were not separate in 2011. Those states carry a note saying so.
  - All 36 totals add up to exactly 1,21,08,54,977, the Census India total.
- **Districts on the map: 786.**
  - **638** match a 2011 district and show its count. 120 of these have since given up land to newer districts; the panel names those newer districts, because the 2011 count covers the old, larger area.
  - **148** were created after 2011, so there is no separate 2011 count for them. The panel names the 2011 district(s) they were carved from and gives those districts' 2011 populations.
    - For 5 of these (Old Delhi; Unakoti, Gomati, Khowai and Sepahijala in Tripura), the parent district could not be traced from the boundary data, so no parent is shown.
  - **2** (Muzaffarabad and Mirpur) were not enumerated in Census 2011 and are marked that way.
- **Group totals.** A group shows its total for the figures chosen. In Projected 2026, states add their official projection and districts their estimate, and the total says how many district estimates it includes. Districts with no separate 2011 count are listed in the group, but they add nothing to its 2011 total.
- **Puducherry:** Yanam and Mahe are not drawn in the boundary layer. Their people are still counted in Puducherry's total.
- **Children by age (Census 2011, C-13).** Figures are total (rural and urban); "age not stated" is left out. A district created after 2011 shows the figures for the 2011 district(s) its area came from, and says so. A district that has since lost area shows its 2011 extent. State figures add up today's state from whole 2011 districts; this is exact for every state except Andhra Pradesh and Telangana, where the seven Khammam mandals that moved to Andhra Pradesh in 2014 are counted in Telangana. All districts add up exactly to India: 44,41,53,330 children under 18 in 2011.

## Sources

Each file is checked against a fixed sha256. If a download fails or does not match, the prep stops; it never swaps in another source.

| Data | Source |
|---|---|
| District boundaries | bharatlas "Districts (2026)", release `bharatlas-lgd_districts-2026.12` (LGD / NIC Bharatmaps) |
| Sub-district boundaries (used only to trace 2011 codes) | bharatlas LGD sub-districts |
| 2011 population | Census of India 2011, State/District/Sub-district totals (`2011-IndiaStateDistSbDistTwn-0000.xlsx`), censusindia.gov.in |
| Children by age and sex | Census of India 2011, table C-13 *Single year age returns by residence and sex*, one file per 2011 state/UT, censusindia.gov.in |
| 2026 projection | *Population Projections for India and States 2011–2036*, Table 8 (totals) and Table 18 (by age and sex) (nhm.gov.in copy) |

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
pip install xlrd
```

```bash
python3 prep/build_ages.py
```

```bash
python3 prep/bake.py
```

- `build_data.py` downloads the sources into `data/raw/`, checks them, and writes `data/india.topo.json` and `data/population.json`.
  - The district map is simplified to about 250 m, keeping shared borders.
- `build_ages.py` downloads the 36 C-13 files into `data/raw/c13/`, adds single years into the bands, checks that districts add up to their states and to India, reads Table 18 from the projections report (needs pdfplumber) for the 2026 estimates, and writes `data/ages.json`.
- `bake.py` inlines the data and the libraries from `vendor/` (d3 v7 and topojson-client, both ISC licence) into `index.html`.
- The source for the page is `src/app.html`. The map is drawn on a canvas, at a level of detail that suits the zoom.
