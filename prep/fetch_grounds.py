#!/usr/bin/env python3
"""Download Overture Maps (release 2026-11-18.0) features that may be sports grounds, for one box
(default: Sikkim), from Overture's public S3 bucket:
  - base/land_use: OpenStreetMap areas tagged as pitches, stadiums, sports centres, recreation grounds, playgrounds
  - places/place: named places in sports categories (stadiums, football clubs, sports fields...)
Writes data/raw/overture/grounds_<name>_landuse.parquet and grounds_<name>_places.parquet.
Only row groups whose bounding boxes meet the box are read."""
import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc, sys, time
from concurrent.futures import ThreadPoolExecutor
NAME, X0, X1, Y0, Y1 = (sys.argv[1], *map(float, sys.argv[2:6])) if len(sys.argv) > 5 else ('sikkim', 88.0, 88.95, 27.05, 28.15)
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
R = 'overturemaps-us-west-2/release/2026-11-18.0/'
def rg_hits(path):
    f = pq.ParquetFile(path, filesystem=s3); md = f.metadata
    names = [md.schema.column(i).path for i in range(md.num_columns)]
    ix = {n: names.index('bbox.' + n) for n in ['xmin', 'xmax', 'ymin', 'ymax']}
    hits = []
    for r in range(md.num_row_groups):
        g = md.row_group(r); st = {n: g.column(i).statistics for n, i in ix.items()}
        if st['xmax'].min > X1 or st['xmin'].max < X0 or st['ymax'].min > Y1 or st['ymin'].max < Y0: continue
        hits.append(r)
    return path, hits
def fetch(theme, cols, keep, out):
    t0 = time.time(); p = R + theme
    files = sorted(i.path for i in s3.get_file_info(fs.FileSelector(p)) if i.path.endswith('.parquet') or 'part-' in i.path)
    with ThreadPoolExecutor(16) as ex: res = [x for x in ex.map(rg_hits, files) if x[1]]
    print(theme, 'files', len(files), 'with hits', len(res), 'row groups', sum(len(h) for _, h in res), flush=True)
    def get(arg):
        path, hits = arg; f = pq.ParquetFile(path, filesystem=s3); o = []
        for r in hits:
            t = f.read_row_group(r, columns=cols); b = t['bbox']
            m = pc.and_(pc.and_(pc.less_equal(pc.struct_field(b, 'xmin'), X1), pc.greater_equal(pc.struct_field(b, 'xmax'), X0)),
                        pc.and_(pc.less_equal(pc.struct_field(b, 'ymin'), Y1), pc.greater_equal(pc.struct_field(b, 'ymax'), Y0)))
            t = t.filter(m)
            if t.num_rows: t = t.filter(keep(t))
            if t.num_rows: o.append(t)
        return o
    tabs = []
    with ThreadPoolExecutor(8) as ex:
        for o in ex.map(get, res): tabs += o
    if not tabs: print(theme, 'NOTHING FOUND'); return
    T = pa.concat_tables(tabs); pq.write_table(T, out, compression='zstd'); print(theme, 'rows', T.num_rows, round(time.time() - t0), 's', flush=True)
LU = ['pitch', 'stadium', 'sports_centre', 'recreation_ground', 'playground', 'track', 'park', 'school']
if 'places' not in sys.argv[6:]: fetch('theme=base/type=land_use/', ['id', 'subtype', 'class', 'names', 'geometry', 'bbox', 'surface', 'source_tags', 'sources'],
      lambda t: pc.is_in(t['class'], pa.array(LU)), f'/home/user/india-map/data/raw/overture/grounds_{NAME}_landuse.parquet')
fetch('theme=places/type=place/', ['id', 'names', 'basic_category', 'taxonomy', 'confidence', 'operating_status', 'geometry', 'bbox', 'addresses', 'sources', 'websites'],
      lambda t: pc.invert(pc.is_null(t['id'])), f'/home/user/india-map/data/raw/overture/grounds_{NAME}_places.parquet')
