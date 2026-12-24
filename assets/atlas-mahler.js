/* Exact finite example for the Collatz–Mahler note. No floating-point orbit data. */
(() => {
  "use strict";
  const blocks = 6;
  function iterate(value, depth) {
    for (let j = 0; j < depth; j++) {
      value = (value & 1n) === 0n ? value / 2n : (3n * value + 1n) / 2n;
    }
    return value;
  }
  const cache = new Map();
  function coefficients(depth) {
    if (cache.has(depth)) return cache.get(depth);
    const count = (blocks + 1) * (2 ** depth) + 1;
    const row = Array.from({length: count}, (_, i) => iterate(BigInt(i), depth));
    const a = [];
    for (let end = count; end > 0; --end) {
      a.push(row[0]);
      for (let i = 1; i < end; i++) row[i - 1] = row[i] - row[i - 1];
    }
    cache.set(depth, Object.freeze(a));
    return a;
  }
  function example(depth, degree) {
    if (!Number.isInteger(depth) || depth < 1 || depth > 7 ||
        !Number.isInteger(degree) || degree < 0 || degree > blocks * 2 ** depth)
      throw new RangeError("Choose a depth from 1 to 7 and a degree on the graph.");
    const q = 2 ** depth;
    const bits = 2 * Math.floor(degree / q);
    const end = (bits / 2 + 1) * q;
    const a = coefficients(depth);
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
        const actual = iterate(BigInt(x), depth);
        return {depth, degree, bits, q, end, x, actual, fit: actual - error, error};
      }
    }
    throw new Error("No sharp witness found.");
  }

  if (typeof module !== "undefined" && module.exports)
    module.exports = {iterate, coefficients, example};
  if (typeof document === "undefined") return;
  const root = document.getElementById("precision");
  if (!root) return;
  const el = key => root.querySelector("#cm-" + key);
  const set = (key, value) => { el(key).textContent = String(value); };
  const depth = el("depth"), slider = el("degree"), chart = el("plot");
  const ns = "http://www.w3.org/2000/svg";
  function mark(tag, attrs, value) {
    const node = document.createElementNS(ns, tag);
    for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (value !== undefined) node.textContent = String(value);
    chart.appendChild(node);
  }
  function graph(state) {
    const {q, degree, bits} = state;
    const w = Math.max(222, Math.round(chart.getBoundingClientRect().width));
    const h = w < 480 ? 176 : 190;
    const left = 26, right = w - 19, top = 14, bottom = h - 26;
    const x = n => left + (right-left)*n/(blocks*q);
    const y = b => bottom - b*(bottom-top)/(2*blocks);
    chart.setAttribute("viewBox", [0,0,w,h].join(" "));
    chart.setAttribute("height", h);
    chart.style.height = h + "px";
    chart.setAttribute("aria-label", "Degree " + degree + " gives " + bits +
      " guaranteed low bits. Two more bits arrive every " + q + " degrees.");
    chart.replaceChildren();
    const label = (i,j,value,end=false) => mark("text", {x:i,y:j,
      "text-anchor":end?"end":"middle","class":"cm-tick"}, value);
    let path = "M" + left + " " + bottom;
    for (let i=0; i<=blocks; i++) {
      const px=x(i*q), py=y(2*i);
      mark("path",{d:"M"+left+" "+py+" H"+right,"class":"cm-grid"});
      label(left-8,py+4,2*i,true);
      label(px,bottom+20,i*q);
      if (i) path += " H"+px+" V"+py;
    }
    mark("path",{d:path+" V"+bottom+" Z","class":"cm-area"});
    mark("path",{d:path,"class":"cm-step"});
    for (let i=0; i<=blocks; i++)
      mark("circle",{cx:x(i*q),cy:y(2*i),r:3.6,"class":"cm-jump"});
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
    current = example(r,n);
    const {bits,q,end,x,actual,fit,error} = current;
    set("n", n);
    set("bits", bits);
    set("period", q);
    set("x", x);
    set("message", bits === 0 ? "No bit is guaranteed yet." :
      "Every output agrees modulo " + (2 ** bits).toLocaleString("en-US") + ".");
    set("description", bits ? "The last " + bits + " bits match. The highlighted bit differs."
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
  function move(n) { slider.value=String(n); render(); }
  slider.addEventListener("input", render);
  depth.addEventListener("change", render);
  el("plus").addEventListener("click", () => move(current.degree+1));
  el("minus").addEventListener("click", () => move(current.degree-1));
  el("next").addEventListener("click", () => move(current.end > Number(slider.max) ? 0 : current.end));
  el("reset").addEventListener("click", () => {depth.value="3"; move(23);});
  chart.addEventListener("click", event => {
    const box=chart.getBoundingClientRect();
    move(Math.round((event.clientX-box.left-26) * blocks * current.q / (box.width-45)));
  });
  el("csv").addEventListener("click", () => {
    const {depth:r,degree:n,end} = current;
    const a=coefficients(r);
    const rows=["depth,degree,order,coefficient,v2,retained"];
    for(let i=0;i<=end;i++){
      const v=a[i]===0n ? "infinity" : (a[i] & -a[i]).toString(2).length-1;
      rows.push([r,n,i,a[i],v,i<=n].join(","));
    }
    const url=URL.createObjectURL(new Blob([rows.join("\r\n")+"\r\n"],{type:"text/csv"}));
    const aTag=document.createElement("a");
    aTag.href=url; aTag.download="collatz-r"+r+"-N"+n+".csv";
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
