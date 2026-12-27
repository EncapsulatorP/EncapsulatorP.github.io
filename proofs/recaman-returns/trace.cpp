// Recaman, using low states and maximal (+,-) runs. No external input.
#include <algorithm>
#include <array>
#include <cassert>
#include <iostream>
#include <cstdint>
#include <fstream>
#include <map>
#include <vector>
using I=std::int64_t;
constexpr I T=100000000000000, limit=1000000000000000, B=10163;
constexpr std::array<I,5> watch={9168,8076,2991,2520,2406};
struct History {
    std::map<I,I> a{{0,0}};
    bool seen(I v) const {return v<=0 || std::prev(a.upper_bound(v))->second>=v;}
    I pred(I v) const {return std::min(v,std::prev(a.upper_bound(v))->second);}
    void add(I l,I r){
        if(r<l)return;
        assert(l>0);
        auto hi=a.upper_bound(l),lo=std::prev(hi);
        if(lo->second<l-1)lo=a.emplace_hint(hi,l,r);
        else lo->second=std::max(lo->second,r);
        while(hi!=a.end()&&hi->first<=lo->second+1){
            lo->second=std::max(lo->second,hi->second);
            hi=a.erase(hi);
        }
    }
    // Return first positive open Q, if any, before the first blocked P.
    I search(I q,I m) const {
        if(q<=0)return -1;
        auto it=a.upper_bound(q);
        I j=0;
        while(j<=m && q-3*j>0){
            I v=q-3*j;
            while(std::prev(it)->first>v)--it;
            auto [l,r]=*std::prev(it);
            if(v>r)return j;
            j+=(v-l)/3+1;
        }
        return -1;
    }
};
struct Audit{
 I below=0,wrong=0,other=0,blocked=0,hits=0,miss=INT64_MAX,origin=0,firstQ=0,endpoint=0;
};
int main(){
    History H;
    std::ofstream first("small.csv"),status("barriers.csv"),prefix("prefix.csv"),runs("runs.csv"),checks("checks.csv");
    first<<"step,value\n";prefix<<"s,h,next,k,Y,X,lowest_P,prior_Q_occupied,P_open,Y_open,predecessor_occupied,target_open,predicted_step\n";
    status<<"hole,starts,starts_below,off_class,earlier_open_Q,earlier_blocked_P,hit,nearest_preemption_by_value,origin_of_nearest,first_Q,preempted_at_Q_value\n";
    runs<<"s,x,initial_Q,P_index,open_Q_index,event,landing\n";
    checks<<"step,last,maximum,reversals,holes_1_to_10163\n";
    I t=0,x=0,sign=0,f=0,holes=B;
    std::array<Audit,5> diag{};
    auto single=[&](int d){
        ++t;x+=d*t;assert(x>0);
        f+=d==sign;sign=d;
        if(x<=B && !H.seen(x)){--holes;if(t>250000)first<<t<<','<<x<<'\n';}
        H.add(x,x);
    };
    bool frozen=false;
    auto bridge=[&](){
        // Trigger on the first arrival at 11682 after T. Extract the open
        // multiples of 3 from this prefix, in descending order.
        assert(!frozen);frozen=true;
        assert(sign==-1 && t==394178473627800LL && x==11682 && x+t==394178473639482LL);
        I s=t,h=x;
        std::vector<I> targets;
        for(I z=h-3;z>0;z-=3) if(!H.seen(z))targets.push_back(z);
        assert(targets.size()==5 && std::equal(targets.begin(),targets.end(),watch.begin()));
        for(I b:targets){
            I k=(h-b)/3-3, Y=h+2*s+2, X=h+s-3;
            assert((h-b)%3==0 && k>=0 && H.seen(h-1) && !H.seen(b));
            assert(Y<=3*t && !H.seen(Y) && H.pred(X)<X-k);
            for(I j=0;j<k;j++)assert(H.seen(h-9-3*j));
            I e=s+6+2*k;
            prefix<<s<<','<<h<<','<<b<<','<<k<<','<<Y<<','<<X<<','<<X-k<<",1,1,1,1,1,"<<e<<std::endl;
            s=e;h=b;
        }
    };
    for(I end:{2499LL,175000LL,250000LL,1000000LL,10000000LL,100000000LL,1000000000LL,
        10000000000LL,100000000000LL,1000000000000LL,10000000000000LL,100000000000000LL,1000000000000000LL}){
        while(t<end){
            if(sign!=-1 || t<250000 || t+1==end){
                single(H.seen(x-t-1)?1:-1);continue;
            }
            if(t>=T && x==11682 && !frozen)bridge();
            I q=x-t-1,m=x-H.pred(x-1)-1,j=H.search(q,m),pairs=j<0?m:j;
            assert(pairs>=0);
            if(t>=T && holes>0){
                for(int i=0;i<5;i++){
                    I b=watch[i];Audit& d=diag[i];if(d.hits)continue;
                    if(q<b)++d.below;
                    else if((q-b)%3)++d.wrong;
                    else{
                        I stop=q-3*pairs;
                        assert(stop>=b);
                        if(j<0)++d.blocked;
                        else if(stop>b)++d.other;
                        else ++d.hits;
                        if(stop>b && stop-b<d.miss){d.miss=stop-b;d.origin=t;d.firstQ=q;d.endpoint=stop;}
                    }
                }
                if((j>=0 && q-3*j<100000)||(q<100000&&q>=0))
                    runs<<t<<','<<x<<','<<q<<','<<m<<','<<j<<','<<t+2*pairs+(j<0?2:1)<<','<<(j<0?x+2*t+3*pairs+3:q-3*j)<<'\n';
            }
            pairs=std::min(pairs,(end-t)/2);
            // Add the two disjoint tracks. Low hits can occur only once.
            for(I i=std::max(I(1),x-B);i<=pairs;i++){--holes;first<<t+2*i<<','<<x-i<<'\n';}
            H.add(x-pairs,x-1); H.add(x+t+1,x+t+pairs);
            t+=2*pairs; x-=pairs;
            if(t==end)break;
            if(t+1==end||j>=0)single(H.seen(x-t-1)?1:-1);
            else { single(1);assert(H.seen(x-t-1));single(1); }
        }
        checks<<t<<','<<x<<','<<H.a.rbegin()->second<<','<<f<<','<<holes<<std::endl;
        std::cerr<<t<<" reached\n";
        if(t==10000000000000LL || t==T)for(I h:watch)assert(!H.seen(h) && H.seen(h-1) && H.seen(h+1));
    }
    for(int i=0;i<5;i++){
        auto d=diag[i];assert(d.hits==1);
        status<<watch[i]<<','<<d.below+d.wrong+d.other+d.blocked+d.hits<<','<<d.below<<','<<d.wrong<<','<<d.other<<','<<d.blocked<<','<<d.hits<<','<<d.miss<<','<<d.origin<<','<<d.firstQ<<','<<d.endpoint<<'\n';
    }
    assert(holes==0 && frozen);
}
