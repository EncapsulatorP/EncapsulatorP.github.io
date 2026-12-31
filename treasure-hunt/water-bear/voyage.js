/* The browser reconstructs the sampled silhouette. The three-resolution
   measurements and peak columns come from check_weather.py. */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const buttons = selector => Array.from(document.querySelectorAll(selector));
  const ctx = $('sea').getContext('2d');
  ctx.scale(2, 2);
  const W = 640, H = 320;
  const winds = ['Calm', 'Shrink', 'Port', 'Starboard'];
  const passed = test => test.every(pair => pair[1] === 1);
  const totals = winds.map((_, j) => sightings.filter(v => passed(v.tests[j])).length);
  const both = sightings.filter(v => passed(v.tests[2]) && passed(v.tests[3])).length;
  const coins = new Set();
  let leg = 0, wind = 0, crew = 0, wide = false;
  const names = sightings.map(({key}) => {
    if (key === 'c390') return 'Collatz · n = 390';
    const [a,b,d] = key.slice(1).split('-');
    return 'Zeta · α ' + (a/100).toFixed(2) + ' · b ' + (b/100).toFixed(2) + ' · depth ' + d;
  });
  const questions = [
    {
      title: 'Who clears both storms?',
      hint: 'Try Port and Starboard. A view needs four pairs at all three sizes. Check the crew list below before placing your bet.',
      options: ['The Collatz bear', 'The original zeta bear at b = 0.70', 'None of the sixteen views'],
      answer: 2,
      clue: ['The Collatz bear drops to two broad peaks in either wind.', 'Port fools the eye at 640 pixels. Check the other two sizes.', ''],
      prize: 'The two survivor lists have no names in common. The shrink control even loses seven views in calm water.'
    },
    {
      title: 'Can a plank grow legs?',
      hint: 'Raise the swell. Both maps do the same thing in different coordinates. What stays fixed when the plank starts looking suspiciously alive?',
      options: ['The four pairs of legs', 'The multiplier at the fixed point', 'The outline of the plank'],
      answer: 1,
      clue: ['Flatten the chart again. The pairs disappear.', '', 'The top edge starts flat and becomes wavy.'],
      prize: 'The motion keeps its multiplier of ¾. The chart alone supplies four pairs of legs. The exact proof is in the log.'
    },
    {
      title: 'Which treasure is real?',
      hint: 'Zoom out of the four-foot crop. Here a pixel chooses a quadratic parameter c. Which comparison with Collatz can we prove?',
      options: ['A matching two-cycle multiplier at c = −13/16', 'The same four feet throughout the spiral', 'One global map between all three seas'],
      answer: 0,
      clue: ['', 'The feet are selected bends on a longer spiral.', 'An attracting fixed point in Collatz has no counterpart in that quadratic.'],
      prize: 'Collatz and the quadratic share ¾ around a two-cycle. A separately tuned zeta map joins them. The original zeta bear sails a different, three-step route.'
    }
  ];

  function line(points, color, width = 1) {
    ctx.beginPath();
    points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function ocean() {
    const gradient = ctx.createLinearGradient(0,0,0,H);
    gradient.addColorStop(0,'#12335b');
    gradient.addColorStop(.56,'#0c2948');
    gradient.addColorStop(1,'#071933');
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,W,H);
    for (let i = 0; i <= W; i += 40) line([[i,0],[i,H]],'#92ceff1f');
    for (let i = 0; i <= H; i += 40) line([[0,i],[W,i]],'#92ceff1f');
    line([[0,160],[640,160]],'#65b6ef70');
    for (let i = 0; i < W; i += 10) {
      const height = i % 40 ? 3 : 8;
      line([[i,0],[i,height]],'#92ceff91');
      line([[i,H],[i,H-height]],'#92ceff91');
    }
  }

  function marker(x, y, label) {
    ctx.beginPath();
    ctx.arc(x,y,11,0,2*Math.PI);
    ctx.fillStyle = '#08182e';
    ctx.fill();
    ctx.strokeStyle = '#ffbf64';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#ffdc91';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label,x,y+5);
  }

  function unpack(runs) {
    const mask = new Uint8Array(W*H/2);
    let start = 0;
    runs.forEach((n,i) => {
      if (i%2) mask.fill(1,start,start+n);
      start += n;
    });
    if (start !== mask.length) throw Error('Invalid crew mask');
    return mask;
  }

  function pullback(mask, chart) {
    if (!chart) return mask;
    const t = [0,0,.2,-.2][chart];
    const result = new Uint8Array(mask.length);
    for (let j = 0; j < H/2; ++j) {
      const y = (j+.5)/320;
      for (let i = 0; i < W; ++i) {
        const x = (i+.5)/320-1;
        const a = .8-t*x, d = a*a + t*t*y*y;
        const u = (a*x-t*y*y)/d, v = .8*y/d;
        if (Math.abs(u)<1 && v<.5) result[j*W+i] = mask[Math.floor(v*320)*W+Math.floor((u+1)*320)];
      }
    }
    return result;
  }

  function drawMask(mask, peaks) {
    ocean();
    // Colour encodes distance from the real axis, never extra silhouette pixels.
    const fill = ctx.createLinearGradient(0,30,0,290);
    ['#fc832b','#ffbe55','#ffe2a1','#ffbe55','#fc832b'].forEach((c,i) => fill.addColorStop(i/4,c));
    ctx.fillStyle = fill;
    const thickness = new Uint16Array(W);
    for (let j = 0; j < H/2; ++j) {
      for (let i = 0; i < W; ++i) {
        if (!mask[j*W+i]) continue;
        thickness[i]++;
        ctx.fillRect(i,159-j,1,1);
        ctx.fillRect(i,160+j,1,1);
      }
    }
    peaks.forEach((x,i) => {
      ctx.setLineDash([3,4]);
      line([[x+.5,22],[x+.5,288]],'#08203ec4',2);
      ctx.setLineDash([]);
      marker(x+.5,294,i+1);
    });
    // Draw the unsmoothed column counts as a thin trace for comparison.
    const max = Math.max(...thickness);
    line(Array.from(thickness,(v,i) => [i+.5,47-30*v/max]),'#a4e0ff',1.35);
  }

  function weather() {
    const item = sightings[crew], test = item.tests[wind];
    $('sample').value = crew;
    $('crew-name').textContent = names[crew];
    $('label').textContent = winds[wind] + ' · ' + (crew === 1 ? 'Collatz' : 'Branched zeta');
    $('metric').textContent = totals[wind] + ' / 16 afloat';
    buttons('[data-wind]').forEach((b,i) => b.setAttribute('aria-pressed', i === wind));
    drawMask(pullback(unpack(item.runs),wind),test[1][0]);
    const counts = [test[0][0], test[1][0].length, test[2][0]].join(' / ');
    $('sea').setAttribute('aria-label',names[crew] + '. Peaks at 320, 640 and 1280 pixels: ' + counts);
    $('readout').innerHTML = '<b>' + (passed(test) ? 'Afloat' : 'Overboard') + ' · ' + counts +
      '</b> peaks at 320 / 640 / 1,280 px. The blue line tracks raw thickness. Numbers mark smoothed peaks at 640 px.';
  }

  function plank() {
    ocean();
    const t = Number($('swell').value) / 100;
    $('t').textContent = t.toFixed(2);
    $('label').textContent = 'Change of coordinates';
    $('metric').textContent = 'Multiplier ¾';
    const top = [], bottom = [];
    for (let i = 0; i <= 640; ++i) {
      const x = Math.PI*(i/320-1);
      const X = x - t*Math.cosh(4)*Math.sin(4*x)/128;
      const Y = 1 - t*Math.sinh(4)*Math.cos(4*x)/128;
      top.push([320+80*X,160-80*Y]);
      bottom.push([320+80*X,160+80*Y]);
    }
    const path = top.concat(bottom.reverse(), [top[0]]);
    line(path,'#ffe2aa',2);
    ctx.fillStyle = '#f6aa45';
    ctx.fill();
    ctx.setLineDash([5,4]);
    for (const y of [80,240]) line([[320-80*Math.PI,y],[320+80*Math.PI,y]],'#132e4b',1.5);
    ctx.setLineDash([]);
    if (t > 0) [-3,-1,1,3].forEach((k,i) => marker(320+20*k*Math.PI,282,i+1));
    const message = t ? 'Four strict maxima' : 'Flat plank · zero strict maxima';
    $('readout').innerHTML = '<b>' + message + '.</b> The dashed lines show the old edges. The point at the centre still contracts locally by ¾ per step.';
    $('sea').setAttribute('aria-label',message + '. The multiplier remains three quarters.');
  }

  const coastCache = new Map();
  function seahorse() {
    if (!coastCache.has(wide)) {
      const pic = ctx.createImageData(1280,640);
      const angle = 193*Math.PI/180, step = (wide ? .008 : .00142)/1280;
      const dx = step*Math.cos(angle), dy = step*Math.sin(angle);
      const palette = [[6,16,36],[14,54,113],[50,131,192],[156,215,239],[255,212,125],[251,122,43],[255,206,112],[255,248,218]];
      for (let j=0;j<640;j++) for (let i=0;i<1280;i++) {
        const a = -.74372 + dx*(i-639.5) + dy*(j-319.5);
        const b = .13186 + dy*(i-639.5) - dx*(j-319.5);
        let x=0,y=0,n=0;
        while (n<600 && x*x+y*y<256) {
          const v=2*x*y+b;
          x=x*x-y*y+a;
          y=v;
          n++;
        }
        const s = n===600 ? 600 : n-Math.log2(.5*Math.log2(x*x+y*y));
        const f = n===600 ? 7 : 7*(.67*Math.max(0,Math.min(1,(s-38)/61))+.15*Math.cos(.98*s)+.15);
        const k=Math.min(6,Math.floor(f)), off=4*(j*1280+i);
        for(let d=0;d<3;d++) pic.data[off+d]=palette[k][d]*(1-f+k)+palette[k+1][d]*(f-k);
        pic.data[off+3]=255;
      }
      coastCache.set(wide,pic);
    }
    ctx.putImageData(coastCache.get(wide),0,0);
    if (wide) {
      ctx.strokeStyle='#071328'; ctx.lineWidth=5; ctx.strokeRect(263.2,131.6,113.6,56.8);
      ctx.strokeStyle='white'; ctx.lineWidth=2; ctx.strokeRect(263.2,131.6,113.6,56.8);
    } else [.13,.36,.606,.871].forEach((f,i) => marker(W*f,295,i+1));
    $('label').textContent = 'Mandelbrot · c plane';
    $('metric').textContent = 'Width ' + (wide ? '0.008' : '0.00142');
    $('near').setAttribute('aria-pressed',!wide);
    $('far').setAttribute('aria-pressed',wide);
    $('sea').setAttribute('aria-label', wide ? 'A box marks the small crop on a continuous spiral.' : 'Four bends marked by eye in the escape bands of Seahorse Valley.');
    $('readout').innerHTML = (wide ? '<b>The box is the original crop.</b>' : '<b>Four bends marked by eye.</b>') +
      ' Centre −0.74372 + 0.13186i. The horizontal axis points at 193°. Escape radius 16, up to 600 steps.';
  }

  function draw() {
    ['weather','control','coast'].forEach((id,i) => $(id).hidden = leg !== i);
    [weather,plank,seahorse][leg]();
  }

  function progress() {
    $('score').textContent = coins.size + ' / 3 coins';
    buttons('[data-leg]').forEach((b,i) => {
      b.setAttribute('aria-pressed',i === leg);
      b.classList.toggle('won',coins.has(i));
      b.querySelector('b').textContent = coins.has(i) ? '✓' : '0' + (i+1);
    });
    $('next').hidden = !coins.has(leg);
    $('next').textContent = coins.size===3 ? 'Open the chest ↓' : 'Next crossing →';
    $('finish').hidden = coins.size!==3;
  }

  function choose(i) {
    const q = questions[leg];
    if (coins.has(leg)) return;
    if (q.answer === i) {
      coins.add(leg);
      $('feedback').textContent = 'Coin recovered. ' + q.prize;
      buttons('#answers button').forEach((b,k) => {
        b.className = k === i ? 'right' : '';
        b.disabled = true;
      });
      progress();
    } else {
      $('feedback').textContent = q.clue[i] + ' Try again.';
      $('answers').children[i].className = 'wrong';
    }
  }

  function crossing(i) {
    leg = i;
    const q = questions[leg];
    $('chapter').textContent = 'Crossing ' + (leg+1) + ' of 3';
    $('question').textContent = q.title;
    $('hint').textContent = q.hint;
    $('answers').replaceChildren(...q.options.map((label,k) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.disabled = coins.has(leg);
      if (button.disabled && k===q.answer) button.className = 'right';
      button.onclick = () => choose(k);
      return button;
    }));
    $('feedback').textContent = coins.has(leg) ? q.prize : '';
    progress();
    draw();
  }

  $('sample').replaceChildren(...names.map((name,i) => new Option(name,i)));
  $('sample').onchange = () => {crew = Number($('sample').value); weather();};
  buttons('[data-leg]').forEach((b,i) => b.onclick = () => crossing(i));
  buttons('[data-wind]').forEach((b,i) => b.onclick = () => {wind=i; weather();});
  $('swell').oninput = plank;
  $('flat').onclick = () => {$('swell').value=0; plank();};
  $('wave').onclick = () => {$('swell').value=100; plank();};
  $('near').onclick = () => {wide=false; seahorse();};
  $('far').onclick = () => {wide=true; seahorse();};
  $('next').onclick = () => {
    if (coins.size === 3) {
      $('finish').scrollIntoView();
      $('open-proof').focus({preventScroll:true});
    } else {
      const target = [(leg+1)%3,(leg+2)%3].find(i => !coins.has(i));
      crossing(target);
      buttons('[data-leg]')[target].focus();
      $('voyage').scrollIntoView();
    }
  };
  $('open-proof').onclick = () => $('proof').open = true;
  $('reset').onclick = () => {
    coins.clear(); wind=crew=0; wide=false; $('swell').value=0;
    crossing(0); $('voyage').scrollIntoView();
  };
  sightings.forEach((item,i) => {
    const row = $('ledger-body').insertRow();
    const name = document.createElement('th');
    name.scope = 'row';
    const button = document.createElement('button');
    button.textContent = names[i];
    button.onclick = () => {crew=i;crossing(0);$('sample').focus();$('voyage').scrollIntoView();};
    name.append(button); row.append(name);
    item.tests.forEach(t => {
      const cell=row.insertCell();
      cell.textContent=passed(t)?'Pass':'Fail';
      cell.classList.toggle('hit',passed(t));
    });
  });
  if (both !== 0 || totals.join() !== '16,9,7,4') throw Error('Crew list and log disagree');
  crossing(0);
})();
