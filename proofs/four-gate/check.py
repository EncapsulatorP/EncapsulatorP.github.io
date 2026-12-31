"""Local proof replay. With Lake installed use lake env python3 check.py."""
import hashlib, json, re, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parent
file=root/'FourGateZeta.lean'
src=file.read_bytes()
for marker in ('sorry','admit','native_decide','axiom','unsafe','implemented_by','extern','sorryAx'):
    if re.search(rb'\b'+marker.encode()+rb'\b',src):
        raise ValueError('Forbidden token: '+marker)
if (root/'FourGateZeta.olean').exists():
    print('Checking source file directly. A cached build of it is not needed.')
version=subprocess.check_output(['lean','--version'],text=True).strip()
if 'version 4.19.0,' not in version:
    raise RuntimeError(version)
cmd=['lean','--trust=0','-DwarningAsError=true',file.name]
p=subprocess.run(cmd,cwd=root,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
print(p.stdout)
if p.returncode:
    sys.exit(p.returncode)
expected=set(re.findall(r'^#print axioms (\S+)',src.decode(),re.M))
observed={n:v.split(', ') for n,v in re.findall(r"'([^']+)' depends on axioms: \[([^\]]*)\]",p.stdout)}
if len(expected)!=28 or set(observed)!=expected:
    raise RuntimeError('Missing axiom reports')
for name,axioms in observed.items():
    if set(axioms)-{'propext','Classical.choice','Quot.sound'}:
        raise RuntimeError(name)
report={'command':cmd,'lean':version,'mathlib':'v4.19.0',
        'sha256':hashlib.sha256(src).hexdigest(),'source':file.name,
        'entry_points':len(observed),'exit':p.returncode,'axioms':observed}
(root/'lean-replay.json').write_text(json.dumps(report,indent=2)+'\n')
print('Checked',len(observed),'declarations and their dependencies')
