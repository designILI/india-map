#!/usr/bin/env python3
"""Build data/grounds.json: public grounds and stadiums for the states in STATES (the eight north-eastern states), from
data/raw/overture/grounds_<name>_{landuse,places}.parquet (made by fetch_grounds.py, Overture Maps 2026-11-18.0).

Two sources, kept apart so every ground says where it came from:
  osm   Overture base/land_use, which is OpenStreetMap: areas tagged leisure=stadium, leisure=pitch (football,
        athletics, cricket, several sports or none recorded) and leisure=recreation_ground. Courts for basketball,
        tennis and the like, and paragliding sites, are left out. Areas give a size.
  pl    Overture places (from Meta, Microsoft and others): named places that are stadiums, sports fields or
        playgrounds, or whose name says ground, stadium, maidan, football or futsal. Burial, camping and picnic
        grounds and the like are left out. These are points, unchecked, and some are only a name on a phone map.
A place within 150 m of an OpenStreetMap ground is the same ground: its name fills a missing one.
Only grounds inside the state's own boundary (the LGD/NIC boundary drawn on the map) are kept."""
import hashlib, json, math, re, collections
from pathlib import Path
import pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import shape, Point, Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parent.parent
STATES = {11: 'sikkim', 12: 'arunachal', 13: 'nagaland', 14: 'manipur', 15: 'mizoram', 16: 'tripura', 17: 'meghalaya', 18: 'assam'}   # LGD state code -> file name used by fetch_grounds.py

# ---- districts from the map's own topojson
T = json.loads((ROOT / 'data' / 'india.topo.json').read_text())
sx, sy = T['transform']['scale']; tx, ty = T['transform']['translate']
ARCS = []
for a in T['arcs']:
    x = y = 0; pts = []
    for dx, dy in a: x += dx; y += dy; pts.append((x * sx + tx, y * sy + ty))
    ARCS.append(pts)
def ring(ix):
    pts = []
    for i in ix:
        a = ARCS[i] if i >= 0 else ARCS[~i][::-1]
        pts += a if not pts else a[1:]
    return pts
def geom(g):
    if g['type'] == 'Polygon': return Polygon(ring(g['arcs'][0]), [ring(r) for r in g['arcs'][1:]])
    return MultiPolygon([Polygon(ring(p[0]), [ring(r) for r in p[1:]]) for p in g['arcs']])
D_ST = {g['properties']['id']: g['properties']['st'] for g in T['objects']['districts']['geometries']}
DIST = [(g['properties']['id'], g['properties']['st'], g['properties']['n'], geom(g).buffer(0)) for g in T['objects']['districts']['geometries'] if g['properties']['st'] in STATES]

def area_m2(poly, lat):  # equirectangular, fine for a ground
    k = 111320.0; return poly.area * k * k * math.cos(math.radians(lat))
def tags(st): return dict(st) if st and not isinstance(st, dict) else (st or {})

SKIP_SPORT = {'basketball', 'tennis', 'free_flying', 'table_tennis', 'badminton', 'volleyball', 'shooting', 'archery', 'skateboard', 'climbing'}
NAME_OK = re.compile(r'\b(ground|grounds|stadium|maidan|football|futsal|soccer|playground|play ground|sports? complex)\b', re.I)
NAME_NO = re.compile(r'burial|cemetery|graveyard|cremation|camp|camping|picnic|parking|reservoir|view ?point|restaurant|hotel|resort|homestay|store|shop|dance|gym|fitness|karate|taekwondo|kickbox|billiard|rafting|trek|paraglid|transport|taxi|bus|indoor'
                     r'|aquatic|swimming|pool\b|tennis|badminton|squash|library|\bstage\b|prayer|\beid\b|idgah|temple|mandir|church|mosque|masjid|namghar|office|association|federation|council'
                     r'|townhouse|\boyo\b|\binn\b|lodge|guest ?house|formerly|kolkata|delhi|mumbai|bengaluru|bangalore|chennai|hyderabad', re.I)  # hotels, and famous grounds elsewhere misplaced on the map
# a place listed only as a stadium, sports complex or club, whose name says nothing of a field, is usually a club
# house or an office: it must at least be called a field, turf, arena, park or polo ground
FIELDISH = re.compile(r'\b(field|turf|arena|park|polo|court yard|khel)\b', re.I)
CAT_LOOSE = {'stadium_arena', 'sports_complex', 'football_club'}
CAT_OK = {'stadium_arena', 'sport_field', 'playground', 'sports_complex', 'soccer_field', 'football_club', 'athletics_track'}

def kind_osm(cls, t):
    sp = set(filter(None, re.split(r'[;,]', (t.get('sport') or '').lower())))
    if sp and sp <= SKIP_SPORT: return None
    if cls == 'stadium': return 'stadium'
    if cls == 'recreation_ground': return 'open'
    if 'soccer' in sp: return 'football'
    if sp and sp <= {'cricket'}: return 'cricket'
    if len(sp) > 1 or 'multi' in sp or 'athletics' in sp: return 'multi'
    return 'open'

