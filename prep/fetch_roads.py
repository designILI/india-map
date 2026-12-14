#!/usr/bin/env python3
"""Download the Overture Maps road segments (release 2026-11-18.0, transportation theme) that
touch the north-east box, from Overture's public S3 bucket, to data/raw/overture/segments_ne.parquet.
Only row groups whose bounding boxes meet the box are read (about 0.6 GB of the 73 GB)."""
import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc, sys, time
from concurrent.futures import ThreadPoolExecutor
X0, X1, Y0, Y1 = 87.8, 97.6, 21.8, 29.7
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
p = 'overturemaps-us-west-2/release/2026-11-18.0/theme=transportation/type=segment/'
files = sorted(i.path for i in s3.get_file_info(fs.FileSelector(p)))
COLS = ['id', 'subtype', 'class', 'connectors', 'geometry', 'bbox', 'access_restrictions', 'road_surface']
def rg_hits(path):
    f = pq.ParquetFile(path, filesystem=s3); md = f.metadata; sch = f.schema_arrow
    names = [md.schema.column(i).path for i in range(md.num_columns)]
    ix = {n: names.index('bbox.' + n) for n in ['xmin', 'xmax', 'ymin', 'ymax']}
    hits = []
    for r in range(md.num_row_groups):
        g = md.row_group(r); st = {n: g.column(i).statistics for n, i in ix.items()}
        if st['xmax'].min > X1 or st['xmin'].max < X0 or st['ymax'].min > Y1 or st['ymin'].max < Y0: continue
        hits.append(r)
    return path, hits
t0 = time.time()
with ThreadPoolExecutor(16) as ex: res = list(ex.map(rg_hits, files))
res = [(p_, h) for p_, h in res if h]
print('files with hits', len(res), 'row groups', sum(len(h) for _, h in res), round(time.time() - t0), 's', flush=True)
def get(arg):
    path, hits = arg; f = pq.ParquetFile(path, filesystem=s3); out = []
    for r in hits:
        t = f.read_row_group(r, columns=COLS)
        b = t['bbox']; m = pc.and_(pc.and_(pc.less_equal(pc.struct_field(b, 'xmin'), X1), pc.greater_equal(pc.struct_field(b, 'xmax'), X0)),
                                   pc.and_(pc.less_equal(pc.struct_field(b, 'ymin'), Y1), pc.greater_equal(pc.struct_field(b, 'ymax'), Y0)))
        m = pc.and_(m, pc.equal(t['subtype'], 'road')); t = t.filter(m)
        if t.num_rows: out.append(t)
    return out
tabs = []
with ThreadPoolExecutor(8) as ex:
    for i, o in enumerate(ex.map(get, res)): tabs += o; print('done', i + 1, '/', len(res), sum(x.num_rows for x in tabs), round(time.time() - t0), 's', flush=True)
T = pa.concat_tables(tabs)
pq.write_table(T, '/home/user/india-map/data/raw/overture/segments_ne.parquet', compression='zstd')
print('rows', T.num_rows, 'time', round(time.time() - t0))
