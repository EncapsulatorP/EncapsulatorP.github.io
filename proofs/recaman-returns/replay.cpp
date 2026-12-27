// Independent compressed Recaman replay with one ordered union of intervals.
// g++ -std=c++17 -O3 replay.cpp -o replay
// ./replay > hits.csv 2> checkpoints.csv
// Also writes cluster.csv for the five-hole cascade.
#include <algorithm>
#include <cassert>
#include <cstdint>
#include <iostream>
#include <fstream>
#include <iterator>
#include <map>
#include <utility>
#include <vector>

using I = std::int64_t;
constexpr I cutoff = 250000, ceiling_value = 10163;

class Occupied {
    // Disjoint maximal closed intervals. Both 0 and 1 have been visited at t = 1.
    std::map<I, I> spans{{0, 1}};

public:
    I maximum() const { return spans.rbegin()->second; }

    bool has(I x) const {
        auto it = spans.upper_bound(x);
        return it != spans.begin() && std::prev(it)->second >= x;
    }

    void insert(I lo, I hi) {
        if (lo > hi) return;
        assert(lo > 0);
        auto it = spans.upper_bound(lo);
        auto base = std::prev(it); // The interval starting at 0 exists.
        if (base->second < lo - 1) base = spans.emplace_hint(it, lo, hi);
        else base->second = std::max(base->second, hi);
        while (it != spans.end() && it->first <= base->second + 1) {
            base->second = std::max(base->second, it->second);
            it = spans.erase(it);
        }
    }

    // First k >= 1 for which L-k is nonpositive or already occupied.
    I blocked(I L) const {
        if (L <= 1) return 1;
        return L - std::min(L - 1, std::prev(spans.lower_bound(L))->second);
    }

    // First k in [1,limit] for which G-3k is positive and free.
    // Skip the entire occupied interval retaining the same remainder modulo 3.
    I free_on_stride(I G, I limit) const {
        I k = 1;
        if (limit < 1 || G <= 3) return limit + 1;
        auto it = spans.upper_bound(G - 3);
        while (k <= limit && G - 3*k > 0) {
            const I value = G - 3*k;
            while (std::prev(it)->first > value) --it;
            const auto& [lo, hi] = *std::prev(it);
            if (value > hi) return k;
            k += (value - lo)/3 + 1;
        }
        return limit + 1;
    }
};

class Replay {
    std::ofstream trace{"cluster.csv"};
    Occupied occupied;
    I t = 1, x = 1, direction = 1, flips = 0, holes = ceiling_value - 1;
    std::vector<std::pair<I, I>> hits;

    void visit(I step, I value) {
        if (value <= ceiling_value && !occupied.has(value)) {
            --holes;
            if (step > cutoff) hits.emplace_back(step, value);
        }
    }

    void run(I end) {
        // Under alternation, lower landings are L-k and upper landings U+k.
        // The attempted subtractions for upper landings are G-3k. All of
        // these tests are below values added earlier within the same run.
        const bool up = direction == 1;
        const I L = up ? x - t : x, U = up ? x : x + t;
        const I G = L - t + (up ? 0 : 2);
        const I k_low = occupied.blocked(L);
        const I low_step = t + 2*k_low - up;
        const I last = std::min(end, low_step - 1);
        const I k_high = occupied.free_on_stride(G, (last - t + !up)/2);
        const I high_step = t + 2*k_high - !up;
        const I event = std::min(low_step, high_step);
        // Only the log filter uses an already-known step. No branch in the
        // orbit generation depends on this window or any target value.
        if (event >= 394178473629476LL - 50000 && t <= 394178473633984LL + 100 && event <= end)
            trace << t << ',' << x << ',' << direction << ',' << L << ',' << G
                  << ',' << low_step << ',' << k_high << ',' << event << ','
                  << (event == low_step ? "++" : "--") << ','
                  << (event == low_step ? L-k_low+2*event : G-3*k_high) << '\n';

        // Insert the alternating segment as two intervals. Only entries
        // within the original band need individual checks for the hit log.
        const I length = std::min(event - 1, end) - t;
        const I lows = (length + up)/2, highs = length - lows;
        for (I k = std::max<I>(1, L - ceiling_value); k <= lows; ++k)
            visit(t + 2*k - up, L - k);
        for (I k = 1; k <= std::min(highs, ceiling_value - U); ++k)
            visit(t + 2*k - !up, U + k);
        occupied.insert(L - lows, L - 1);
        occupied.insert(U + 1, U + highs);

        if (event <= end) {
            t = event;
            direction = event == low_step ? 1 : -1;
            x = direction == 1 ? L - k_low + 2*t : G - 3*k_high;
            visit(t, x);
            occupied.insert(x, x);
            ++flips;
        } else {
            t = end;
            if (length % 2) direction = -direction;
            x = direction == 1 ? U + highs : L - lows;
        }
    }

public:
    Replay() {
        trace << "start,value,sign,L,G,first_P_block,Q_index_or_one_past_limit,event,type,landing\n";
    }
    void advance(I end) {
        while (t < end) run(end);
        std::cerr << t << ',' << x << ',' << occupied.maximum() << ','
                  << flips << ',' << holes << '\n';
    }
    void output() {
        std::sort(hits.begin(), hits.end());
        std::cout << "step,value\n";
        for (auto [step, value] : hits) std::cout << step << ',' << value << '\n';
    }
};

int main() {
    std::cerr << "step,last,maximum,reversals,holes_1_to_10163\n";
    Replay orbit;
    for (I end : {2499, 175000, 250000, 1000000, 10000000}) orbit.advance(end);
    for (I end = 100000000; end <= 1000000000000000LL; end *= 10) orbit.advance(end);
    orbit.output();
}
