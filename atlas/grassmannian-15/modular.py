"""From a verified cycle shape to a symmetric-algebra trace and a Fourier-Jacobi coefficient."""
import json
from collections import defaultdict
from golay import main, eta_coefficients


def shifted(poly, a, b, cutoff):
    result=defaultdict(int,poly)
    for (n,k),v in poly.items():
        if n+a<=cutoff:
            result[n+a,k+b]-=v
    return {k:v for k,v in result.items() if v}


def inverse(poly, a, cutoff):
    result=defaultdict(int)
    for (n,k),v in poly.items():
        for i in range(n,cutoff+1,a):
            result[i,k]+=v
    return {k:v for k,v in result.items() if v}


def trace(cycles,N):
    # Symmetric algebra on a fresh copy of the 24 coordinates in every positive grade.
    c=[1]+[0]*N
    for d in cycles:
        for a in range(d,N+1,d):
            for i in range(a,N+1):
                c[i]+=c[i-a]
    return c


def coefficient(cycles,N):
    # eta_g times the weak Jacobi form phi_{-2,1}, convention of Wang and Williams.
    p={(1,-1):1,(1,0):-2,(1,1):1}
    for a in range(1,N):
        for d in cycles:
            p=shifted(p,a*d,0,N)
        for r in [-1,1]:
            for _ in range(2):
                p=shifted(p,a,r,N)
        for _ in range(4):
            p=inverse(p,a,N)
    eta=eta_coefficients(cycles,N)
    rows=[]
    for n in range(1,N+1):
        row={k:v for (j,k),v in sorted(p.items()) if j==n}
        assert all(row[-k]==v for k,v in row.items())
        assert sum(row.values())==0
        assert sum(k*k*v for k,v in row.items())==2*eta[n]
        rows.append(row)
    return rows


if __name__=='__main__':
    data=main()
    lengths=data['powers'][1]['cycle_lengths']
    t=trace(lengths,99)
    assert all(sum(t[j]*data['eta'][i-j] for j in range(i+1))==int(i==0) for i in range(100))
    result={'symmetric_trace':t, 'first_fourier_jacobi':coefficient(lengths,20)}
    print('Trace',t[:10])
    print('First three Fourier-Jacobi rows',result['first_fourier_jacobi'][:3])
    with open('modular.json','w') as f:
        json.dump(result,f,indent=2)
