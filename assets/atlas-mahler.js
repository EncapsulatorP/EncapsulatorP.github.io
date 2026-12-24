/* Exact finite example for the Collatz–Mahler note. No floating-point orbit data. */
(() => {
  "use strict";
  const blocks = 6;
  const maps = new Map([
    ["3p1", {a: 3n, c: 1n, name: "3n + 1"}],
    ["3m1", {a: 3n, c: -1n, name: "3n − 1"}],
    ["5p1", {a: 5n, c: 1n, name: "5n + 1"}]
  ]);
  function validate(depth, id) {
    if (!maps.has(id) || !Number.isInteger(depth) || depth < 1 || depth > 7)
      throw new RangeError("Choose a supported map and a depth from 1 to 7.");
  }
  function iterate(value, depth, id = "3p1") {
    validate(depth, id);
    const {a,c} = maps.get(id);
    for (let j = 0; j < depth; j++) {
      value = (value & 1n) === 0n ? value / 2n : (a * value + c) / 2n;
    }
    return value;
  }
  function minimum(depth, bits, id = "3p1") {
    validate(depth, id);
    if (!Number.isSafeInteger(bits) || bits < 1 || bits > 2 * blocks + 1)
      throw new RangeError("Bit count outside the calculator range.");
    const q = 2 ** depth;
    return id === "5p1" ? (bits + 1) * (q / 2) : Math.ceil(bits / 2) * q;
  }
  function precision(q, degree, id) {
    return id === "5p1" ? Math.max(0, Math.floor(degree / (q / 2)) - 1)
      : 2 * Math.floor(degree / q);
  }
  const cache = new Map();
  function coefficients(depth, id = "3p1") {
    validate(depth, id);
    const key = id + "-" + depth;
    if (cache.has(key)) return cache.get(key);
    const count = (blocks + 1) * (2 ** depth) + 1;
    const row = Array.from({length: count}, (_, i) => iterate(BigInt(i), depth, id));
    const a = [];
    for (let end = count; end > 0; --end) {
      a.push(row[0]);
      for (let i = 1; i < end; i++) row[i - 1] = row[i] - row[i - 1];
    }
    cache.set(key, Object.freeze(a));
    return a;
  }
  function example(depth, degree, id = "3p1") {
    validate(depth, id);
    if (!Number.isInteger(degree) || degree < 0 || degree > blocks * 2 ** depth)
      throw new RangeError("Choose a degree on the graph.");
    const q = 2 ** depth;
    const bits = precision(q, degree, id);
    const end = minimum(depth, bits + 1, id);
    const a = coefficients(depth, id);
    // Evaluate the omitted Newton tail backwards, starting with binom(x,x)=1.
    // The full polynomial agrees through degree, so x <= degree cannot fail.
    for (let x = degree + 1; x <= end; x++) {
      let error = 0n, choose = 1n;
      for (let k = x; k > degree; k--) {
        error += choose * a[k];
        choose = choose * BigInt(k) / BigInt(x - k + 1);
      }
      if (BigInt.asUintN(bits, error) !== 0n) throw new Error("Tail bound violated.");
      if (BigInt.asUintN(bits + 1, error) !== 0n) {
        const actual = iterate(BigInt(x), depth, id);
        return {depth, degree, id, bits, q, end, x, actual, fit: actual - error, error};
      }
    }
    throw new Error("No sharp witness found.");
  }

  if (typeof module !== "undefined" && module.exports)
    module.exports = {iterate, coefficients, example, minimum};
  if (typeof document === "undefined") return;
  const root = document.getElementById("precision");
  if (!root) return;
  const el = key => root.querySelector("#cm-" + key);
  const set = (key, value) => { el(key).textContent = String(value); };
  const depth = el("depth"), slider = el("degree"), chart = el("plot");
  const choices = [...root.querySelectorAll("button[data-map]")];
  const target = el("target");
  let id = "3p1";
  const ns = "http://www.w3.org/2000/svg";
  function mark(tag, attrs, value) {
    const node = document.createElementNS(ns, tag);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (value !== undefined) node.textContent = String(value);
    chart.appendChild(node);
  }
  function graph(state) {
    const {q, degree, bits, id} = state;
    const w = Math.max(222, Math.round(chart.getBoundingClientRect().width));
    const h = w < 480 ? 176 : 190;
    const left = 26, right = w - 19, top = 14, bottom = h - 26;
    const x = n => left + (right-left)*n/(blocks*q);
    const y = b => bottom - b*(bottom-top)/(2*blocks);
    chart.setAttribute("viewBox", [0,0,w,h].join(" "));
    chart.setAttribute("height", h);
    chart.style.height = h + "px";
    const other = id === "5p1" ? "3p1" : "5p1";
    const family = key => key === "5p1" ? "5n + 1" : "3n ± 1";
    set("active", family(id));
    set("other", family(other));
    chart.setAttribute("aria-label", "Low bits at degree " + degree + ". " +
      family(id) + " guarantees " + bits + ". " + family(other) +
      " guarantees " + precision(q, degree, other) + ".");
    chart.replaceChildren();
    const label = (i,j,value,end=false) => mark("text", {x:i,y:j,
      "text-anchor":end?"end":"middle","class":"cm-tick"}, value);
    for (let i=0; i<=blocks; i++) {
      const px=x(i*q), py=y(2*i);
      mark("path",{d:"M"+left+" "+py+" H"+right,"class":"cm-grid"});
      label(left-8,py+4,2*i,true);
      label(px,bottom+20,i*q);
    }
    function steps(key) {
      let path = "M"+left+" "+bottom;
      for (let n=q; n<=blocks*q; n+=key==="5p1" ? q/2 : q)
        path+=" H"+x(n)+" V"+y(precision(q,n,key));
      return path;
    }
    const selected = steps(id);
    mark("path",{d:selected+" V"+bottom+" Z","class":"cm-area"});
    mark("path",{d:selected,"class":"cm-step"});
    mark("path",{d:steps(other),"class":"cm-other"});
    for (let n=q; n<=blocks*q; n+=id==="5p1" ? q/2 : q)
      mark("circle",{cx:x(n),cy:y(precision(q,n,id)),r:3.6,"class":"cm-jump"});
    const px=x(degree), py=y(bits);
    mark("path",{d:"M"+px+" "+bottom+" V"+py+" H"+left,"class":"cm-guide"});
    mark("circle",{cx:px,cy:py,r:8,"class":"cm-point"});
  }
  function bitString(key, value, bits) {
    const digits = BigInt.asUintN(bits + 1, value).toString(2).padStart(bits+1,"0");
    const high = document.createElement("b");
    high.textContent = digits[0];
    el(key).replaceChildren(high, document.createTextNode(digits.slice(1)));
    el(key).setAttribute("aria-label", digits.split("").join(" "));
  }
  let current;
  function render() {
    const r = Number(depth.value);
    slider.max = String(blocks * 2 ** r);
    const n = Number(slider.value);
    current = example(r,n,id);
    for (const button of choices) {
      button.setAttribute("aria-pressed", String(id === button.dataset.map));
      button.querySelector("b").textContent = minimum(r, Number(target.value), button.dataset.map);
    }
    const {bits,end,x,actual,fit,error} = current;
    set("n", n);
    set("bits", bits);
    set("name", maps.get(id).name);
    set("unit", bits === 1 ? "low bit" : "low bits");
    set("x", x);
    set("message", bits === 0 ? "No bit is guaranteed yet." :
      "Every output agrees modulo " + (2 ** bits).toLocaleString("en-US") + ".");
    set("description", bits === 1 ? "The last bit matches. The highlighted bit differs." :
      bits ? "The last " + bits + " bits match. The highlighted bit differs."
      : "Even the final bit differs at this input.");
    set("real", actual); set("fit",fit); set("error",error);
    set("endpoint",end);
    bitString("actual-bits",actual,bits);
    bitString("fit-bits",fit,bits);
    el("minus").disabled = n === 0;
    el("plus").disabled = n === Number(slider.max);
    set("next", end > Number(slider.max) ? "Back to degree 0" : "Try degree " + end + " →");
    graph(current);
  }
  function move(n) {
    // Update the range before the value so resetting from a short depth
    // cannot clamp degree 23 to the previous maximum.
    slider.max = String(blocks * 2 ** Number(depth.value));
    slider.value = String(Math.max(0, Math.min(Number(slider.max), n)));
    render();
  }
  slider.addEventListener("input", render);
  function tryMinimum() { move(minimum(Number(depth.value),Number(target.value),id)); }
  depth.addEventListener("change", tryMinimum);
  target.addEventListener("change", tryMinimum);
  for (const button of choices) button.addEventListener("click", () => {
    id = button.dataset.map;
    tryMinimum();
  });
  el("plus").addEventListener("click", () => move(current.degree+1));
  el("minus").addEventListener("click", () => move(current.degree-1));
  el("next").addEventListener("click", () => move(current.end > Number(slider.max) ? 0 : current.end));
  el("reset").addEventListener("click", () => {id="3p1"; depth.value="3"; target.value="6"; move(23);});
  chart.addEventListener("click", event => {
    const box=chart.getBoundingClientRect();
    move(Math.round((event.clientX-box.left-26) * blocks * current.q / (box.width-45)));
  });
  el("csv").addEventListener("click", () => {
    const {depth:r,degree:n,end} = current;
    const a=coefficients(r,id);
    const rows=["depth,degree,order,coefficient,v2,retained"];
    for(let i=0;i<=end;i++){
      const v=a[i]===0n ? "infinity" : (a[i] & -a[i]).toString(2).length-1;
      rows.push([r,n,i,a[i],v,i<=n].join(","));
    }
    const url=URL.createObjectURL(new Blob([rows.join("\r\n")+"\r\n"],{type:"text/csv"}));
    const aTag=document.createElement("a");
    aTag.href=url; aTag.download=(id==="3p1" ? "collatz" : "shortcut-"+id)+"-r"+r+"-N"+n+".csv";
    document.body.appendChild(aTag); aTag.click(); aTag.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  root.hidden = false;
  render();
  if (typeof ResizeObserver !== "undefined") {
    let width=0;
    new ResizeObserver(entries => {
      const next=Math.round(entries[0].contentRect.width);
      if (width!==next && next>0) {width=next;graph(current);}
    }).observe(chart);
  } else window.addEventListener("resize", () => graph(current));
})();
