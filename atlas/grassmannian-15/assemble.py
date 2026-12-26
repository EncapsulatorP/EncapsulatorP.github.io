from pathlib import Path
import json
files=['golay','modular','flights','ranks','controls']
data={k:json.loads(Path(k+'.json').read_text()) for k in files}
page=Path('study.html').read_text()
page=page.replace('<!--proof-->',Path('proof.inc').read_text()).replace('/*logic*/',Path('viewer.js').read_text())
page=page.replace('DATA_PLACEHOLDER',json.dumps(data,separators=(',',':')))
Path('Grassmannian-15.html').write_text(page)
