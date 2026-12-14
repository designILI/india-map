#!/usr/bin/env python3
"""Road network for road distances between schools -> roads.bin.gz (loaded by the app on demand).

Source  Overture Maps Foundation, transportation theme, release 2026-11-18.0 (ODbL 1.0; roads from
        OpenStreetMap, © OpenStreetMap contributors). Fetched by prep/fetch_roads.py to
        data/raw/overture/segments_ne.parquet (sha256 below).

Network The roads a vehicle can use: motorway, trunk, primary, secondary, tertiary, unclassified,
        residential, living street, service, track and unknown. Footpaths, steps and cycleways are
        left out, so a route is a drive, not a walk. One-way rules are ignored.
        Only roads in India are kept (a segment whose midpoint lies in the eight north-eastern states
        or the five north Bengal districts that join Sikkim to Assam: Darjeeling, Kalimpong,
        Jalpaiguri, Alipurduar, Cooch Behar), so no route crosses Bangladesh, Bhutan, Nepal or Myanmar.
        Road lengths are measured along each road's shape (great-circle between its points).
Schools Each school (data/schools.json order) is attached to the nearest point on a road of the main
        connected network; "off" is the straight distance from the school to that point, added to
        every road distance from or to the school. If it is shorter, the school is instead joined
        straight to the nearest footpath (or road cut off from the network in the map data) and along
        it on foot to the network; "off" is then that whole stretch. About one school in ten is more
        than 1 km from any mapped road; the app says that their stretch to the road is a straight line.
Nearest For every school, the nearest other government school by road (exact, from one multi-source
        Dijkstra over the network with the schools as sources).

Output  gzip of little-endian binary:
  'PMRD' u32 version=4, u32 N nodes, u32 E undirected edges, u32 S schools, u32 G grounds
  deg   u8[N]      neighbours of each node (nodes numbered so neighbours are close: reverse Cuthill-McKee)
  adj   i32[2E]    neighbour node minus this node, in node order
  w     u32[2E]    metres, rounded
  per school: u i32[S], v i32[S], du f32[S], dv f32[S], soff f32[S] (metres; du, dv along the road
  from the attachment point to nodes u and v), nd f32[S] nearest school by road (metres, incl. both
  'off's; -1 if none), ni i32[S] its index (-1 if none), sd f32[S] nearest school in a straight
  line (metres), sn i32[S] its index
  per ground (data/grounds.json order, attached to the roads the same way as schools): u i32[G],
  v i32[G], du f32[G], dv f32[G], goff f32[G]
"""
import gzip, hashlib, json, struct, time
from pathlib import Path
import numpy as np, pyarrow.parquet as pq, pyarrow.compute as pc, shapely
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components, dijkstra

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "raw" / "overture" / "segments_ne.parquet"
SHA = "57cfcd26f976985fbb380a0c6dfddbd0189283e13f317cd45bd24d7beab68c4f"
DRIVE = {"motorway", "trunk", "primary", "secondary", "tertiary", "unclassified", "residential", "living_street", "service", "track", "unknown"}
WALK = {"path", "footway", "steps", "pedestrian", "bridleway", "cycleway"}
NE = {11, 12, 13, 14, 15, 16, 17, 18}
BENGAL = {309, 702, 314, 664, 308}  # Darjeeling, Kalimpong, Jalpaiguri, Alipurduar, Cooch Behar
R = 6371008.8
t0 = time.time()
def log(*a): print(f"[{time.time() - t0:5.0f}s]", *a, flush=True)

assert hashlib.sha256(SRC.read_bytes()).hexdigest() == SHA, "unexpected road file"
t = pq.read_table(SRC, columns=["id", "class", "connectors", "geometry"])
t = t.filter(pc.is_in(t["class"], value_set=__import__("pyarrow").array(sorted(DRIVE | WALK))))
ids = t["id"].to_numpy(zero_copy_only=False); _, first = np.unique(ids, return_index=True); first.sort()
t = t.take(first); log("road and path segments", t.num_rows)

dt = pq.read_table(ROOT / "data" / "raw" / "LGD_Districts.cca2669d.parquet", columns=["dist_lgd", "state_lgd", "geometry"]).to_pylist()
region = shapely.union_all([shapely.from_wkb(d["geometry"]) for d in dt if int(d["state_lgd"] or 0) in NE or int(d["dist_lgd"]) in BENGAL]).buffer(0.003)
shapely.prepare(region)
geoms = shapely.from_wkb(t["geometry"].to_numpy(zero_copy_only=False)); is_drive = np.isin(np.array(t["class"].to_pylist()), sorted(DRIVE))
mid = shapely.line_interpolate_point(geoms, 0.5, normalized=True)
keep = shapely.contains_xy(region, shapely.get_x(mid), shapely.get_y(mid))
t = t.filter(keep); geoms = geoms[keep]; is_drive = is_drive[keep]; log("in region", t.num_rows, "of which roads", int(is_drive.sum()))

