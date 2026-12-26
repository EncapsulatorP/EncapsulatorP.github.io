// Independent Recaman rank check. b_i = 1 for an upward step, 0 for a legal subtraction; b_1 = 1.
// Columns b(1 + 2^i t + r), 0<=i<=j, 0<=r<2^i, rows t<D. Reports rank over GF(2) and the depth-11 witness pair.
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
static uint8_t *b; static uint64_t *seen; static size_t seen_words;
static void gen(size_t n){ b=malloc(n+2); seen_words=(size_t)1<<26; seen=calloc(seen_words,8); uint64_t a=0; seen[0]=1;
  for(uint64_t i=1;i<=n;i++){ int down=0; if(a>i){ uint64_t v=a-i; if(!(seen[v>>6]>>(v&63)&1)){down=1;a=v;} } if(!down)a+=i;
    if((a>>6)>=seen_words){ size_t nw=seen_words*2; seen=realloc(seen,nw*8); memset(seen+seen_words,0,(nw-seen_words)*8); seen_words=nw; }
    seen[a>>6]|=1ULL<<(a&63); b[i]=!down; } }
static int rank(int j,size_t D){ size_t W=(D+63)/64, ncol=((size_t)1<<(j+1))-1; uint64_t *m=calloc(ncol*W,8); size_t c=0;
  for(int i=0;i<=j;i++) for(size_t r=0;r<((size_t)1<<i);r++,c++){ uint64_t *col=m+c*W; for(size_t t=0;t<D;t++) if(b[1+((size_t)t<<i)+r]) col[t>>6]|=1ULL<<(t&63); }
  // column elimination with pivot = lowest set row
  int *piv=malloc(D*sizeof(int)); for(size_t t=0;t<D;t++)piv[t]=-1; int rk=0;
  for(size_t k=0;k<ncol;k++){ uint64_t *col=m+k*W; for(;;){ size_t w=0; while(w<W&&!col[w])w++; if(w==W)break; size_t row=w*64+__builtin_ctzll(col[w]);
      if(piv[row]<0){piv[row]=(int)k;rk++;break;} uint64_t *o=m+(size_t)piv[row]*W; for(size_t x=w;x<W;x++)col[x]^=o[x]; } }
  free(m);free(piv);return rk; }
int main(int argc,char**argv){ int full=argc>1; size_t n=full?(size_t)4096*25490+8192:(size_t)1024*4476+4096; gen(n);
  printf("depth 7 width 255/256/257: %d %d %d\n",rank(7,255),rank(7,256),rank(7,257)); printf("depth 8 width 256: %d\n",rank(8,256));
  int dj[]={5,6,7,8,9,10}; size_t dw[]={146,167,402,690,2352,4476};
  for(int k=0;k<6;k++) printf("depth %d: width %zu -> %d, width %zu -> %d (full %d)\n",dj[k],dw[k]-1,rank(dj[k],dw[k]-1),dw[k],rank(dj[k],dw[k]),(1<<(dj[k]+1))-1);
  if(full){ size_t agree=0; for(size_t t=0;;t++){ if(b[2048*t+488]!=b[2048*t+490]){ printf("witness: columns agree for %zu rows; steps %zu and %zu have bits %d %d\n",agree,2048*t+488,2048*t+490,b[2048*t+488],b[2048*t+490]); break;} agree++; }
    printf("depth 11: width 25489 -> %d, width 25490 -> %d (full 4095)\n",rank(11,25489),rank(11,25490)); fflush(stdout);
    printf("depth 12: width 25489 -> %d, width 25490 -> %d (full 8191)\n",rank(12,25489),rank(12,25490)); }
  return 0; }
