// 인물이나 작품 이름이 뜨는 오프닝. 분위기에 맞는 연출을 고르고, 같은 연출이 이어서 나오지 않게 한다.
const OPEN_FOR = [ // 이름에 들어 있는 말, 어울리는 연출
  [/laid|박재훈|pereira|mcgregor|rousey|cena|rocky|8 mile/i, ['slam', 'window', 'stack', 'speed']],
  [/thor|undertaker|panther|stranger/i, ['storm', 'window', 'slam']],
  [/venom|arcane/i, ['glitch', 'storm', 'slam']],
  [/top gun|fast|future/i, ['speed', 'scope', 'window']],
  [/titanic|la la land|elsa|moana|lion king|encanto/i, ['title', 'torch', 'window']],
  [/toy story|minions|trolls|shrek|barbie|demon hunters/i, ['bounce', 'comic', 'stack']],
];
const OPEN_ANY = ['window', 'title', 'stack', 'split', 'torch', 'speed', 'scope', 'slam'];
let openLast = ''; const openTurn = new Map();
function pickOpener(name, seed) {
  const own = OPEN_FOR.find(([re]) => re.test(name)), list = own ? own[1] : OPEN_ANY;
  let n = openTurn.has(name) ? openTurn.get(name) + 1 : own ? 0 : seed % list.length;
  if (list[n % list.length] === openLast) n++;
  openTurn.set(name, n); return openLast = list[n % list.length];
}
const mk = (box, tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; box.append(e); return e; };
const go = (e, frames, duration, delay = 0, easing = 'cubic-bezier(.2,.8,.2,1)') => e.animate(frames, { duration, delay, easing, fill: 'both' });
function word(box, name, { cls = '', fill = .72, max = 34, split = false, tall = .7 } = {}) { // 화면 너비에 맞춘 이름
  const h = mk(box, 'div', 'nm ' + cls, split ? '' : name);
  if (split) [...name].forEach(c => mk(h, 'span', '', c === ' ' ? '\u00a0' : c));
  h.style.fontSize = '100px'; const px = Math.min(innerWidth * fill / h.offsetWidth * 100, innerHeight * tall, innerHeight * max / 100);
  h.style.fontSize = px + 'px'; return h;
}
const OPENERS = {
  // 글자가 위아래에서 모이고 화면이 가로로 갈라진다
  split(box, el, name) {
    const h = word(box, name, { split: true }), step = Math.min(46, 520 / name.length);
    [...h.children].forEach((s, i) => go(s, [{ opacity: 0, transform: `translateY(${i % 2 ? -70 : 70}%) scale(2.1)`, filter: 'blur(.16em)' }, { opacity: 1, transform: 'none', filter: 'none' }], 380, i * step, 'cubic-bezier(.1,.9,.2,1)'));
    go(h, [{ scale: 1 }, { scale: 1.05 }], 1500, 0, 'linear');
    go(mk(box, 'i', 'bar'), [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: .7 }, { transform: 'scaleX(1)', opacity: 0 }], 620, 1050, 'cubic-bezier(.7,0,.2,1)');
    h.animate([{ opacity: 1 }, { opacity: 0, filter: 'blur(.12em)' }], { duration: 240, delay: 1180, fill: 'forwards' });
    el.animate([{ clipPath: 'inset(50% 0 50% 0)' }, { clipPath: 'inset(50% 0 50% 0)', offset: .68, easing: 'cubic-bezier(.75,0,.12,1)' }, { clipPath: 'inset(-12% -12% -12% -12%)' }], { duration: 2050 });
    return 2050;
  },
  // 이름이 창문이 된다: 글자 안으로만 영상이 보이다가 글자 속으로 들어간다
  window(box, el, name) {
    const m = mk(box, 'section', 'mask'), h = word(m, name, { fill: .86, max: 44, split: true });
    const mid = h.children[Math.floor(h.children.length / 2)].getBoundingClientRect(), all = h.getBoundingClientRect();
    h.style.transformOrigin = `${(mid.left + mid.width * .2 - all.left) / all.width * 100}% 52%`;
    [...h.children].forEach((s, i) => go(s, [{ opacity: 0, transform: 'translateY(38%)' }, { opacity: 1, transform: 'none' }], 460, i * Math.min(40, 360 / name.length)));
    go(h, [{ scale: .94 }, { scale: 1.02, offset: .62, easing: 'cubic-bezier(.8,0,.7,.3)' }, { scale: 46 }], 2300, 0, 'linear');
    m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 2060, fill: 'forwards' });
    return 2340;
  },
  // 무겁게 내려찍고 화면이 흔들린다
  slam(box, el, name) {
    const parts = name.split(' ').length > 1 && name.length > 9 ? name.split(' ') : [name], hold = mk(box, 'div', 'rows');
    const each = 260, hs = parts.slice(0, 3).map((t, i) => { const h = word(hold, i === 2 ? parts.slice(2).join(' ') : t, { cls: 'heavy', fill: .84, max: 70 / Math.min(3, parts.length), tall: .8 }); go(h, [{ opacity: 0, transform: 'scale(3.4)', filter: 'blur(.09em)' }, { opacity: 1, transform: 'scale(1)', filter: 'none' }], 190, i * each, 'cubic-bezier(.6,0,1,.6)'); return h; });
    hs.forEach((h, i) => go(hold, [{ transform: 'none' }, { transform: 'translate(-1.1vw,1.3vh) rotate(-.6deg)' }, { transform: 'translate(.8vw,-.8vh) rotate(.4deg)' }, { transform: 'translate(-.3vw,.3vh)' }, { transform: 'none' }], 230, i * each + 185, 'linear'));
    const t = hs.length * each + 700; // 비스듬한 두 조각으로 갈라져 나간다
    const a = mk(box, 'section', 'dark cutA'), b = mk(box, 'section', 'dark cutB'), twin = hold.cloneNode(true); a.append(hold); b.append(twin);
    twin.querySelectorAll('.nm').forEach((h, i) => go(h, [{ opacity: 0, transform: 'scale(3.4)' }, { opacity: 1, transform: 'scale(1)' }], 190, i * each, 'cubic-bezier(.6,0,1,.6)'));
    go(a, [{ transform: 'none' }, { transform: 'translate(-14vw,-115vh)' }], 520, t, 'cubic-bezier(.7,0,.3,1)'); go(b, [{ transform: 'none' }, { transform: 'translate(14vw,115vh)' }], 520, t, 'cubic-bezier(.7,0,.3,1)');
    return t + 530;
  },
  // 윤곽선 이름이 위아래로 줄줄이 쌓였다가 지나간다
  stack(box, el, name) {
    const d = mk(box, 'section', 'dark'), col = mk(d, 'div', 'rows'); const n = 7;
    for (let i = 0; i < n; i++) { const h = word(col, name, { cls: i === 3 ? '' : 'hollow', fill: .74, max: 25 }), k = i - 3;
      go(h, [{ transform: `translateX(${k % 2 ? -110 : 110}vw)` }, { transform: `translateX(${k * 1.2}vw)`, offset: .5 }, { transform: `translateX(${k * -1.2}vw)` }], 1500, Math.abs(k) * 55, 'cubic-bezier(.15,.8,.3,1)'); }
    [...col.children].forEach((h, i) => h.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 1340 + Math.abs(i - 3) * -60 + 180, fill: 'forwards' }));
    for (let i = 0; i < 6; i++) { const s = mk(box, 'section', 'blind'); s.style.cssText = `top:${i * 100 / 6}%;height:${100 / 6 + .3}%;transform-origin:50% ${i % 2 ? 0 : 100}%`; box.prepend(s); go(s, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], 480, 1500 + i * 50, 'cubic-bezier(.7,0,.2,1)'); }
    d.style.background = 'none'; return 2280;
  },
  // 조준경이 돌며 이름을 잡고 렌즈가 열린다
  scope(box, el, name) {
    const svg = '<svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor"><g class="r1"><circle r="92" stroke-width=".7" stroke-dasharray="120 25 60 25"/><circle r="84" stroke-width="3" stroke-dasharray="1.500 5.100"/></g><g class="r2"><circle r="72" stroke-width="2.400" stroke-dasharray="70 43"/><path d="M0-66v10M0 66v-10M-66 0h10M66 0h-10" stroke-width="1.600"/></g></svg>';
    const r = mk(box, 'div', 'ring'); r.innerHTML = svg; const [r1, r2] = r.querySelectorAll('g');
    go(r1, [{ transform: 'rotate(-140deg)' }, { transform: 'rotate(40deg)' }], 2100, 0, 'cubic-bezier(.2,.7,.3,1)'); go(r2, [{ transform: 'rotate(200deg) scale(1.5)' }, { transform: 'rotate(0) scale(1)' }], 700);
    go(r, [{ opacity: 0, scale: 1.7 }, { opacity: 1, scale: 1, offset: .3 }, { opacity: 1, scale: .96, offset: .74, easing: 'cubic-bezier(.8,0,.6,1)' }, { opacity: 0, scale: 3.2 }], 2150, 0, 'cubic-bezier(.2,.8,.2,1)');
    const h = word(box, name, { cls: 'tech', fill: .6, max: 19 });
    go(h, [{ opacity: 0, clipPath: 'inset(0 50% 0 50%)', letterSpacing: '.3em' }, { opacity: 1, clipPath: 'inset(-10% -10% -10% -10%)', letterSpacing: '.04em' }], 620, 420);
    h.animate([{ opacity: 1 }, { opacity: 0, scale: 1.25 }], { duration: 260, delay: 1600, fill: 'forwards', easing: 'ease-in' });
    el.animate([{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(0% at 50% 50%)', offset: .7, easing: 'cubic-bezier(.75,0,.2,1)' }, { clipPath: 'circle(75% at 50% 50%)' }], { duration: 2250 });
    return 2250;
  },
  // 만화책: 툭툭 끊기는 움직임과 어긋난 인쇄, 컷마다 영상이 열린다
  comic(box, el, name) {
    const cut = (d, a) => ['polygon(-5% -5%,38% -5%,28% 105%,-5% 105%)', 'polygon(39% -5%,71% -5%,61% 105%,29% 105%)', 'polygon(72% -5%,105% -5%,105% 105%,62% 105%)'].forEach((c, i) => { const s = mk(box, 'section', 'dark dots'); s.style.clipPath = c; go(s, [{ transform: 'none' }, { transform: `translateY(${i % 2 ? 110 : -110}%)` }], 380, d + i * a, 'cubic-bezier(.7,0,.3,1)'); });
    cut(1450, 150);
    const h = word(box, name, { cls: 'print', fill: .66, max: 30 }), f = ['-7deg|1.35|-3vw', '4deg|.9|2vw', '-5deg|1.08|-1vw', '-3deg|1|0vw', '-4deg|1.02|.2vw', '-3deg|1|0vw', '-4deg|1.02|0vw', '-3deg|1|0vw'];
    h.animate(f.map(x => { const [r, s, t] = x.split('|'); return { rotate: r, scale: s, translate: t, easing: 'steps(1)' }; }), { duration: 1500, fill: 'both' });
    h.animate([{ opacity: 1, transform: 'none' }, { opacity: 1, transform: 'scale(1.12)', offset: .4 }, { opacity: 0, transform: 'scale(.2) rotate(9deg)' }], { duration: 330, delay: 1500, fill: 'forwards' });
    return 2160;
  },
  // 어둠 속에서 번개가 두 번 치고, 두 번째 번개에 영상이 드러난다
  storm(box, el, name) {
    const d = mk(box, 'section', 'dark'), h = word(d, name, { fill: .8, max: 38 });
    go(h, [{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: .1, offset: .3 }, { opacity: .16, offset: .55 }, { opacity: 1, offset: .62 }, { opacity: 1 }], 1750, 250, 'linear'); go(h, [{ scale: 1 }, { scale: 1.09 }], 2100, 0, 'linear');
    const bolt = (x, delay) => { let p = `M${x} -2`, cx = x; for (let y = 8; y <= 102; y += 9) { cx += (Math.random() - .5) * 11; p += `L${cx.toFixed(1)} ${y}`; } const b = mk(d, 'div', 'bolt'); b.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${p}" pathLength="1"/></svg>`; go(b, [{ opacity: 0 }, { opacity: 1, offset: .06 }, { opacity: .55, offset: .3 }, { opacity: 0 }], 520, delay, 'linear'); };
    bolt(24, 250); bolt(74, 1280);
    d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 1750, fill: 'forwards', easing: 'ease-in' }); return 2280;
  },
  // 손전등 불빛이 이름을 훑고 지나간 뒤 활짝 열린다
  torch(box, el, name) {
    const low = word(box, name, { cls: 'ghost', fill: .78, max: 34 }), lit = mk(box, 'section', 'beamlit'), h = word(lit, name, { fill: .78, max: 34 });
    const c = (x, y, r) => ({ clipPath: `circle(${r}vh at ${x}% ${y}%)` });
    go(lit, [c(-10, 38, 24), c(35, 58, 26), c(74, 42, 26), c(50, 50, 34)], 1500, 0, 'cubic-bezier(.45,.05,.4,1)');
    for (const x of [low, h]) x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 1560, fill: 'forwards' }); lit.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 1560, fill: 'forwards' });
    el.animate([{ clipPath: 'circle(0vh at 50% 50%)' }, { clipPath: 'circle(0vh at 50% 50%)', offset: .66 }, { clipPath: 'circle(34vh at 50% 50%)', offset: .7, easing: 'cubic-bezier(.6,0,.2,1)' }, { clipPath: 'circle(120vh at 50% 50%)' }], { duration: 2300 }); return 2300;
  },
  // 빠르게 스쳐 가는 이름을 따라 영상이 열린다
  speed(box, el, name) {
    for (let i = 0; i < 16; i++) { const l = mk(box, 'i', 'streak'); l.style.cssText = `top:${(i * 61) % 100}%;width:${20 + (i * 37) % 45}vw;opacity:${.25 + (i % 4) * .18}`; l.animate([{ transform: 'translateX(-70vw)' }, { transform: 'translateX(130vw)' }], { duration: 420 + (i * 53) % 260, delay: (i * 97) % 500, iterations: 3 }); }
    for (let k = 3; k >= 0; k--) { const h = word(box, name, { cls: 'fast' + (k ? ' hollow' : ''), fill: .7, max: 30 }); h.style.opacity = k ? .5 - k * .12 : 1;
      go(h, [{ transform: 'translateX(-130vw) skewX(-24deg)' }, { transform: 'translateX(-1.5vw) skewX(-10deg)', offset: .3, easing: 'linear' }, { transform: 'translateX(1.5vw) skewX(-10deg)', offset: .72, easing: 'cubic-bezier(.8,0,.9,.4)' }, { transform: 'translateX(135vw) skewX(-24deg)' }], 1850, k * 45, 'cubic-bezier(.1,.8,.2,1)'); }
    const off = 'polygon(-40% -10%,-20% -10%,-40% 110%,-60% 110%)'; el.animate([{ clipPath: off }, { clipPath: off, offset: .73, easing: 'cubic-bezier(.6,0,.3,1)' }, { clipPath: 'polygon(-40% -10%,140% -10%,120% 110%,-60% 110%)' }], { duration: 2150 }); return 2150;
  },
  // 영화 제목처럼 천천히 벌어지며 빛이 지나간다
  title(box, el, name) {
    const h = word(box, name, { cls: 'film', fill: .56, max: 17, split: true }), mid = (h.children.length - 1) / 2;
    [...h.children].forEach((s, i) => go(s, [{ opacity: 0, filter: 'blur(.22em)', transform: `translateX(${(mid - i) * .16}em)` }, { opacity: 1, filter: 'none', transform: `translateX(${(i - mid) * .07}em)` }], 1250, Math.abs(i - mid) * 45, 'cubic-bezier(.2,.6,.2,1)'));
    go(mk(box, 'i', 'flare'), [{ transform: 'translateX(-60vw) scaleX(.3)', opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'translateX(60vw) scaleX(1)', opacity: 0 }], 1700, 250, 'cubic-bezier(.4,0,.6,1)');
    h.animate([{ opacity: 1, filter: 'none' }, { opacity: 0, filter: 'blur(.14em)' }], { duration: 480, delay: 1750, fill: 'forwards' });
    el.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: 2700, easing: 'ease-in-out' }); return 2700;
  },
  // 색 블록을 타고 글자가 통통 튀어 들어온다
  bounce(box, el, name) {
    const h = word(box, name, { cls: 'toy', fill: .72, max: 28, split: true }), n = h.children.length;
    [...h.children].forEach((s, i) => { const d = i * Math.min(55, 480 / n); s.style.setProperty('--k', i % 3); if (s.textContent === '\u00a0') s.style.background = 'none';
      go(s, [{ transform: 'translateY(-120vh) rotate(-20deg)' }, { transform: 'translateY(0) scale(1.18,.72)', offset: .45, easing: 'ease-out' }, { transform: 'translateY(-34%) scale(.92,1.1) rotate(5deg)', offset: .66, easing: 'ease-in' }, { transform: 'translateY(0) scale(1.07,.9)', offset: .84 }, { transform: 'none' }], 760, d, 'ease-in');
      s.animate([{ translate: '0 0' }, { translate: '0 -18%', offset: .3 }, { translate: '0 130vh' }], { duration: 430, delay: 1480 + i * 18, fill: 'forwards', easing: 'ease-in' }); });
    const c = (r, x) => `circle(${r}% at ${x}% 100%)`; el.animate([{ clipPath: c(0, 50) }, { clipPath: c(0, 50), offset: .68, easing: 'cubic-bezier(.5,0,.2,1)' }, { clipPath: c(150, 50) }], { duration: 2350 }); return 2350;
  },
  // 신호가 깨지며 이름이 조각나고 영상으로 바뀐다
  glitch(box, el, name) {
    const d = mk(box, 'section', 'dark'), hs = ['ga', 'gb', ''].map(c => word(d, name, { cls: 'gl ' + c, fill: .76, max: 34 })), rnd = a => (Math.random() - .5) * a;
    const slice = () => { const a = Math.random() * 80; return `inset(${a}% -20% ${Math.max(0, 80 - a - Math.random() * 20)}% -20%)`; };
    hs.forEach((h, k) => h.animate(Array.from({ length: 15 }, (_, i) => { const calm = i > 4 && i < 11; return { transform: `translate(${calm ? (k === 2 ? 0 : k ? .5 : -.5) : rnd(k === 2 ? 4 : 13)}vw,${calm ? 0 : rnd(2)}vh)`, clipPath: calm || k === 2 && i > 1 && i < 12 ? 'inset(-10% -20%)' : slice(), easing: 'steps(1)' }; }), { duration: 1700, fill: 'both' }));
    d.animate([{ clipPath: 'inset(0)' }, { clipPath: 'polygon(0 0,100% 0,100% 22%,0 22%,0 38%,100% 38%,100% 71%,0 71%,0 80%,100% 80%,100% 100%,0 100%)' }, { clipPath: 'polygon(0 9%,100% 9%,100% 17%,0 17%,0 52%,100% 52%,100% 60%,0 60%,0 88%,100% 88%,100% 93%,0 93%)' }, { clipPath: 'polygon(0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0)' }].map(k => ({ ...k, easing: 'steps(1)' })), { duration: 420, delay: 1640, fill: 'forwards' });
    return 2060;
  },
};
