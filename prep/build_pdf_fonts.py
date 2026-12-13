#!/usr/bin/env python3
"""Make vendor/pdf-fonts.js: Source Sans 3 Regular and Bold (Adobe, SIL OFL 1.1), cut down to the
Windows-1252 characters the PDF uses and renamed "Pitchmap Sans", as the licence's Reserved Font Name
requires for a modified version. Needs fontTools. Usage: build_pdf_fonts.py DIR_WITH_SourceSans3-{Regular,Bold}.ttf
(from https://raw.githubusercontent.com/adobe-fonts/source-sans/release/TTF/)."""
import base64, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
src = Path(sys.argv[1])
uni = list(range(0x20, 0x7f)) + list(range(0xa0, 0x100)) + [ord(c) for c in '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ']
out = []
for w, style in (('Regular', 'normal'), ('Bold', 'bold')):
    f = TTFont(src / f'SourceSans3-{w}.ttf')
    o = subset.Options(); o.hinting = False; o.layout_features = ['kern', 'liga']; o.name_IDs = ['*']; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=uni); s.subset(f)
    if 'DSIG' in f: del f['DSIG']
    fam, ps = 'Pitchmap Sans', f'PitchmapSans-{w}'
    for r in f['name'].names:
        if r.nameID in (1, 16): r.string = fam
        elif r.nameID == 4: r.string = f'{fam} {w}'
        elif r.nameID == 6: r.string = ps
        elif r.nameID == 3: r.string = f'{ps};derived from Source Sans 3'
    p = src / f'{ps}.ttf'; f.save(p)
    out.append(f"['{ps}.ttf','{style}','{base64.b64encode(p.read_bytes()).decode()}']")
(ROOT / 'vendor' / 'pdf-fonts.js').write_text("/* Pitchmap Sans: Source Sans 3 (Adobe, SIL Open Font License 1.1) cut down to the Windows-1252 characters and renamed, as the licence's Reserved Font Name requires for a modified version. Used only for the PDF. */\nwindow.PDF_FONTS = [" + ",".join(out) + "];\n")
print('wrote vendor/pdf-fonts.js')