# geodesic length of every segment and of the part up to each vertex
xy, gi = shapely.get_coordinates(geoms, return_index=True)
lon, lat = np.radians(xy[:, 0]), np.radians(xy[:, 1])
same = np.r_[False, gi[1:] == gi[:-1]]
dl, dn = np.diff(lat, prepend=lat[0]), np.diff(lon, prepend=lon[0])
h = np.sin(dl / 2) ** 2 + np.cos(lat) * np.cos(np.r_[lat[0], lat[:-1]]) * np.sin(dn / 2) ** 2
step = np.where(same, 2 * R * np.arcsin(np.sqrt(np.clip(h, 0, 1))), 0.0)
seglen = np.bincount(gi, weights=step, minlength=len(geoms))

# nodes = Overture connectors; edges = road between consecutive connectors on a segment
conn = t["connectors"].to_pylist()
node_of, eu, ev, ew, edrive, seg_conn = {}, [], [], [], [], []
def nid(c):
    i = node_of.get(c)
    if i is None: i = node_of[c] = len(node_of)
    return i
for s, cs in enumerate(conn):
    cs = sorted(((c["at"], c["connector_id"]) for c in (cs or [])), key=lambda x: x[0])
    if not cs or cs[0][0] > 0: cs = [(0.0, f"s{s}a")] + cs
    if cs[-1][0] < 1: cs = cs + [(1.0, f"s{s}b")]
    L = seglen[s]; ats = [a for a, _ in cs]; ns = [nid(c) for _, c in cs]
    seg_conn.append((ats, ns))
    for k in range(len(cs) - 1):
        if ns[k] != ns[k + 1]: eu.append(ns[k]); ev.append(ns[k + 1]); ew.append(L * (ats[k + 1] - ats[k])); edrive.append(is_drive[s])
N = len(node_of); eu, ev, ew, edrive = np.array(eu), np.array(ev), np.array(ew), np.array(edrive)
log("nodes", N, "edges", len(eu))
# the drive network is the largest connected set of roads; everything else (paths, and roads cut off
# from it in the map data) can only be walked, to reach it
A = coo_matrix((ew[edrive], (eu[edrive], ev[edrive])), shape=(N, N)).tocsr()
ncomp, comp = connected_components(A, directed=False)
onroad = np.zeros(N, bool); onroad[eu[edrive]] = True; onroad[ev[edrive]] = True
big = np.bincount(comp[onroad]).argmax(); main = onroad & (comp == big)
log("road components", ncomp, "main road nodes", int(main.sum()))
mainedge = edrive & main[eu] & main[ev]
Wk = ~mainedge
Wg = coo_matrix((np.r_[ew[Wk], ew[Wk]], (np.r_[eu[Wk], ev[Wk]], np.r_[ev[Wk], eu[Wk]])), shape=(N, N)).tocsr()
mainidx = np.flatnonzero(main)
wd, _, wsrc = dijkstra(Wg, directed=True, indices=mainidx, min_only=True, return_predecessors=True)
log("walk distances to the road network done; nodes that can reach it on foot", int(np.isfinite(wd).sum()))
# from here on, the graph is the drive network only
eu, ev, ew = eu[mainedge], ev[mainedge], ew[mainedge]
comp = np.where(main, big, -1)

