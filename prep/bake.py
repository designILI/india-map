#!/usr/bin/env python3
"""Assemble the self-contained index.html from src/app.html, vendor/*.js and data/. Stdlib only."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = [("d3.min.js", "ISC"), ("topojson-client.min.js", "ISC"), ("jspdf.umd.min.js", "MIT"), ("jspdf.plugin.autotable.min.js", "MIT"), ("pdf-fonts.js", "SIL OFL 1.1"), ("qrcode.js", "MIT")]


def js(obj, sid):
    t = json.dumps(obj, separators=(",", ":"), ensure_ascii=False).replace("<", "\\u003c")
    return f'<script id="{sid}" type="application/json">{t}</script>'


html = (ROOT / "src" / "app.html").read_text(encoding="utf-8")
libs = "\n".join(f"<script>/* {n} ({lic} licence, see vendor/) */\n{(ROOT / 'vendor' / n).read_text(encoding='utf-8').replace('</script', '<\\/script').replace('//# sourceMappingURL=', '// ')}\n</script>" for n, lic in VENDOR)
data = js(json.loads((ROOT / "data" / "india.topo.json").read_text(encoding="utf-8")), "topo") + "\n" + \
       js(json.loads((ROOT / "data" / "population.json").read_text(encoding="utf-8")), "pop") + "\n" + \
       js(json.loads((ROOT / "data" / "ages.json").read_text(encoding="utf-8")), "ages") + "\n" + \
       js(json.loads((ROOT / "data" / "indicators.json").read_text(encoding="utf-8")), "ind") + "\n" + \
       js({k: v for k, v in json.loads((ROOT / "data" / "places.json").read_text(encoding="utf-8")).items() if k != "review"}, "places") + "\n" + \
       js(json.loads((ROOT / "data" / "football.json").read_text(encoding="utf-8")), "fb") + "\n" + \
       js(json.loads((ROOT / "data" / "schools.json").read_text(encoding="utf-8")), "sch") + "\n" + \
       js(json.loads((ROOT / "data" / "grounds.json").read_text(encoding="utf-8")), "gnd")
assert "<!--VENDOR-->" in html and "<!--DATA-->" in html
assert "/*EXPLORE*/" in html
import base64
def data_uri(name):
    return "'data:image/png;base64," + base64.b64encode((ROOT / "assets" / name).read_bytes()).decode() + "'"
html = html.replace("/*EXPLORE*/", (ROOT / "src" / "explore.js").read_text(encoding="utf-8") + "\n" + (ROOT / "src" / "football.js").read_text(encoding="utf-8") + "\n" + (ROOT / "src" / "reports.js").read_text(encoding="utf-8") + "\n" + (ROOT / "src" / "schools.js").read_text(encoding="utf-8") + "\n" + (ROOT / "src" / "guide.js").read_text(encoding="utf-8") + "\n" + (ROOT / "src" / "share.js").read_text(encoding="utf-8") + "\n" + (ROOT / "src" / "sound.js").read_text(encoding="utf-8") + "\n" + (ROOT / "src" / "ask.js").read_text(encoding="utf-8"))
for tag, name in (("/*KBU_MARK*/''", "kbu-mark.png"),):
    assert html.count(tag) == 1, tag
    html = html.replace(tag, data_uri(name))
out = html.replace("<!--VENDOR-->", libs).replace("<!--DATA-->", data)
(ROOT / "index.html").write_text(out, encoding="utf-8")
print(f"wrote index.html ({len(out.encode()) / 1024:.0f} KB)")
