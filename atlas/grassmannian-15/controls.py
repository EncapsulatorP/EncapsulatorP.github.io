"""Depth 7 controls with exactly matched phase-slip counts. Python 3.10+."""
import random
import json
from statistics import mean, median
from recaman import obstruction, prefix_ranks

N=256*128
B=500
rng=random.Random(137)
real=obstruction(N)
positions=[i for i in range(1,N) if real[i]==real[i-1]]
blocks=[(i,min(i+128,N)) for i in range(1,N,128)]
byblock=[[p for p in positions if i<=p<j] for i,j in blocks]


def rank(seq):
    return prefix_ranks(seq,7,256,{256})['rank'][256]


def make(pos):
    assert len(set(pos))==len(positions)
    indicators=bytearray(N)
    for p in pos:
        indicators[p]=1
    seq=bytearray(N)
    seq[0]=real[0]
    for i in range(1,N):
        seq[i]=seq[i-1]^1^indicators[i]
    return seq


def permuted(kind):
    if kind=='uniform':
        return rng.sample(range(1,N),len(positions))
    if kind=='gaps':
        gaps=[b-a for a,b in zip(positions,positions[1:])]
        rng.shuffle(gaps)
        out=[positions[0]]
        for step in gaps:
            out.append(out[-1]+step)
        return out
    out=[]
    for (lo,hi),p in zip(blocks,byblock):
        if kind=='local':
            out.extend(rng.sample(range(lo,hi),len(p)))
        elif kind=='rotate':
            delta=rng.randrange(hi-lo)
            out.extend(lo+(t-lo+delta)%(hi-lo) for t in p)
    return out


def main():
    assert real==make(positions)
    obs=rank(real)
    assert obs==221
    result=dict(steps=N,depth=7,width=256,observed=obs,slips=len(positions),trials=B,seed=137)
    for name in ['uniform','local','gaps','rotate']:
        sims=[rank(make(permuted(name))) for _ in range(B)]
        item={'min':min(sims),'max':max(sims),'mean':mean(sims),'median':median(sims),
              'at_or_below':sum(r<=obs for r in sims)}
        print(name,item,flush=True)
        result[name]={**item,'values':sims}
    with open('controls.json','w') as f:
        json.dump(result,f)


if __name__=='__main__':
    main()
