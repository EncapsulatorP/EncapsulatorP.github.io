"""Run under lake env python3 verify.py or with Lean and matching Mathlib already on the paths."""
from pathlib import Path
import hashlib, os, re, shutil, subprocess, sys, tempfile
import treasure_audit

root=Path(__file__).resolve().parent
modules=['Histories', 'ShiftPowers', 'Schedule', 'Returns', 'Stationary', 'TwoLeg', 'Boundary', 'Growth', 'HopfRead', 'Rare', 'Envelope', 'Aim', 'Decode', 'Driver', 'Crossing', 'RingRead', 'ParityLaw', 'ParityPartition', 'TopThirteen', 'Actual', 'FractalSchedules', 'Original', 'ParityAudit', 'Audit']
allowed={'propext','Classical.choice','Quot.sound'}
version=subprocess.check_output(['lean','--version'], text=True).strip()
print(version,flush=True)
if 'version 4.19.0,' not in version: raise SystemExit('Use the pinned toolchain')
count=0
with tempfile.TemporaryDirectory() as tmp:
    env=os.environ.copy()
    # Lake may have populated relative path entries. Resolve them before changing directory.
    env['LEAN_PATH']=os.pathsep.join([tmp]+[str(Path(p).resolve()) for p in
        env.get('LEAN_PATH','').split(os.pathsep) if p])
    for m in modules:
        f=root/(m+'.lean')
        s=f.read_text()
        if re.search(r'\b(sorry|admit|sorryAx|axiom|native_decide|unsafe)\b',s):
            raise SystemExit(f'Unexpected token in {f.name}')
        decl=re.findall(r'^(?:private )?theorem (\w+)',s,re.M)
        printed=[k.rsplit('.',1)[-1] for k in re.findall(r'^#print axioms ([.\w]+)',s,re.M)]
        if [n for n in printed if n in decl]!=decl or len(printed)!=len(set(printed)):
            raise SystemExit('Incomplete axiom report in '+m)
        shutil.copyfile(f,Path(tmp)/f.name)
        print('\n',f.name,hashlib.sha256(f.read_bytes()).hexdigest(),flush=True)
        p=subprocess.run(['lean','-DwarningAsError=true','-o',m+'.olean',f.name],
                         env=env,cwd=tmp,capture_output=True,text=True)
        log=p.stdout+p.stderr
        print(log.rstrip(),flush=True)
        if p.returncode: raise SystemExit(p.returncode)
        reports=re.findall(r'depends on axioms:\s*\[([^\]]*)\]',log)
        if len(reports)+log.count('does not depend on any axioms')!=len(printed):
            raise SystemExit('Axiom output incomplete for '+m)
        for group in reports:
            used={x.strip() for x in group.split(',')}
            if not used<=allowed: raise SystemExit('Unexpected dependencies '+str(used-allowed))
        count+=len(decl)
    treasure_audit.verify(Path(tmp), env, version, "--refresh-treasures" in sys.argv)
print(f'PASS. {count} theorem declarations, {len(modules)} modules including the import check.')
print('Zero admissions. No project axioms. All reported dependencies within',sorted(allowed))