def kind_place(name, cat):
    n = name.lower()
    if 'futsal' in n: return 'futsal'
    if 'stadium' in n: return 'stadium'
    if 'football' in n or 'soccer' in n or 'turf' in n: return 'football'
    if 'cricket' in n: return 'cricket'
    if cat == 'stadium_arena' and re.search(r'\barena\b', n): return 'stadium'
    return 'open'   # a place category alone does not make a stadium: the name must say so

def gid(oid):  # a short, stable id from the Overture id, so saved networks keep their grounds after a rebuild
    return hashlib.sha1(oid.encode()).hexdigest()[:8]

# Wikipedia's articles on each state's sports venues (prep/fetch_wiki_grounds.py): a ground they describe is
# marked with the article; a venue with an article and coordinates but missing from both maps is added
def wiki_for(name):
    f = ROOT / 'data' / 'raw' / 'wiki' / f'grounds_{name}.json'
    if not f.exists(): print(name, 'NO WIKIPEDIA FILE: run prep/fetch_wiki_grounds.py for it'); return []
    return json.loads(f.read_text(encoding='utf-8'))

# two Wikipedia articles for one venue: the first is kept on the map as a second article of the second
# (user's decision, December 2026: both pairs are 190-230 m apart and are one ground)
WIKI_SAME = {
    'Jorhat District Sports Association Ground': 'Jorhat Stadium',
    'Polytechnic Institute Ground': 'Narsinghgarh International Cricket Stadium',
}