# attach schools to the nearest road of the main network
sch = json.loads((ROOT / "data" / "schools.json").read_text(encoding="utf-8"))["p"]
sx = np.cumsum(sch["x"]) / 1e4; sy = np.cumsum(sch["y"]) / 1e4; S = len(sx)
# public grounds (prep/build_grounds.py) are attached to the roads like schools, after them
gnd = json.loads((ROOT / "data" / "grounds.json").read_text(encoding="utf-8"))["g"]; Gn = len(gnd)
sx = np.r_[sx, [g["x"] for g in gnd]]; sy = np.r_[sy, [g["y"] for g in gnd]]; P = len(sx)
main_seg = np.array([bool(is_drive[k]) and main[ns[0]] and main[ns[-1]] for k, (_, ns) in enumerate(seg_conn)])
tree = shapely.STRtree(geoms[main_seg]); mi = np.flatnonzero(main_seg)
pts = shapely.points(sx, sy)
qi, _ = tree.query_nearest(pts, all_matches=False, return_distance=True)
seg = mi[qi[1]]
# the other way in: straight to the nearest path (or cut-off road), then along it to the road network
wseg_ok = np.array([not m and np.isfinite(wd[ns]).any() for m, (_, ns) in zip(main_seg, seg_conn)])
wtree = shapely.STRtree(geoms[wseg_ok]); wmi = np.flatnonzero(wseg_ok)
wq, _ = wtree.query_nearest(pts, all_matches=False, return_distance=True); wseg = wmi[wq[1]]
f = shapely.line_locate_point(geoms[seg], pts, normalized=True)
proj = shapely.line_interpolate_point(geoms[seg], f, normalized=True)
def hav(x1, y1, x2, y2):
    a1, a2 = np.radians(y1), np.radians(y2)
    return 2 * R * np.arcsin(np.sqrt(np.sin((a2 - a1) / 2) ** 2 + np.cos(a1) * np.cos(a2) * np.sin(np.radians(x2 - x1) / 2) ** 2))
soff = hav(sx, sy, shapely.get_x(proj), shapely.get_y(proj))
U, V, DU, DV = np.zeros(P, int), np.zeros(P, int), np.zeros(P), np.zeros(P)
for i in range(P):
    ats, ns = seg_conn[seg[i]]; L = seglen[seg[i]]; k = max(0, min(len(ats) - 2, np.searchsorted(ats, f[i], side="right") - 1))
    U[i], V[i], DU[i], DV[i] = ns[k], ns[k + 1], L * (f[i] - ats[k]), L * (ats[k + 1] - f[i])
wf = shapely.line_locate_point(geoms[wseg], pts, normalized=True); wproj = shapely.line_interpolate_point(geoms[wseg], wf, normalized=True)
wstraight = hav(sx, sy, shapely.get_x(wproj), shapely.get_y(wproj)); walked = 0
for i in range(P):
    ats, ns = seg_conn[wseg[i]]; L = seglen[wseg[i]]; k = max(0, min(len(ats) - 2, np.searchsorted(ats, wf[i], side="right") - 1))
    a_, b_ = ns[k], ns[k + 1]; ca, cb = L * (wf[i] - ats[k]) + wd[a_], L * (ats[k + 1] - wf[i]) + wd[b_]
    best, node = (ca, wsrc[a_]) if ca <= cb else (cb, wsrc[b_])
    if np.isfinite(best) and wstraight[i] + best < soff[i]:
        U[i] = V[i] = node; DU[i] = DV[i] = 0.0; soff[i] = wstraight[i] + best; walked += 1
log("schools reached on foot along paths first:", walked)
log("schools attached; off-road median m", round(float(np.median(soff))), "p90", round(float(np.percentile(soff, 90))), "max", round(float(soff.max())))

log("grounds off-road m:", [round(float(v)) for v in soff[S:]])
UA, VA, DUA, DVA, OFFA = U, V, DU, DV, soff  # schools and grounds
U, V, DU, DV, soff, sx, sy = U[:S], V[:S], DU[:S], DV[:S], soff[:S], sx[:S], sy[:S]
# nearest school by road: schools as extra nodes, multi-source Dijkstra, then the cheapest link
# between neighbouring schools' areas
si = N + np.arange(S)
# schools on the same stretch of road: also join neighbours along it directly
ek_ = np.minimum(U, V) * N + np.maximum(U, V); pos = np.where(U < V, DU, DV)
o = np.lexsort((pos, ek_)); sameE = ek_[o][1:] == ek_[o][:-1]
pa_, pb_ = o[:-1][sameE], o[1:][sameE]
g2u = np.r_[eu, si, si, N + pa_]; g2v = np.r_[ev, U, V, N + pb_]; g2w = np.r_[ew, DU + soff, DV + soff, np.abs(pos[pa_] - pos[pb_]) + soff[pa_] + soff[pb_]]
G = coo_matrix((np.r_[g2w, g2w], (np.r_[g2u, g2v], np.r_[g2v, g2u])), shape=(N + S, N + S)).tocsr()
d, _, src = dijkstra(G, directed=True, indices=si, min_only=True, return_predecessors=True)
log("multi-source dijkstra done")
Gc = G.tocoo(); a, b, w = Gc.row, Gc.col, Gc.data
ok = (src[a] >= 0) & (src[b] >= 0) & (src[a] != src[b])
cand = d[a[ok]] + w[ok] + d[b[ok]]; sa, sb = src[a[ok]] - N, src[b[ok]] - N
nd = np.full(S, np.inf); ni = np.full(S, -1)
order = np.argsort(cand)[::-1]  # write larger first so the smallest wins
nd[sa[order]] = cand[order]; ni[sa[order]] = sb[order]
# the same edge, both schools on it: direct along the road
nd = np.where(np.isinf(nd), -1, nd)

