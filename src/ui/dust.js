// 분위기에 맞는 입자: 눈, 비, 불티, 별빛, 색종이... 곡마다 한 가지만 옅게 깐다
const DUST = (() => {
  const cv = document.getElementById('dust'), g = cv.getContext('2d'); let kind = '', ps = [], last = 0, shown = false;
  const N = { snow: 70, rain: 60, ember: 46, spark: 30, star: 80, bokeh: 16, confetti: 44, dust: 46, glint: 26, speed: 26 }, R = Math.random;
  const born = (p, first) => { p.x = R(); p.y = first ? R() : { ember: 1.04, spark: 1.04, bokeh: 1.1 }[kind] ?? (kind === 'snow' || kind === 'rain' || kind === 'confetti' ? -.05 : R()); p.z = .3 + R() * .7; p.a = R() * 6.28; p.t = R() * 6.28; p.v = .5 + R(); p.c = R() < .5 ? 0 : 1; return p; };
  function set(k) { if (k === kind) return; kind = N[k] ? k : ''; ps = Array.from({ length: N[kind] || 0 }, () => born({}, true)); g.clearRect(0, 0, cv.width, cv.height); if (!kind) { cv.classList.remove('on'); shown = false; } }
  function draw(now, on, lv, hit) {
    const go = on && !!kind; if (go !== shown) { shown = go; cv.classList.toggle('on', go); } if (!go || now - last < 30) return;
    const dt = Math.min(.06, (now - last) / 1000); last = now; const W = cv.width = Math.min(1280, innerWidth), H = cv.height = Math.round(W * innerHeight / innerWidth), u = H / 100, st = getComputedStyle(document.documentElement), m = [st.getPropertyValue('--m1'), st.getPropertyValue('--m2')], boost = 1 + lv * .6 + hit;
    for (const p of ps) {
      p.t += dt * p.v; const s = p.z; let x, y;
      if (kind === 'snow') { p.y += dt * .07 * s * boost; p.x += Math.sin(p.t) * dt * .02; }
      else if (kind === 'rain') { p.y += dt * 1.1 * (.6 + s); p.x -= dt * .06; }
      else if (kind === 'ember' || kind === 'spark') { p.y -= dt * (kind === 'spark' ? .3 : .13) * s * boost; p.x += Math.sin(p.t * 2) * dt * .04; }
      else if (kind === 'bokeh') p.y -= dt * .025 * s; else if (kind === 'confetti') { p.y += dt * .16 * s * boost; p.x += Math.sin(p.t * 2) * dt * .05; p.a += dt * 3 * p.v; }
      else if (kind === 'dust') { p.x += Math.cos(p.a) * dt * .012; p.y += Math.sin(p.a) * dt * .012; } else if (kind === 'speed') { const dx = p.x - .5, dy = p.y - .5; p.x += dx * dt * 1.6 * boost; p.y += dy * dt * 1.6 * boost; }
      if (p.y > 1.12 || p.y < -.12 || p.x < -.1 || p.x > 1.1) { born(p); if (kind === 'speed') { p.x = .5 + (R() - .5) * .5; p.y = .5 + (R() - .5) * .5; } }
      x = p.x * W; y = p.y * H; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff';
      if (kind === 'snow') { g.globalAlpha = .28 + s * .5; g.beginPath(); g.arc(x, y, u * .42 * s, 0, 7); g.fill(); }
      else if (kind === 'rain') { g.globalAlpha = .1 + s * .22; g.strokeStyle = '#cfe6ff'; g.lineWidth = u * .12 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + u * .35, y - u * 5 * s); g.stroke(); }
      else if (kind === 'ember' || kind === 'spark') { g.globalAlpha = Math.max(0, Math.min(1, p.y * 1.3)) * (.5 + .5 * Math.sin(p.t * 5)); g.fillStyle = kind === 'spark' ? '#ffe9c4' : '#ff8a35'; g.beginPath(); g.arc(x, y, u * (kind === 'spark' ? .16 : .3) * s, 0, 7); g.fill(); g.globalAlpha *= .22; g.beginPath(); g.arc(x, y, u * .95 * s, 0, 7); g.fill(); }
      else if (kind === 'star' || kind === 'glint') { g.globalAlpha = Math.max(0, Math.sin(p.t * (kind === 'glint' ? 1.6 : .9))) * (.25 + s * .6); const r = u * (kind === 'glint' ? 1.5 : .85) * s; g.fillStyle = kind === 'glint' ? '#ffe7a6' : '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .7854, q = i % 2 ? r * .12 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
      else if (kind === 'bokeh') { const r = u * (3 + 6 * s), q = g.createRadialGradient(x, y, r * .2, x, y, r); g.globalAlpha = (.1 + .1 * Math.sin(p.t)) * boost; q.addColorStop(0, m[p.c]); q.addColorStop(.85, m[p.c]); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      else if (kind === 'confetti') { g.globalAlpha = .75; g.fillStyle = p.v > 1.2 ? '#fff' : m[p.c]; g.save(); g.translate(x, y); g.rotate(p.a); g.scale(1, Math.cos(p.a * 1.7)); g.fillRect(-u * .45 * s, -u * .7 * s, u * .9 * s, u * 1.4 * s); g.restore(); }
      else if (kind === 'dust') { g.globalAlpha = (.12 + .3 * s) * (.6 + .4 * Math.sin(p.t)); g.fillStyle = '#ffeccc'; g.beginPath(); g.arc(x, y, u * .22 * s, 0, 7); g.fill(); }
      else if (kind === 'speed') { const dx = p.x - .5, dy = p.y - .5, d = Math.hypot(dx, dy); g.globalAlpha = Math.min(.4, d * d * 1.6); g.strokeStyle = '#fff'; g.lineWidth = u * .16 * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * W * .12, y + dy * H * .12); g.stroke(); }
    }
    g.globalAlpha = 1;
  }
  return { set, draw };
})();