out = []
for st, name in STATES.items():
    sd = [d for d in DIST if d[1] == st]; border = unary_union([d[3] for d in sd])
    def where(pt):
        for did, _, dn, g in sd:
            if g.contains(pt): return did
        return None
    osm = []
    for r in pq.read_table(ROOT / f'data/raw/overture/grounds_{name}_landuse.parquet').to_pylist():
        t = tags(r['source_tags']); k = kind_osm(r['class'], t) if r['class'] in ('stadium', 'pitch', 'recreation_ground') else None
        if not k: continue
        g = wkb.loads(r['geometry']); c = g.representative_point() if g.geom_type != 'Point' else g
        if not border.contains(c): continue
        nm = ((r['names'] or {}).get('primary') or t.get('name') or '').strip()
        a = round(area_m2(g, c.y)) if g.geom_type in ('Polygon', 'MultiPolygon') else None
        if a is not None and a < 300 and not nm: continue   # a court or a strip, not a ground
        if re.search(r'\bindoor\b', nm, re.I): continue   # an indoor stadium is a hall, not a ground
        osm.append({'id': gid(r['id']), 'k': k, 'n': nm, 'x': round(c.x, 5), 'y': round(c.y, 5), 'a': a, 's': 'osm', 'sp': t.get('sport') or '', 'g': g, 'd': where(c)})
    # a stadium area usually holds its own pitch: keep one, the stadium, with the pitch's sport and the larger name
    osm.sort(key=lambda o: o['k'] != 'stadium')
    keep = []
    for o in osm:
        twin = next((s for s in keep if s['k'] == 'stadium' and (s['g'].intersects(o['g']) or s['g'].distance(o['g']) < 0.0003)), None)
        if twin and o['k'] != 'stadium':
            twin['sp'] = twin['sp'] or o['sp']; twin['n'] = twin['n'] or o['n']; twin['a'] = max(twin['a'] or 0, o['a'] or 0) or None; continue
        keep.append(o)
    tree = STRtree([o['g'] for o in keep]) if keep else None
    places = 0
    for r in pq.read_table(ROOT / f'data/raw/overture/grounds_{name}_places.parquet').to_pylist():
        nm = ((r['names'] or {}).get('primary') or '').strip(); cat = r['basic_category'] or ''
        if r.get('operating_status') in ('permanently_closed',): continue
        if not (cat in CAT_OK or NAME_OK.search(nm)) or NAME_NO.search(nm) or not nm: continue
        if not NAME_OK.search(nm) and cat in CAT_LOOSE and not FIELDISH.search(nm): continue
        if cat in ('sporting_goods_store', 'gym', 'restaurant'): continue
        p = wkb.loads(r['geometry'])
        if not border.contains(p): continue
        near = None
        if tree is not None:
            i = tree.nearest(p); near = keep[i] if keep[i]['g'].distance(p) * 111320 < 150 else None
        if near:
            if not near['n']: near['n'] = nm
            pk = kind_place(nm, cat)   # the name can say more than the map: "... Stadium", "... Football Ground"
            if near['k'] in ('open', 'multi', 'cricket') and pk in ('stadium', 'football') and nm == near['n']: near['k'] = pk
            near.setdefault('also', nm)
            continue
        dup = next((o for o in out if o['s'] == 'pl' and o['n'].lower() == nm.lower() and abs(o['x'] - p.x) < 0.03 and abs(o['y'] - p.y) < 0.03), None)
        if dup:
            if r['confidence'] > dup['c']: dup.update(x=round(p.x, 5), y=round(p.y, 5), c=round(r['confidence'], 2), d=where(p))
            continue
        ds = sorted({s['dataset'] for s in r['sources'] if s['dataset'] != 'Overture'})
        out.append({'id': gid(r['id']), 'k': kind_place(nm, cat), 'n': nm, 'x': round(p.x, 5), 'y': round(p.y, 5), 'a': None, 's': 'pl', 'c': round(r['confidence'], 2), 'via': ', '.join(ds), 'd': where(p)}); places += 1
    for o in keep:
        o.pop('g'); o.pop('also', None); out.append(o)
    wadd = 0; WIKI = wiki_for(name)
    GENERIC = {'stadium', 'ground', 'grounds', 'cricket', 'football', 'association', 'district', 'sports', 'international', 'field', 'complex', 'club', 'main', 'the', 'and'}
    def words(t): return {w for w in re.findall(r'[a-z]{3,}', re.sub(r'\(.*?\)', '', t.lower())) if w not in GENERIC}
    def near_km(o, p): return ((o['x'] - p.x) * 99.0) ** 2 + ((o['y'] - p.y) * 111.2) ** 2
    todo = []
    for w in WIKI:
        if w['title'] in WIKI_SAME: continue   # merged below into the article it duplicates
        p = Point(w['lon'], w['lat'])
        if border.buffer(0.01).contains(p): todo.append((w, p))
    # within 800 m and the same state: first a ground with the same name (Jorhat Stadium -> Jorhat Stadium), then one with all the
    # article's distinctive words, then one sharing some of them, then the nearest unmatched sports ground within 800 m; otherwise the venue is added as "On Wikipedia only"
    def norm(t): return ' '.join(re.findall(r'[a-z0-9]+', re.sub(r'\(.*?\)', '', t.lower())))
    for pas in ('same', 'all', 'any', 'near'):   # the same name first, then every distinctive word shared, then some, then distance alone
        rest = []
        for w, p in todo:
            cand = sorted((o for o in out if not o.get('w') and o['d'] is not None and D_ST.get(o['d']) == st and near_km(o, p) < 0.8 ** 2), key=lambda o: near_km(o, p))
            ww = words(w['title'])
            if pas == 'same': hit = next((o for o in cand if norm(w['title']) == norm(o['n'] or '')), None)
            elif pas == 'all': hit = next((o for o in cand if ww and ww <= words(o['n'] or '')), None)
            elif pas == 'any': hit = next((o for o in cand if ww & words(o['n'] or '')), None)
            else: hit = next((o for o in cand[:5] if o['k'] in ('stadium', 'cricket', 'football', 'multi')), None)
            if not hit: rest.append((w, p)); continue
            hit['w'] = w['title']; print('  wiki', w['title'], '->', hit['n'] or '(unnamed)', round(near_km(hit, p) ** 0.5 * 1000), 'm')
            wk = kind_place(w['title'], 'stadium_arena' if 'stadium' in w['title'].lower() else '')
            if hit['k'] == 'open' and wk != 'open': hit['k'] = wk
            if not hit['n']: hit['n'] = w['title']
        todo = rest
    for w, p in todo:
        wk = kind_place(w['title'], 'stadium_arena' if 'stadium' in w['title'].lower() else '')
        out.append({'id': gid('wiki:' + w['title']), 'k': wk, 'n': w['title'], 'x': round(p.x, 5), 'y': round(p.y, 5), 's': 'wiki', 'w': w['title'], 'd': where(p)}); wadd += 1
        print('  wiki', w['title'], '-> added (On Wikipedia only)', wk)
    for w in WIKI:
        if w['title'] not in WIKI_SAME: continue
        o = next((o for o in out if o.get('w') == WIKI_SAME[w['title']]), None)
        if o: o['w2'] = w['title']; print('  wiki', w['title'], '-> same as', o['n'], '(merged)')
    print(name, 'Wikipedia venues', len(WIKI), '| added', wadd)
    print(name, 'OpenStreetMap grounds', len(keep), '| places added', places)

for o in out:
    if not o.get('sp'): o.pop('sp', None)
    if o.get('a') is None: o.pop('a', None)
# district corrections the boundaries get wrong, by ground id (a ground on a district line)
DIST_FIX = {
    '982e0745': 741,  # Mining Ground (Mining Cricket Stadium), Rangpo: Pakyong district, not Namchi (user's correction, December 2026)
}
for o in out:
    if o['id'] in DIST_FIX: o['d'] = DIST_FIX[o['id']]
out.sort(key=lambda o: (o['d'] or 0, o['k'], o['n']))
c = collections.Counter(o['k'] for o in out)
print('total', len(out), dict(c), '| named', sum(1 for o in out if o['n']))
(ROOT / 'data' / 'grounds.json').write_text(json.dumps({
    'states': sorted(STATES), 'g': out,
    'kinds': {'stadium': 'Stadium', 'football': 'Football ground', 'multi': 'Ground for several sports', 'cricket': 'Cricket ground', 'open': 'Open ground', 'futsal': 'Futsal arena'},
    'credit': 'Grounds: © OpenStreetMap contributors (ODbL) and Overture Maps places (CDLA Permissive 2.0), via Overture Maps release 2026-11-18.0',
}, ensure_ascii=False, separators=(',', ':')))
