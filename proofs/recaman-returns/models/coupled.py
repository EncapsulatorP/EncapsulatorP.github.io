"""One lap is one simultaneous paired-map step and one matrix exponential."""
import cmath,csv,math
from pathlib import Path
import numpy as np
from scipy.linalg import expm
if not __debug__: raise RuntimeError('Enable assertions')
x,y=1.15,1.983
c,g=1.4336925837788569,2.7298290025318253
def C(z): return (2+7*z-(2+5*z)*cmath.cos(math.pi*z))/4
def step(z,w):
    u,v=C(z),C(w)
    B=g*.5*(math.tanh(u.real)-math.tanh(v.real))
    return cmath.exp(u*(math.log(c)-B)),cmath.exp(v*(math.log(c)+B)),B
D=np.diag([0.,1.,0.,1.,0.])
gaps=np.array([728.,3390.,314.,76.])
J=np.sqrt(np.exp(np.mean(np.log(gaps)))/gaps)
H=np.diag(J,1)+np.diag(J,-1)
sigma=np.linalg.eigvalsh(H)[-2]
gain=2*sigma/step(x,y)[2]
dark=np.sqrt(np.array([57148.,0,266115,0,64410])/387673)
dark[2]*=-1
P=np.outer(dark,dark)
assert np.linalg.norm(H@dark)<1e-13
M=np.eye(5,dtype=complex)
z,w=x+.003+.002j,y-.003+.001j
with (Path(__file__).parent/'laps.csv').open('w',newline='') as out:
    wr=csv.writer(out,lineterminator='\n')
    wr.writerow('lap z_re z_im w_re w_im B_for_next_lap operator_error total_from_site_1 p1 p2 p3 p4 p5'.split())
    for i in range(45):
        zn,wn,B=step(z,w)
        assert abs(B)>.326
        pop=abs(M[:,0])**2
        wr.writerow([i,z.real,z.imag,w.real,w.imag,B,np.linalg.norm(M-P,2),sum(pop),*(pop/sum(pop))])
        if i==44: break
        M=expm(-1j*H-gain*abs(B)*D)@M
        assert np.linalg.norm(P@M-P)<1e-12
        z,w=zn,wn
print('44 laps, gain',gain,'operator error',np.linalg.norm(M-P,2))
assert np.linalg.norm(M-P,2)<1e-12
assert np.max(abs(pop/sum(pop)-dark**2))<1e-12