# nearest school in a straight line (great circle), for comparison
from scipy.spatial import cKDTree
la, lo = np.radians(sy), np.radians(sx); P3 = np.c_[np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)]
cd, ci = cKDTree(P3).query(P3, k=2); sd = 2 * R * np.arcsin(np.clip(cd[:, 1] / 2, 0, 1)); sn = ci[:, 1]
# contract chains of degree-2 nodes (keeping school attachment nodes) to shrink the file
keepn = np.zeros(N, bool); keepn[UA] = True; keepn[VA] = True
Gm = coo_matrix((np.r_[ew, ew], (np.r_[eu, ev], np.r_[ev, eu])), shape=(N, N)).tocsr(); Gm.sum_duplicates()
deg = np.diff(Gm.indptr); keepn |= deg != 2; keepn &= comp == big
keepn[UA] = True; keepn[VA] = True
ind, ptr, dat = Gm.indices, Gm.indptr, Gm.data
new_id = -np.ones(N, int); kn = np.flatnonzero(keepn); new_id[kn] = np.arange(len(kn))
edges = {}
for s0 in kn:
    for j in range(ptr[s0], ptr[s0 + 1]):
        prev, cur, L = s0, ind[j], dat[j]
        while not keepn[cur]:
            a0, a1 = ptr[cur], ptr[cur + 1]; nx = ind[a0] if ind[a0] != prev else ind[a0 + 1]
            wv = dat[a0] if ind[a0] != prev else dat[a0 + 1]
            prev, cur, L = cur, nx, L + wv
            if cur == s0: break
        if cur == s0 and not keepn[prev]: continue
        p_, q_ = new_id[s0], new_id[cur]
        if p_ == q_: continue
        k2 = (min(p_, q_), max(p_, q_))
        if k2 not in edges or L < edges[k2]: edges[k2] = L
Nn = len(kn); E = len(edges); log("contracted nodes", Nn, "edges", E)
ek = np.array(list(edges.keys())); evl = np.array(list(edges.values()))
C = coo_matrix((np.r_[evl, evl], (np.r_[ek[:, 0], ek[:, 1]], np.r_[ek[:, 1], ek[:, 0]])), shape=(Nn, Nn)).tocsr()
# renumber nodes so that neighbours get nearby numbers: the file then compresses far better
from scipy.sparse.csgraph import reverse_cuthill_mckee
perm = reverse_cuthill_mckee(C, symmetric_mode=True); inv = np.empty_like(perm); inv[perm] = np.arange(Nn)
C = C[perm][:, perm].tocsr(); C.sort_indices(); new_id = np.where(new_id >= 0, inv[np.maximum(new_id, 0)], -1)
deg = np.diff(C.indptr); assert deg.max() < 256
assert (new_id[UA] >= 0).all() and (new_id[VA] >= 0).all()
buf = b"PMRD" + struct.pack("<5I", 4, Nn, E, S, Gn)
rows = np.repeat(np.arange(Nn), deg)
buf += deg.astype("u1").tobytes() + (C.indices - rows).astype("<i4").tobytes() + np.round(C.data).astype("<u4").tobytes()
for arr, ty in [(new_id[U], "<i4"), (new_id[V], "<i4"), (DU, "<f4"), (DV, "<f4"), (soff, "<f4"), (nd, "<f4"), (ni, "<i4"), (sd, "<f4"), (sn, "<i4"),
                (new_id[UA[S:]], "<i4"), (new_id[VA[S:]], "<i4"), (DUA[S:], "<f4"), (DVA[S:], "<f4"), (OFFA[S:], "<f4")]:
    buf += np.asarray(arr).astype(ty).tobytes()
out = ROOT / "roads.bin.gz"; out.write_bytes(gzip.compress(buf, 9, mtime=0))
log(f"wrote {out.name}: {len(buf) / 1e6:.1f} MB raw, {out.stat().st_size / 1e6:.1f} MB gzipped")
v = nd[nd >= 0]; log("nearest school by road, m: median", round(float(np.median(v))), "p90", round(float(np.percentile(v, 90))), "none", int((nd < 0).sum()))
