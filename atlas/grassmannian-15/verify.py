"""Extra checks. Python 3.10+, no third-party modules."""
import json
from fractions import Fraction
from pathlib import Path
import sys
from recaman import obstruction
from golay import main as build_code
from flights import main as check_flights, project, valuation, flight, A,B,C,density


def load(name):
    return json.loads(Path(name+'.json').read_text())


def slow_rank(bits, depth, D):
    # Independent column elimination without packing or transposing in blocks.
    pivots={}
    for j in range(depth+1):
        stride=2**j
        for r in range(stride):
            col=sum(int(bits[i*stride+r])<<i for i in range(D))
            while col:
                low=col & -col
                if low not in pivots:
                    pivots[low]=col
                    break
                col^=pivots[low]
    return len(pivots)


def crosscheck():
    data=load('ranks')
    seq=obstruction(690*256)
    for row in data['profiles'][:9]:
        j=row['depth']
        w=row['first_full_width']
        n=2**(j+1)-1
        assert slow_rank(seq,j,w-1)==n-1 and slow_rank(seq,j,w)==n
    assert slow_rank(seq,7,256)==221
    assert slow_rank(seq,8,256)==253
    print('Cross-check of independent column elimination through depth 8 passed.')
    if '--full' in sys.argv:
        # Use a second implementation via a packed integer array of occupied slots.
        from array import array
        seen=array('Q',[0])*(1<<17)
        seen[0]=1
        a=0
        row=[]
        for i in range(1,52201963):
            v=a-i
            down=v>0 and not (seen[v//64] >> (v%64) & 1)
            a=v if down else a+i
            while a//64>=len(seen):
                seen.extend(array('Q',[0])*(1<<17))
            seen[a//64]|=1<<(a%64)
            if i%2048==488:
                row.append([not down])
            if i%2048==490:
                row[-1].append(not down)
        assert all(x==y for x,y in row[:-1]) and row[-1][0]!=row[-1][1]
        print('Depth-11 and depth-12 final witness independently reproduced:',row[-1])


def local_check():
    # Exhaustive CRT check of the finite valuation layers. No classification
    # table is used in counting these symbols.
    _,law=density()
    for p in [3,5,7]:
        N=p**6
        known=[0,0]
        unknown=0
        for t in range(N):
            z=[valuation(x,p) for x in flight(t)]
            if sum(e>0 for e in z)!=2:
                continue
            if max(z)>=6:
                unknown+=1
            else:
                s=project(z)['symbol']
                if s!=C:
                    known[int(s==B)]+=1
        for i,predicted in enumerate(law[p]):
            assert Fraction(known[i],N)<=predicted<=Fraction(known[i]+unknown,N)
    print('All three local probability pairs pass independent enumeration through p^6.')


if __name__=='__main__':
    assert json.loads(json.dumps(build_code()))==load('golay')
    assert json.loads(json.dumps(check_flights()))==load('flights')
    assert load('ranks')['max_width']==32768
    local_check()
    crosscheck()
