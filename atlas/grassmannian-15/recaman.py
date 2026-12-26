"""Prefix rank audit, Python 3.10+. Integer bit rows, no missing observations.
Use --full for depth 12 (~134 million steps), default for a small smoke test.
"""
import argparse
import json


def obstruction(n):
    # out[i] stores the decision at step i+1. Up = 1, down = 0.
    out = bytearray(n)
    a = 0
    seen = bytearray(1 << 16)
    seen[0] = 1
    for i in range(1, n + 1):
        candidate = a - i
        if candidate > 0 and not (seen[candidate >> 3] & (1 << (candidate & 7))):
            a = candidate
        else:
            a += i
            out[i-1] = 1
            if a >> 3 >= len(seen):
                seen.extend(bytearray(max(1<<20, (a >> 3) - len(seen) + 1)))
        seen[a >> 3] |= 1 << (a & 7)
    return out


def pack(bits):
    # Conversion by eight strided byte slices.
    # The last byte, if partial, is never queried beyond the supplied data.
    stream = bytearray((len(bits)+7)//8)
    for r in range(8):
        table = bytes([0, 1 << r] + [0]*254)
        block = bits[r::8].translate(table)
        for i, x in enumerate(block):
            stream[i] |= x
    return stream


def prefix_ranks(bs, j, largest, widths):
    """Row t concatenates the dyadic blocks b[2^i*t : 2^i*(t+1)] for i<=j."""
    assert largest * (1 << j) <= len(bs)
    size = (2 << j) - 1
    pivots = [0]*size
    rank, result, full = 0, {}, None
    packed = pack(bs[:largest << j]) if j >= 8 else None
    final_relation = []
    for t in range(largest):
        row = 0
        for i in range(min(3,j+1)):
            width = 1 << i
            for r in range(width):
                row |= bs[t*width + r] << (width - 1 + r)
        for i in range(3,j+1):
            width = 1 << i
            if packed is None:
                v = 0
                for r in range(width):
                    v |= bs[t*width+r] << r
            else:
                lo = t*(width//8)
                v = int.from_bytes(packed[lo:lo+width//8], 'little')
            row |= v << (width-1)
        original = row
        while row:
            p = row.bit_length()-1
            if not pivots[p]:
                if rank+1 == size:
                    # Unique nonzero dependence at the previous prefix.
                    # Solve by substitution in order of increasing high bit.
                    witness = 0
                    for c,basis in enumerate(pivots):
                        if not basis or (basis & witness).bit_count()%2:
                            witness |= 1 << c
                    assert (original & witness).bit_count()%2 == 1
                    assert all((r & witness).bit_count()%2==0 for r in pivots)
                    for c in range(size):
                        if (witness >> c) & 1:
                            i = (c+1).bit_length()-1
                            final_relation.append((i,c+1-(1<<i)))
                pivots[p] = row
                rank += 1
                break
            row ^= pivots[p]
        if t+1 in widths:
            result[t+1] = rank
        if rank == size:
            full = t+1
            for w in widths:
                if full <= w <= largest:
                    result[w] = size
            break
    return {'depth':j, 'directions':size, 'first_full_width':full, 'rank':result, 'last_relation':final_relation}


def slips(bits):
    return sum(a==b for a,b in zip(bits,bits[1:]))


def run(full=False):
    maxdepth = 12 if full else 8
    width = (1 << 15) if full else 1024
    n = width << maxdepth
    seq = obstruction(n)
    assert seq[:6] == bytearray([1,1,1,0,1,1])
    assert slips(seq[:50000]) == 617
    widths = {1<<i for i in range(6,maxdepth+4)} | {255,257,384,390,511,768,1023}
    results = []
    for j in range(maxdepth+1):
        p = prefix_ranks(seq,j,width,widths)
        results.append(p)
        print(j,p['first_full_width'],len(p['last_relation']),p['last_relation'][:8],flush=True)
    assert results[7]['rank'][256] == 221
    if full:
        assert [x['first_full_width'] for x in results]==[1,4,12,22,34,146,167,402,690,2352,4476,25490,25490]
    return {'steps':n, 'max_width':width, 'profiles':results}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--full',action='store_true')
    args = parser.parse_args()
    result=run(args.full)
    with open('ranks.json' if args.full else 'ranks-small.json','w') as f: json.dump(result,f,indent=2)
