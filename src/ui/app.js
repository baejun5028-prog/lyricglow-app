const $ = id => document.getElementById(id);
const S = { settings: { mode: 'screen', icons: true, glow: true, size: 1, bg: 'auto', art: 'auto', two: true, motion: 'music', thick: 1, spread: 1, offset: 0 }, track: null, lines: null, clock: null, noLyrics: false };
let current = null, phase = 0, level = 0, colors = [[1, .3, .5], [1, .08, .2]], target = colors;

// ── 곡마다 다른 연출 ── 같은 곡은 항상 같은 연출이 나온다
// pop: 튀어 오르며 쌓임 / flow: 구절이 번지며 흘러감 / punch: 한 단어씩 크게 / scatter: 크기와 자리가 제각각 / whisper: 얇고 고요하게
// stars: 앨범 사진 위에 별자리처럼 이어짐 / chat: 메신저 말풍선
// tunnel: 멀리서 다가와 스쳐 지나감 / roller: 원통처럼 굴러감
const SCENES = ['dir', 'pop', 'flow', 'stars', 'chat', 'punch', 'scatter', 'whisper', 'tunnel', 'roller'];
const DEEP = s => s === 'tunnel' || s === 'roller';
const LETTER = ['rise', 'fall', 'sweep', 'swell'], ART = ['motion', 'glitch', 'mirror', 'dots', 'wave', 'drift', 'code', 'aura'];
const look = { scene: 'pop', art: 'drift', pattern: 0, accent: 0, hash: 0, icon: null };
function hashOf(t) {
  let h = 2166136261; for (const c of t ? t.title + '|' + t.artist : '') h = Math.imul(h ^ c.codePointAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0;
}
const flat = x => (x || '').toLowerCase().replace(/[([].*$|\s(feat|ft)\.? .*$/, '').replace(/[^\p{L}\p{N}]/gu, '');
function chooseScene(h) { // 가사의 빠르기, 말투, 낱말을 보고 어울리는 연출에 점수를 준다
  const words = S.lines.flatMap(l => l.words.map(w => bare(w.text))), n = words.length || 1;
  const share = f => words.filter(f).length / n;
  const rate = S.lines.filter(l => l.words.length > 2).map(l => l.words.length / Math.max(.4, l.words[l.words.length - 1].t - l.words[0].t + .3)).sort((x, y) => x - y);
  const speed = rate[rate.length >> 1] || 2, perLine = n / (S.lines.length || 1);
  const talk = share(w => /^(i|i'm|i'll|i've|me|my|you|you're|your|u)$/.test(w) || /^(나|난|날|내|너|넌|널|네|니)/.test(w));
  const picture = share(w => { const i = iconFor(w); return i && i !== 'user' && i !== 'users'; });
  const dream = share(w => ['star', 'moon', 'heart', 'sparkle', 'cloud', 'clock', 'eye', 'globe'].includes(iconFor(w)));
  const score = {
    pop: 1 + picture * 4,
    flow: 1.1 + (speed > 1.6 && speed < 3.4 ? .35 : 0),
    stars: .8 + dream * 7 + (speed < 2.4 ? .45 : 0),
    chat: speed < 2 ? .2 : .55 + talk * 2.4 + (speed > 2.6 ? .45 : 0),
    punch: .75 + (perLine < 4.5 ? .6 : 0) + (speed > 3.2 ? .5 : 0),
    scatter: .95 + (speed > 2.6 ? .35 : 0),
    whisper: speed < 1.5 ? 1.5 : .1,
    tunnel: .95 + (speed > 1.4 && speed < 3.2 ? .4 : 0),
    roller: .8 + (speed > 2.4 ? .5 : 0),
  };
  Object.keys(score).forEach((k, i) => { score[k] += ((h >>> (i * 4)) & 15) / 15 * .9; });
  return Object.keys(score).reduce((x, y) => score[y] > score[x] ? y : x);
}
function applyLook() {
  const h = look.hash = hashOf(S.track), key = S.track ? flat(S.track.title) : '';
  const known = Object.entries(LEARNED).find(([k, v]) => key === k && flat(S.track.artist).includes(v.artist)) || Object.entries(LEARNED).find(([k, v]) => key === v.artist + k);
  const short = S.track ? flat(S.track.title.split(' - ')[0]) : '';
  const hit = known || Object.entries(LEARNED).find(([k, v]) => short === k && flat(S.track.artist).includes(v.artist));
  // 영상이 두 가지인 곡은 틀 때마다 번갈아 나온다
  let L = hit ? hit[1] : {}; if (Array.isArray(L.takes)) L = { ...L, ...L.takes[S.take % L.takes.length] };
  look.icon = null; look.light = L.light || null; look.route = !!L.route; look.cards = L.cards || (!hit && !!(h & 16));
  if (S.lines && S.lines.length) {
    // 제목이나 가사에 가장 자주 나오는 낱말이 그 곡의 상징 아이콘이 된다
    const n = {}; S.lines.forEach(l => l.words.forEach(w => { const i = iconFor(w.text); if (i && i !== 'user' && i !== 'users') n[i] = (n[i] || 0) + 1; }));
    S.track && S.track.title.split(/\s+/).forEach(w => { const i = iconFor(w); if (i && i !== 'user') n[i] = (n[i] || 0) + 50; });
    look.icon = Object.keys(n).sort((x, y) => n[y] - n[x])[0] || null;
  }
  const take = { dir2: 1, dir3: 2, dir4: 3 }[S.settings.scene] || 0, ready = S.track && S.lines && S.lines.length;
  look.scene = take ? 'dir' : SCENES.includes(S.settings.scene) ? S.settings.scene : ready && !L.scene ? 'dir' : L.scene || 'pop';
  if (look.scene === 'dir' && !ready) look.scene = 'pop';
  look.plan = ready ? DIR.direct(S.track, S.lines, chorus, h, take) : null;
  if (look.scene === 'dir' && look.plan.scene !== 'dir') { const small = document.body.classList.contains('tv') && !document.body.classList.contains('full'); if (small || S.settings.mode !== 'screen') Object.assign(look.plan, { scene: 'dir', on: ['plain'], onChorus: ['plain'] }); else look.scene = look.plan.scene; }
  look.own = look.scene; if (document.body.classList.contains('tv') && !document.body.classList.contains('full') && ['stars', 'chat', 'scatter', 'flow'].includes(look.scene)) look.scene = 'pop'; // 영상 아래 좁은 자리에서는 한 줄로
  look.art = ART.includes(S.settings.art) ? S.settings.art : MO.ok && !MO.lost ? 'motion' : L.art || (look.colorful && h & 1 ? 'glitch' : 'drift');
  look.pattern = L.pattern ?? (h >>> 9) % 4; look.accent = (h >>> 12) % 4;
  // 앨범 사진을 가사 뒤에 계속 깔지, 검은 화면으로 갈지
  const bg = S.settings.bg;
  look.backdrop = bg !== 'black'; // 검은 배경은 설정에서 고른 때만
  document.body.classList.toggle('noback', !look.backdrop); document.body.classList.toggle('motion', look.art === 'motion' && S.settings.mode === 'screen');
  if (S.settings.fancy !== true) look.scene = 'pop'; // 가사 효과를 껐으면 모든 곡을 가운데 한 가지 모습으로
  document.body.classList.toggle('fxbg', look.art === 'aura' || look.art === 'dots' || look.art === 'code' || (S.settings.art !== 'auto' && look.art !== 'drift' && look.art !== 'motion'));
  document.body.classList.toggle('backdrop', look.backdrop);
  Object.assign(document.body.dataset, { scene: look.scene, style: S.settings.fancy !== true ? 'none' : look.scene === 'pop' ? L.letter || LETTER[(h >>> 14) % 4] : look.scene, art: look.art });
  const P = look.scene === 'dir' ? look.plan : null, st = document.body.dataset; if (P) st.mood = P.mood; else delete st.mood; WALL.set(P); ground(P); DUST.set(P ? P.dust : '');
  if (P) readFont(P);
  tint();
}
// 가사에 쓰인 글자의 글꼴을 미리 읽는다. 늦게 읽히면 자리를 잘못 재서 글자가 겹친다
const fontsRead = new Set();
function readFont(P) {
  const voice = DIR.shotOf(P, S.lines, 0, []).voice, key = voice + look.hash; if (fontsRead.has(key)) return; fontsRead.add(key);
  const e = document.createElement('div'); e.className = 'line dir'; e.dataset.voice = voice; $('stage').append(e); const ff = '40px ' + getComputedStyle(e).fontFamily; e.remove();
  const text = [...new Set(S.lines.flatMap(l => l.words.flatMap(w => [...w.text])))].join(''), t = S.track; if (document.fonts.check(ff, text)) return;
  document.fonts.load(ff, text).then(() => { if (S.track === t && look.scene === 'dir') clear(); }).catch(() => {});
}
// 이 곡에 고정할 지금 모습 (main.js가 부른다)
const lookNow = () => ({ scene: look.own === 'dir' ? S.settings.scene || '' : S.lines && S.lines.length ? look.own : '', art: look.art === 'motion' ? 'auto' : look.art, bg: look.backdrop ? 'cover' : 'black' });
const FULL = () => S.settings.mode === 'screen' && (!document.body.classList.contains('tv') || document.body.classList.contains('full')); // 영상 아래에는 가사 자리가 좁다
const REEL = () => S.settings.reel !== false; // 릴스 그대로: 한 가지 색, 검은 배경, 일부만 빛나는 테두리
function burst() { // 상징 아이콘이 가사 뒤로 떠오른다
  if (REEL() || !look.icon || !S.settings.icons || document.querySelectorAll('.bit').length > 20) return;
  for (let i = 0; i < 9; i++) {
    const d = document.createElement('div'); d.className = 'bit'; d.innerHTML = ICONS[look.icon];
    const x = 8 + 84 * (i + Math.random() * .8) / 9, s = 3 + Math.random() * 6;
    d.style.cssText = `left:${x}%;bottom:${4 + Math.random() * 22}%;font-size:calc(var(--u)*${s})`;
    $('bits').append(d);
    d.animate([{ opacity: 0, transform: 'translateY(30%) rotate(-12deg) scale(.6)' }, { opacity: .5, offset: .25 }, { opacity: 0, transform: `translateY(-${240 + Math.random() * 260}%) rotate(${Math.random() * 40 - 20}deg)` }],
      { duration: 2200 + Math.random() * 1400, delay: i * 45, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'both' }).onfinish = () => d.remove();
  }
}

// ── 가사 ──
const bare = w => w.toLowerCase().replace(/[’']/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
function iconFor(word) {
  const w = bare(word);
  if (!w) return null;
  if (EN[w]) return EN[w];
  if (/[가-힣]/.test(w)) { const k = KO.find(([stem]) => w.startsWith(stem)); if (k) return k[1]; }
  return null;
}
function build(line) {
  const scene = look.scene, el = document.createElement('div'); el.className = 'line';
  const keys = new Set((S.track ? S.track.title.split(/ - |[([]/)[0] : '').split(/\s+/).map(bare).filter(w => w.length > 2 && !/^(the|and|for|you|your|with|feat|not|are|was)$/.test(w) || /[가-힣]{2}/.test(w)));
  // 줄마다 포인트 단어 하나를 고른다 (points.js)
  const idx = S.lines ? S.lines.indexOf(line) : 0, titled = line.words.some(({ text }) => keys.has(bare(text)));
  let boxed = -1, fx = ''; el.classList.toggle('even', S.settings.fancy !== true);
  if (S.settings.point !== false && scene !== 'dir') [boxed, fx] = choosePoint(line, idx, keys);
  // 아이콘은 한 줄에 둘까지. 포인트 단어를 먼저 챙긴다
  const icons = line.words.map(({ text }) => { const i = S.settings.icons && iconFor(text); return !REEL() && (i === 'user' || i === 'users') ? null : i; });
  const show = new Set([boxed, ...icons.keys()].filter(i => icons[i]).filter((i, n, all) => all.findIndex(j => icons[j] === icons[i]) === n).slice(0, 2));
  if (REEL()) icons.forEach((i, n) => i && show.add(n)); // 릴스처럼 해당하는 단어마다 붙인다
  let sign = titled;
  const words = line.words.map(({ text, t }, n) => {
    const w = document.createElement('div'); w.className = 'w' + (n === boxed ? ` pt fx-${fx}` + (fx === 'box' || !['pop', 'punch', 'whisper'].includes(scene) ? ' key' : '') : '') + (n % 2 ? ' odd' : '');
    const icon = icons[n]; if (show.has(n)) w.innerHTML = ICONS[icon];
    if (icon && icon === look.icon) sign = true;
    const span = document.createElement('span'); span.className = 't';
    [...new Intl.Segmenter().segment(text)].forEach((c, i) => { const s = document.createElement('span'); s.className = /[^\x00-\x7f‘’“”…]/.test(c.segment) ? 'c tall' : 'c'; s.textContent = c.segment; s.style.setProperty('--i', i); span.append(s); });
    w.style.setProperty('--n', span.childElementCount);
    if (scene === 'scatter') w.style.fontSize = (n === boxed ? 1.55 : [.78, 1.05, .9][(n + look.hash) % 3]) + 'em';
    if (scene === 'stars' && n === boxed) w.style.fontSize = '2em';
    if (scene === 'punch' || DEEP(scene)) w.style.fontSize = (FULL() ? (scene === 'roller' ? 1.5 : 1.95) : 1.4) + 'em';
    const pc = !REEL() && n === boxed && POINTS[fx] && POINTS[fx].c; if (pc) { w.style.setProperty('--a', pc[0]); w.style.setProperty('--b', pc[1]); }
    w.append(span); el.append(w);
    return { el: w, t, x: null, len: span.childElementCount, fx: n === boxed ? fx : '' };
  });
  if (hook && scene !== 'chat' && scene !== 'dir' && S.settings.fancy === true) { el.classList.add('hooked'); el.style.fontSize = (DEEP(scene) || scene === 'punch' ? 1.12 : 1.2) + 'em'; }
  $('stage').append(el);
  if (scene === 'chat') return buildChat(line, el, words, idx);
  if (scene === 'dir') return buildDir(line, el, words, idx);
  if (DEEP(scene)) { // 다음 줄의 첫 단어들도 미리 뒤에 줄 세운다
    const next = S.lines[idx + 1], ghosts = next && next.start - line.end < 2 ? next.words.slice(0, 3).map(({ text }) => {
      const g = document.createElement('div'); g.className = 'w'; const t = document.createElement('span'); t.className = 't'; t.textContent = text; g.append(t); el.append(g); return { el: g }; }) : [];
    const c = { line, el, words, all: [...words, ...ghosts], shown: 0, scale: 1, scene, idx };
    c.all.forEach(w => { const k = innerWidth * (scene === 'tunnel' ? .74 : .8); if (w.el.offsetWidth > k) w.el.style.fontSize = parseFloat(getComputedStyle(w.el).fontSize) * k / w.el.offsetWidth + 'px'; w.width = w.el.offsetWidth; w.h = w.el.offsetHeight; });
    el.classList.add('hold'); deep(c, -1); el.offsetWidth; el.classList.remove('hold');
    if (sign) burst();
    return c;
  }
  // 카메라가 천천히 다가가는 느낌
  if (scene !== 'flow' && S.settings.fancy === true) el.animate([{ scale: 1 }, { scale: scene === 'punch' ? 1.08 : 1.035 }], { duration: Math.max(1200, (line.end - line.start) * 1000 + 400), fill: 'forwards', easing: 'linear' });
  const em = parseFloat(getComputedStyle(el).fontSize);
  words.forEach(w => {
    w.width = w.el.offsetWidth; w.h = w.el.offsetHeight;
    if (w.width > innerWidth * .86) { // 화면보다 넓은 단어는 줄인다
      w.el.style.fontSize = parseFloat(getComputedStyle(w.el).fontSize) * innerWidth * .86 / w.width + 'px'; w.width = w.el.offsetWidth; w.h = w.el.offsetHeight;
    }
  });
  const gap = em * (scene === 'whisper' ? .34 : .21), rows = [[]]; let acc = 0;
  const total = words.reduce((s, w) => s + w.width + gap, 0);
  const limit = innerWidth * ({ pop: .56, flow: .46, scatter: .6, whisper: .66, punch: 0 }[scene]) * (FULL() ? 1 : 1.25);
  const rowsN = Math.max(1, Math.ceil(total / limit));
  for (const w of words) {
    const row = rows[rows.length - 1], rw = row.reduce((s, x) => s + x.width + gap, 0);
    const split = scene === 'punch' || (scene === 'flow' && row.length >= 3) || (acc + w.width / 2 > total / rowsN * rows.length && rows.length < rowsN) || rw + w.width > innerWidth * .88;
    if (row.length && split) rows.push([]);
    rows[rows.length - 1].push(w); acc += w.width + gap;
  }
  // 너무 긴 줄은 화면을 넘지 않도록 전체를 줄인다
  const tall = scene === 'pop' || scene === 'whisper' || scene === 'scatter' ? rows.reduce((s, r) => s + Math.max(...r.map(w => w.h)), 0) : 0;
  const room = $('stage').clientHeight * (FULL() ? .5 : .95), scale = Math.min(1, room / (tall || 1));
  if (scene !== 'stars') el.style.zoom = scale;
  if (sign && scene !== 'stars') burst();
  if (scene === 'stars') return buildStars({ line, el, words, em, shown: 0, scale: 1, scene });
  return { line, el, words, rows, gap, em, shown: 0, scale, scene };
}
// 영상이 없는 곡은 앨범 커버가 그 세계의 벽에 그려진 것처럼 결을 입힌다
const WALL = (() => {
  const made = {}, R = Math.random, KIND = { graffiti: 'brick', neon: 'brick', poster: 'brick', drip: 'brick', tear: 'brick', road: 'asphalt', street: 'brick', subway: 'tile', chalk: 'board', note: 'paper', typed: 'paper', news: 'paper', wood: 'plank', wanted: 'plank', plate: 'metal', bib: 'asphalt', comic: 'dots', sticker: 'metal', crt: 'scan', led: 'scan', holo: 'scan', pixel: 'dots', frost: 'glass' };
  const draw = k => {
    if (made[k] !== undefined) return made[k]; const c = document.createElement('canvas'), g = c.getContext('2d'); let w = 480, h = 480; if (k === 'dots') w = h = 16; if (k === 'scan') w = h = 6; c.width = w; c.height = h; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    const noise = (n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${R() * a})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } };
    if (k === 'brick') for (let y = 0; y < 12; y++) for (let x = -1; x < 6; x++) { const v = 170 + R() * 80; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 80 + (y % 2) * 40 + 3, y * 40 + 3, 74, 34); }
    if (k === 'brick') { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#555'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; noise(9000, .2); }
    if (k === 'tile') { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const v = 215 + R() * 40; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 120 + 2, y * 60 + 2, 116, 56); } }
    if (k === 'plank') for (let y = 0; y < 4; y++) { const v = 175 + R() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y * 120 + 2, w, 116); g.strokeStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 16; i++) { const q = y * 120 + R() * 116; g.beginPath(); g.moveTo(0, q); g.lineTo(w, q); g.stroke(); } }
    if (k === 'asphalt') noise(26000, .45); if (k === 'board') { g.fillStyle = '#9aa'; g.fillRect(0, 0, w, h); noise(8000, .12); } if (k === 'paper') noise(9000, .1); if (k === 'glass') noise(5000, .1);
    if (k === 'metal') for (let i = 0; i < 480; i++) { const v = 195 + R() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, i, w, 1); }
    if (k === 'dots') { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(8, 8, 3.6, 0, 7); g.fill(); } if (k === 'scan') { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, 6, 3); }
    return made[k] = `url(${c.toDataURL()})`;
  };
  return { set(p) { const k = p && p.on.map(x => KIND[x]).find(Boolean), e = $('set'); e.style.backgroundImage = k ? draw(k) : ''; e.className = k ? 'has ' + k : ''; } };
})();
// 화면 전체를 색판이나 종이로 덮는다. 영상 위나 바탕화면 위에는 깔지 않는다
const canGround = () => S.settings.mode !== 'overlay' && S.settings.bg !== 'black' && !document.body.classList.contains('tv') && !document.body.classList.contains('filmon');
function ground(plan, n = 0) { const X = plan && DIR.SURF[plan.on[0]], g = X && X.ground && canGround() ? X.ground : ''; if (g) document.body.dataset.ground = g === 'turn' || g === 'mono' ? g + n % 2 : g; else delete document.body.dataset.ground; return !!g; }
// 책 한 쪽: 지금 줄의 앞뒤를 이 노래의 다른 가사로 채운다
function pageText(from, dir, size) { const out = [], L = S.lines, n = L.length; let k = 0, i = from + dir; while (k < size) { const l = L[(i % n + n) % n].words.map(w => w.text).join(' '); dir > 0 ? out.push(l) : out.unshift(l); k += l.length + 1; i += dir; if (i === from) i += dir; if (n < 2 && k > 0) k += 40; } return out.join(' '); }
// director.js가 짠 대로 한 줄을 놓는다
function buildDir(line, el, words, idx) {
  const plan = look.plan, shot = DIR.shotOf(plan, S.lines, idx, chorus), W = innerWidth, H = $('stage').clientHeight, full = FULL(), em = parseFloat(getComputedStyle(el).fontSize);
  if ((DIR.SURF[shot.surf] || {}).ground && !ground(plan, idx)) shot.surf = DIR.SURF[shot.surf].alt;
  const X = DIR.SURF[shot.surf] || {}, sub = X.gap || .24; el.classList.add('dir', 's-' + shot.shot, 'on-' + shot.surf, 't' + plan.tone); Object.assign(el.dataset, { enter: shot.enter, voice: shot.voice, surf: shot.surf }); if (shot.chorus) el.classList.add('big');
  words.forEach(w => { w.width = w.el.offsetWidth; w.h = w.el.offsetHeight; });
  const { pos, marks } = DIR.arrange(shot.shot, words.map(w => ({ w: w.width, h: w.h })), W, H, em * sub, { lead: (X.lead || 1) * (/[\u1100-\u11ff\u3040-\u30ff\u3130-\u318f\u4e00-\u9fff\uac00-\ud7a3]/.test(el.textContent) ? shot.voice === 'typed' ? 1.3 : 1.12 : 1), chorus: shot.chorus, lean: plan.lean, seed: plan.seed, even: true, room: full ? X.u === 'all' ? .4 : .47 : X.u === 'all' ? .66 : .82, rows: full ? 4 : 2 });
  if (X.u === 'word' || X.p === 'x') words.forEach((w, i) => { const q = pos[i], z = (plan.seed >>> i % 16) % 5 - 2; q.y += z * em * .035; w.el.classList.add('k' + (i + (plan.seed >>> 3)) % 4); });
  words.forEach((w, i) => { const p = pos[i]; w.el.style.fontSize = p.f + 'em'; w.el.style.transform = `translate(${p.x - w.width * p.f / 2}px,${p.y - w.h * p.f / 2}px) rotate(${p.r}deg)`; });
  const c = { line, el, words, shown: 0, scale: 1, scene: 'dir', props: [], exit: plan.exit };
  const prop = (cls, x, y, w, h, at, rot = 0) => { const d = document.createElement('div'); d.className = 'prop ' + cls; d.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;rotate:${rot}deg`; el.prepend(d); c.props.push({ el: d, at }); return d; };
  if (X.u === 'row') marks.forEach((m, i) => { const px = m.h * .42, hh = m.h * 1.2; prop('row k' + (i + plan.seed % 4) % 4, m.x - px, m.y - hh / 2, m.w + px * 2, hh, m.first).style.fontSize = m.h / em / 1.13 + 'em'; });
  if (X.u === 'all' && marks.length) { const l = Math.min(...marks.map(m => m.x)), t = Math.min(...marks.map(m => m.y - m.h / 2)), rr = Math.max(...marks.map(m => m.x + m.w)), b = Math.max(...marks.map(m => m.y + m.h / 2)), gx = em * .62, gy = em * .34; const d = prop('board', l - gx, t - gy, rr - l + gx * 2, b - t + gy * 2, 0); d.innerHTML = '<i></i><i></i><i></i><i></i>'; if (shot.surf === 'subway' || shot.surf === 'led') marks.forEach(m => prop('sep', l - gx, m.y + m.h / 2, rr - l + gx * 2, Math.max(1, em * .012), 0)); }
  if (shot.surf === 'tri') words.forEach((w, i) => w.el.classList.add('h' + Math.floor(i / 2) % 3));
  if (shot.surf === 'afterimage') { const t = words.map(w => w.el.textContent).join(' '), g = prop('after', 0, 0, W, H, -1); g.textContent = t; g.style.fontSize = Math.min(H * .42, W * 1.5 / Math.max(4, [...t].reduce((s, c) => s + (c.charCodeAt(0) > 0x1100 ? 1 : .52), 0))) + 'px'; }
  if (shot.surf === 'page' && marks.length) { // 글줄은 지금 줄의 왼쪽과 오른쪽, 위와 아래로 이어진다
    const f = marks[0].h * .56, step = f * 1.62, chars = Math.ceil(W / f * 2.6), first = marks[0], last = marks[marks.length - 1], row = (txt, x, y, w, end) => { const d = prop('pg' + (end ? ' end' : ''), x, y - step / 2, w, step, -1); d.style.fontSize = f + 'px'; d.style.lineHeight = step + 'px'; d.append(Object.assign(document.createElement('span'), { textContent: txt })); };
    const back = pageText(idx, -1, chars * 9), fore = pageText(idx, 1, chars * 9), g = em * sub * 1.2; row(back.slice(-chars), -W * .1, first.y, first.x - g + W * .1, true); row(fore.slice(0, chars), last.x + last.w + g, last.y, W, false);
    for (let k = 1, y = first.y - marks[0].h * .62 - step * .55; y > (S.settings.clock === false ? -step : H * .2 + step * .5); k++, y -= step) row(back.slice(-chars * (k + 1), -chars * k), -W * .05, y, W * 1.1); for (let k = 1, y = last.y + last.h * .62 + step * .55; y < H + step; k++, y += step) row(fore.slice(chars * k, chars * (k + 1)), -W * .05, y, W * 1.1);
  }
  if (shot.surf === 'plain') { if (shot.shot === 'bar' || shot.shot === 'tape') marks.forEach(m => { const px = m.h * .3, hh = m.h * (shot.shot === 'bar' ? 1.16 : 1.1); prop(shot.shot, m.x - px, m.y - hh / 2, m.w + px * 2, hh, m.first, m.r || 0); }); }
  if (shot.shot === 'split' && marks.rule) prop('rule', marks.rule.x - marks.rule.w / 2, marks.rule.y, marks.rule.w, Math.max(2, em * .035), 0);
  if (shot.shot === 'frame') { const l = Math.min(...marks.map(m => m.x)), t = Math.min(...marks.map(m => m.y - m.h / 2)), rr = Math.max(...marks.map(m => m.x + m.w)), b = Math.max(...marks.map(m => m.y + m.h / 2)), g = em * .5; prop('frame', l - g, t - g * .45, rr - l + g * 2, b - t + g * .9, 0).innerHTML = '<i></i><i></i><i></i><i></i>'; }
  if (shot.shot === 'echo' && full) marks.forEach(m => [-2, -1, 1, 2].forEach(k => { if (m.y - m.h / 2 + k * m.h * .84 < H * .2) return; const g = prop('ghost', 0, m.y - m.h / 2 + k * m.h * .84, W, m.h, m.last); g.textContent = words.map(w => w.el.textContent).join(' '); g.style.fontSize = pos[0].f + 'em'; g.style.setProperty('--k', Math.abs(k)); g.style.setProperty('--d', k * -.5 + 'em'); }));
  if (shot.shot === 'tilt') el.style.transform = `rotate(${-5 * plan.lean}deg)`;
  if (shot.shot === 'plane') el.style.transform = `perspective(${H * 1.1}px) rotateY(${26 * plan.lean}deg) rotateX(5deg)`;
  if (full && X.p === 'floor') { el.classList.add('floor'); el.style.transform = `perspective(${H * .8}px) translateY(${H * .2}px) rotateX(56deg) scale(1.35)`; }
  if (full && X.p === 'crawl') el.style.transform = `perspective(${H * .7}px) translateY(${H * .1}px) rotateX(42deg) scale(1.2)`;
  c.lead = { blur: .1, melt: .08, track: .04, flicker: .06, type: -.08, stamp: -.08, jolt: -.1 }[shot.enter] || 0;
  const hold = { push: { scale: [1, 1.07] }, pull: { scale: [1.07, 1] }, left: { translate: ['1.6vw 0', '-1.6vw 0'] }, right: { translate: ['-1.6vw 0', '1.6vw 0'] }, sway: { translate: ['-.8vw 0', '.8vw 0'] }, float: { translate: ['0 1vh', '0 -1vh'] } }[plan.hold];
  if (!calmer.matches) el.animate(hold, { duration: Math.max(1400, (line.end - line.start) * 1000 + 400), fill: 'both', easing: 'cubic-bezier(.3,.1,.5,1)' });
  return c;
}
const LEAVE = { fade: { opacity: 0, filter: 'blur(12px)' }, up: { opacity: 0, translate: '0 -12vh', filter: 'blur(5px)' }, down: { opacity: 0, translate: '0 12vh', filter: 'blur(5px)' }, shrink: { opacity: 0, scale: .55, filter: 'blur(6px)' }, burst: { opacity: 0, scale: 1.7, filter: 'blur(14px)' }, wipe: { clipPath: 'inset(0 0 0 100%)' } };
function leaveDir(c) {
  const { el, words, exit } = c; el.classList.add('bye');
  if (exit === 'scatter' || exit === 'flicker') {
    el.querySelectorAll('.prop').forEach(e => e.animate({ opacity: [1, 0] }, { duration: 160, fill: 'forwards' }));
    words.forEach((w, i) => { const a = i * 2.4; w.el.firstElementChild && w.el.animate(exit === 'scatter' ? { opacity: [1, 0], translate: ['0 0', `${Math.cos(a) * 16}vh ${Math.sin(a) * 16}vh`], rotate: ['0deg', `${i % 2 ? 24 : -24}deg`] } : { opacity: [1, .15, .8, .1, .5, 0] }, { duration: exit === 'scatter' ? 340 : 260, delay: exit === 'flicker' ? i % 3 * 40 : 0, fill: 'forwards', easing: exit === 'scatter' ? 'cubic-bezier(.4,0,.9,.6)' : 'steps(5)' }); });
  } else el.animate(exit === 'wipe' ? [{ clipPath: 'inset(0 0 0 0)' }, LEAVE.wipe] : [{ opacity: 1 }, LEAVE[exit]], el.dataset.surf !== 'plain' ? { duration: 170, fill: 'forwards', easing: 'ease-out' } : { duration: 210, fill: 'forwards', easing: 'cubic-bezier(.5,0,.8,.4)' });
  setTimeout(() => el.remove(), 380);
}
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 0c.9 7.4 3.7 10.8 12 12-8.300 1.200-11.100 4.600-12 12-.9-7.400-3.700-10.800-12-12C8.300 10.800 11.100 7.400 12 0z"/></svg>';
function buildStars(c) {
  const W = innerWidth, H = $('stage').clientHeight, full = FULL(), n = c.words.length, idx = S.lines.indexOf(c.line), said = c.line.words.map(w => w.text).join(' ').toLowerCase(); let th = 0; for (const ch of said) th = th * 31 + ch.charCodeAt(0) >>> 0;
  const now = c.line.start, inHook = chorus.some(x => now >= x.start - .05 && now < x.end), K = DIR.sky(n, look.hash, idx, th, inHook), style = ['solid', 'dash', 'dots', 'twin'][look.hash % 4];
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); lines.setAttribute('class', 'links ' + style); c.el.prepend(lines); c.el.classList.add('sky');
  const span = W * Math.min(.7, .3 + .085 * n), tall = H * (full ? .36 : .5), cx = W / 2, cy = H * (full ? .53 : .5), XY = (x, y) => ({ x: cx + (x - .5) * span, y: cy + (y - .5) * tall });
  const star = (p, cls) => { const d = document.createElement('div'); d.className = 'star ' + cls; d.innerHTML = STAR; d.style.transform = `translate(${p.x}px,${p.y}px)`; c.el.append(d); return d; };
  const link = (a, b, cls) => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, g = Math.min(c.em * .3, len * .2); Object.entries({ x1: a.x + dx / len * g, y1: a.y + dy / len * g, x2: b.x - dx / len * g, y2: b.y - dy / len * g, pathLength: 1 }).forEach(([k, v]) => l.setAttribute(k, v)); l.setAttribute('class', cls || ''); lines.append(l); return l; };
  const pts = K.path.map(q => ({ ...q, ...XY(q.x, q.y) })); let word = null, held = [];
  pts.forEach((q, i) => {
    const w = q.w === undefined ? null : c.words[q.w], d = star(q, w ? '' : 'mute'), l = i && q.i !== K.cut ? link(pts[i - 1], q) : null;
    if (w) { w.star = d; w.links = [...held, l].filter(Boolean); w.mutes = held.filter(x => x.tagName === 'DIV'); held = []; word = w; } else { if (l) held.push(l); held.push(d); }
  });
  if (word) word.links.push(...held);
  // 모양을 채우는 말 없는 별과 선은 줄이 뜰 때 옅게 보인다
  const nodes = K.P.map(q => XY(q[0], q[1])); K.extra.forEach(([x, y, to]) => { const q = XY(x, y); nodes.push(q); star(q, 'mute lit'); if (nodes[to]) link(nodes[to], q, 'faint'); }); K.close.forEach(([a, b]) => link(nodes[a], nodes[b], 'faint'));
  // 글자가 서로 겹치지 않는 자리를 찾는다. 안 되면 조금씩 줄인다
  const base = pts.filter(q => q.w !== undefined);
  for (let f = 1; f > .5; f -= .08) {
    const box = []; let ok = true;
    base.forEach(q => {
      const w = c.words[q.w], bw = w.width * f, bh = w.h * f * .92, x = Math.max(W * .05, Math.min(W * .95 - bw, q.x - bw / 2)), g = c.em * .3, hit = y => y < H * (full ? .2 : .01) || y + bh > H * .92 || box.some(b => x < b.x + b.w + c.em * .16 && x + bw + c.em * .16 > b.x && y < b.y + b.h && y + bh > b.y);
      const above = q.y - bh - g, below = q.y + g, order = q.y < cy ? [above, below] : [below, above], y = order.find(v => !hit(v)) ?? [above - bh * .5, below + bh * .5].find(v => !hit(v)); if (y === undefined) { ok = false; return; } box.push({ x, y, w: bw, h: bh, q });
    });
    if (ok || f <= .58) { box.forEach(b => { const w = c.words[b.q.w]; w.el.style.fontSize = f + 'em'; place(w, b.x, b.y); }); if (box.length < base.length) base.forEach(q => { if (!box.some(b => b.q === q)) { const w = c.words[q.w]; w.el.style.fontSize = f + 'em'; place(w, Math.max(W * .05, Math.min(W * .95 - w.width * f, q.x - w.width * f / 2)), q.y + c.em * .3); } }); break; }
  }
  if (!calmer.matches) c.el.animate({ scale: [1, 1.035] }, { duration: Math.max(1800, (c.line.end - c.line.start) * 1000 + 600), fill: 'both', easing: 'ease-in-out' });
  return c;
}
let stack = [], stackTimer;
function dropStack(instant) { clearTimeout(stackTimer); stack.forEach(e => { if (instant) e.remove(); else { e.classList.add('gone'); setTimeout(() => e.remove(), 500); } }); stack = []; }
function deep(c, last) { // last번째 단어가 눈앞에 온다
  const W = innerWidth, H = $('stage').clientHeight, full = FULL();
  c.all.forEach((w, i) => {
    const d = i - last; let x = 0, y, z, o, blur = 0, rx = 0;
    if (c.scene === 'tunnel') {
      const side = ((i + c.idx) % 2 ? 1 : -1), k = Math.min(d, 4);
      if (d < 0) { z = 2.3; o = 0; y = H * (full ? .8 : 1.1); x = side * W * .05; blur = .12; }
      else { z = [1, .46, .3, .2, .14][k]; o = [1, .85, .5, .22, 0][k]; y = H * (full ? [.54, .385, .32, .285, .27][k] : [.7, .36, .2, .1, .05][k]); x = side * W * [.02, .045, .035, .025, .02][k]; }
    } else {
      const step = H * (full ? .145 : .3), mid = H * .5;
      if (Math.abs(d) > 1) { z = .4; o = 0; y = mid + Math.sign(d) * step * 1.35; rx = -Math.sign(d) * 80; }
      else { z = d ? .56 : 1; o = 1; y = mid + d * step; rx = -d * 42; }
      w.el.classList.toggle('next', d === 1);
    }
    w.el.classList.toggle('cur', d === 0);
    Object.assign(w.el.style, { opacity: o, filter: blur ? `blur(${blur}em)` : 'none', zIndex: 50 - Math.abs(d), transform: `translate(${W / 2 + x - w.width / 2}px,${y - w.h / 2}px) perspective(${H * .9}px) rotateX(${rx}deg) scale(${z})` });
  });
}
function card(line, el, idx) { // 음성 메시지, 길 안내, 완료 카드
  const kind = look.cards ? ['voice', 'route', 'done', '', 'pastel', '', 'map'][idx % 7] : idx % 5 === 2 ? (look.route || idx % 2 ? 'route' : 'map') : '';
  el.style.setProperty('--v', ['#2f9a58', '#7a3fc0', '#2f7f9c', '#c2457a'][(idx + look.accent) % 4]);
  const ms = Math.max(600, (line.end - line.start) * 1000), who = S.track ? S.track.artist : '';
  if (kind === 'voice') {
    const d = S.track && S.track.duration || 0, bar = document.createElement('div'); bar.className = 'vbar';
    bar.innerHTML = `<i></i><span>${ICONS.waveform || '<svg viewBox="0 0 24 24"><path d="M3 10h2v4H3zM7 7h2v10H7zM11 3h2v18h-2zM15 7h2v10h-2zM19 10h2v4h-2z"/></svg>'}${d ? `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, '0')}` : ''}</span>`;
    bar.firstChild.animate([{ width: '6%' }, { width: '100%' }], { duration: ms, fill: 'forwards' }); el.append(bar);
  } else if (kind === 'done') {
    const t = document.createElement('div'); t.className = 'to'; t.textContent = who; el.prepend(t);
    el.insertAdjacentHTML('beforeend', `<svg class="ok" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="none" stroke="#2c7dff" stroke-width="2.4"/><g style="animation-delay:${ms * .6}ms"><circle cx="16" cy="16" r="15" fill="#2c7dff"/><path d="M9.500 16.500l4.500 4.500 9-10" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`);
  } else if (kind === 'route') {
    const v = Math.abs(Math.sin(look.hash % 997 + idx)) * 14, p = `M28 ${44 - v}L70 ${22 + v}L104 ${34 - v / 2}L146 ${14 + v}L190 ${24 + v / 2}L226 ${18 + v}L262 ${30 - v / 2}`;
    el.insertAdjacentHTML('afterbegin', `<svg class="road" viewBox="0 0 300 60" preserveAspectRatio="xMidYMid slice"><rect width="300" height="60" fill="#2f4a37"/><path d="M0 60L60 20L110 60ZM150 60L215 8L300 60Z" fill="#40553f"/><path d="M90 0L150 60M210 0L170 60M0 12L300 40" stroke="#5c6f5c" stroke-width="2"/><g fill="none" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="${p}" stroke="#c9cfc6"/><path class="go" d="${p}" stroke="#5b8dff" pathLength="1" style="animation-duration:${ms}ms"/></g><circle cx="262" cy="${30 - v / 2}" r="8" fill="#ff4b3a"/><circle cx="262" cy="${30 - v / 2}" r="3" fill="#fff"/><g class="car" style="offset-path:path('${p}');animation-duration:${ms}ms"><circle r="7" fill="#fff"/><circle r="4.500" fill="#2c7dff"/></g></svg>`);
  }
  if (kind) el.classList.add(kind); if (kind === 'route') el.classList.add('map');
  return kind;
}
function buildChat(line, el, words, idx) {
  clearTimeout(stackTimer);
  // 두 줄씩 주고받는 대화처럼 좌우가 바뀐다
  el.className = 'bubble ' + (((idx >> 1) + look.accent) % 2 ? 'me' : 'you');
  const kind = card(line, el, idx);
  if (kind === 'map' || kind === 'route') { // 가끔 지도 카드로 온다. 자리에는 곡 이름을 적는다
    const r = i => { const v = Math.sin(look.hash % 9973 + idx * 31 + i * 78.2) * 43758.5; return v - Math.floor(v); };
    const roads = [0, 1, 2, 3, 4, 5].map(i => `<path d="M${-10 + r(i) * 60} ${i % 2 ? -5 : r(i + 9) * 60}Q${90 + r(i + 20) * 120} ${r(i + 30) * 60} ${i % 2 ? 60 + r(i + 40) * 240 : 310} ${i % 2 ? 65 : r(i + 50) * 60}" stroke-width="${i < 2 ? 5 : 2}"/>`).join('');
    const px = 110 + r(60) * 90;
    el.classList.add('map');
    if (kind === 'map') el.insertAdjacentHTML('afterbegin', `<svg class="road" viewBox="0 0 300 60" preserveAspectRatio="xMidYMid slice"><rect width="300" height="60" fill="#23645c"/><path d="M${190 + r(7) * 40} -5Q230 30 ${200 + r(8) * 50} 65H310V-5Z" fill="#2a4fae"/><g fill="none" stroke="#5f9c8f" stroke-opacity=".75">${roads}</g><circle class="pin" cx="${px}" cy="30" r="9" fill="#2c7dff"/><circle cx="${px}" cy="30" r="8" fill="#fff"/><circle cx="${px}" cy="30" r="5.5" fill="#2c7dff"/></svg>`);
    const place = document.createElement('div'); place.className = 'place'; place.innerHTML = ICONS['navigation-arrow'] || STAR; place.append(S.track ? `${S.track.title}, ${S.track.artist}` : ''); el.append(place);
  }
  const H = $('stage').clientHeight, W = innerWidth, full = FULL(), inset = W * (full ? .2 : .25);
  const h = el.offsetHeight, base = H * (full ? .73 : .94), gap = h * .1 + 2;
  const x = el.classList.contains('me') ? W - inset - el.offsetWidth : inset;
  el.style.transition = 'none'; el.style.transform = `translate(${x}px,${base}px) scale(.7)`; el.style.opacity = 0; el.dataset.x = x; el.dataset.h = h;
  el.offsetWidth; el.style.transition = ''; el.style.opacity = '';
  stack.push(el); while (stack.length > (full ? 4 : 2)) { const o = stack.shift(); o.classList.add('gone'); setTimeout(() => o.remove(), 500); }
  let y = base;
  [...stack].reverse().forEach((e, i) => { y -= +e.dataset.h + (i ? gap : 0); if (!(i && y < H * (full ? .23 : 0))) e.style.transform = `translate(${e.dataset.x}px,${y}px)`; e.classList.toggle('old', i > 1);
    if (i && y < H * (full ? .23 : 0)) { e.classList.add('gone'); setTimeout(() => e.remove(), 500); } }); // 시계를 가리면 사라진다
  stack = stack.filter(e => !e.classList.contains('gone'));
  return { line, el, words, shown: 0, scale: 1, scene: 'chat', gap: 0 };
}
function place(w, x, y, extra = '') { w.x = x; w.y = y; w.el.style.transform = `translate(${x}px,${y}px)${extra}`; }
function layout(c, animate) {
  const W = innerWidth / c.scale, H = $('stage').clientHeight / c.scale, full = FULL();
  const rowW = r => r.reduce((s, w) => s + w.width, 0) + c.gap * (r.length - 1);
  if (c.scene === 'chat') return;
  if (c.scene === 'dir') { const n = c.words.filter(w => w.on).length; c.props.forEach(p => p.el.classList.toggle('lit', n > p.at)); return; }
  if (DEEP(c.scene)) { deep(c, c.words.findLastIndex(w => w.on)); return; }
  if (c.scene === 'stars') {
    const last = c.words.findLastIndex(w => w.on);
    c.words.forEach((w, i) => { for (const e of [w.star, ...(w.links || []), ...(w.mutes || []), w.el]) if (e) { e.classList.toggle('lit', w.on); e.classList.toggle('now', i === last); } });
    return;
  }
  if (c.scene === 'pop') {
    // 첫 줄은 제자리에 있고 다음 줄이 그 아래에 붙는다
    const lh = c.em * 1.13, top = H * .5 - c.rows.length * lh / 2;
    c.rows.forEach((row, ri) => {
      const vis = row.filter(w => w.on); if (!vis.length) return;
      let x = (W - rowW(vis)) / 2; const y = top + ri * lh;
      const fresh = vis.filter(w => w.x === null), grow = fresh.reduce((s, w) => s + w.width + c.gap, 0) / 2;
      // 글자가 하나씩 늘어나는 만큼 줄 전체가 부드럽게 밀린다
      const ms = 200 + 34 * fresh.reduce((s, w) => s + w.len, 0);
      for (const w of vis) {
        const from = w.x === null ? x + grow : w.x;
        if (animate && Math.abs(from - x) > .5) {
          w.el.animate([{ transform: `translate(${from}px,${y}px)` }, { transform: `translate(${x}px,${y}px)` }], { duration: ms, easing: 'cubic-bezier(.25,.6,.3,1)' });
          const g = Math.min(.07, Math.abs(from - x) / c.em * .06);
          w.el.querySelector('.t').animate([{ textShadow: `${g}em 0 .05em var(--g1),${g * 2}em 0 .1em var(--g2),${-g}em 0 .08em var(--g2)` }, { textShadow: '0 0 0 transparent,0 0 0 transparent,0 0 0 transparent' }], { duration: ms * .8 });
        }
        place(w, x, y); x += w.width + c.gap;
      }
    });
    return;
  }
  if (c.scene === 'flow') {
    // 새 구절은 아래에서 들어오고, 이전 구절은 흐려지며 위로 밀려난다
    const lh = c.em * 1.2, cur = c.rows.findLastIndex(r => r.some(w => w.on)), mid = H * .5 - lh / 2;
    const go = focus => c.rows.forEach((row, ri) => {
      let x = (W - rowW(row)) / 2;
      for (const w of row) { place(w, x, mid + (ri - focus) * lh); w.el.classList.toggle('past', ri < cur); w.el.classList.toggle('gone', ri < focus); x += w.width + c.gap; }
    });
    if (cur !== c.cur) {
      // 처음 놓일 때는 화면 구석에서 날아오지 않도록 움직임 없이 자리만 잡는다
      if (c.cur === undefined) { c.words.forEach(w => { w.el.style.transition = 'none'; }); go(0); c.el.offsetWidth; c.words.forEach(w => { w.el.style.transition = ''; }); }
      clearTimeout(c.timer); c.cur = cur;
      if (!animate || cur <= 0) go(Math.max(0, cur));
      else { go(cur - 1); c.timer = setTimeout(() => go(cur), 330); }
    }
    return;
  }
  if (c.scene === 'punch') {
    const last = c.words.findLastIndex(w => w.on);
    c.words.forEach((w, i) => { place(w, (W - w.width) / 2, H * .5 - w.h / 2); w.el.classList.toggle('cut', i < last); });
    return;
  }
  // scatter, whisper: 자리를 미리 정해 두고 그 자리에 나타난다
  const hs = c.rows.map(r => Math.max(...r.map(w => w.h)) * (c.scene === 'scatter' ? .94 : 1.04)), sum = hs.reduce((a, b) => a + b, 0);
  let y = H * .5 - sum / 2; // 한 줄이면 정가운데, 여러 줄이면 좌우로 똑같이 살짝 엇갈린다
  c.rows.forEach((row, ri) => {
    const shift = c.scene === 'scatter' && c.rows.length > 1 ? (((ri + look.hash) % 2 ? 1 : -1) * Math.min(W * .035, (W - rowW(row)) / 2 - W * .04)) : 0;
    let x = (W - rowW(row)) / 2 + shift;
    for (const w of row) { place(w, x, y + (hs[ri] - w.h) * .62, ''); x += w.width + c.gap; }
    y += hs[ri];
  });
}
function clear(instant) {
  if (instant) dropStack(true);
  if (!current) return;
  const was = current, { el, scene, timer } = current; current = null; clearTimeout(timer);
  if (instant) { el.remove(); return; }
  if (scene === 'dir') return leaveDir(was);
  if (scene === 'chat') { stackTimer = setTimeout(dropStack, 3500); return; }
  if (scene === 'flow' || scene === 'whisper' || scene === 'stars') {
    el.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: scene === 'flow' ? 'translateY(-9%)' : 'none', filter: 'blur(10px)' }], { duration: 620, fill: 'forwards', easing: 'ease-out' });
    setTimeout(() => el.remove(), 640); return;
  }
  if (scene === 'punch') { setTimeout(() => el.remove(), 60); return; }
  if (DEEP(scene)) { // 마지막 단어만 스쳐 지나가고 대기 줄은 다음 줄이 이어받는다
    was.all.slice(was.words.length).forEach(w => w.el.remove()); deep(was, was.words.length); setTimeout(() => el.remove(), 320); return;
  }
  // 단어와 아이콘이 제각각 꺼진다
  el.querySelectorAll('.w.on svg,.w.on .t').forEach((n, i) => n.animate([{ opacity: 1 }, { opacity: .32, offset: .45 }, { opacity: 0 }],
    { duration: 170, delay: el.classList.contains('even') ? 0 : ((i * 7 + 3) % 5) * 28, fill: 'forwards', easing: 'linear' }));
  setTimeout(() => el.remove(), 330);
}
let chorus = [], hook = false, hookAmt = 0, kick = 0; const beats = new BeatFinder();
const position = () => !S.clock ? 0 : S.clock.position + (S.clock.playing ? (Date.now() - S.clock.at) / 1000 : 0) + (S.settings.offset || 0);
function enterHook() { // 후렴에 들어가는 순간: 빛의 고리가 한 번 퍼지고 상징 아이콘이 떠오른다
  kick = 1; flare.until = performance.now() + 900; flare.col = null;
  if (REEL() || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  $('wave').animate([{ opacity: .85, transform: 'translate(-50%,-50%) scale(.1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 1300, easing: 'cubic-bezier(.1,.7,.3,1)' });
  burst();
}
// 글자가 떠오르는 데 걸리는 시간만큼 먼저 시작해서, 가수가 부르는 순간에 글자가 보이게 한다 (연출마다 잰 값, 초)
const LEAD = { dir: .2, pop: .24, flow: .27, scatter: .19, stars: .44, chat: .21, punch: .13, whisper: .48, tunnel: .05, roller: .04 };
function tick() {
  const p = position() + (S.settings.fancy === true ? LEAD[look.scene] || .2 : .1);
  const line = S.lines && S.clock ? S.lines.findLast(l => p >= l.start) : null;
  const active = line && p < line.end ? line : null;
  const c0 = S.settings.hook !== false && S.clock && chorus.find(c => p >= c.start - 1.1 && p < c.end + .4), now = !!c0 && p >= c0.start;
  document.body.classList.toggle('pre', !!c0 && !now && p < c0.start); // 후렴 직전에 숨을 죽인다
  if (now !== hook) { hook = now; document.body.classList.toggle('hook', hook); if (hook && p - c0.start < 1.2) enterHook(); }
  if ((current && current.line) !== active) { clear(); if (active) current = build(active); }
  if (current) {
    const n = current.words.filter(w => p + (current.lead || 0) >= w.t).length;
    if (n !== current.shown) {
      const jump = n - current.shown > 3 || n < current.shown;
      current.words.forEach((w, i) => { w.on = i < n; w.el.classList.toggle('still', w.on && (jump || w.el.classList.contains('still'))); w.el.classList.toggle('on', w.on); });
      const was = current.shown; layout(current, !jump); current.shown = n;
      if (!jump) current.words.forEach((w, i) => { if (w.fx && i >= was && i < n) { const c = current; setTimeout(() => firePoint(c, w), DEEP(c.scene) ? 230 : c.scene === 'punch' ? 170 : 220 + Math.min(w.len, 9) * 30); } });
    }
  }
  // 첫 가사 전, 긴 간주, 가사가 없는 곡에서는 앨범 화면을 보여준다
  let intro = false;
  if (S.track && !active) {
    const next = S.lines && S.lines.find(l => l.start > p), prev = line;
    intro = !S.lines || (next ? next.start - p > .7 : true) && (!prev || p - prev.end > 2);
  }
  document.body.classList.toggle('intro', intro); document.body.classList.toggle('idle', !S.track);
}

// ── 앨범 색 ──
const hsl = (h, s, l) => { const f = n => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join()})`;
let hue = [0, .98, .985, .925];
let own = null; // 앨범 표지에서 뽑은 실제 두 색
function setPalette(...v) { own = Array.isArray(v[0]) ? v : null; if (!own) { hue = v; look.bins = null; } tint(); }
const toneOf = c => { const mx = Math.max(...c), k = mx - Math.min(...c); return { k, mx, h: (mx === c[0] ? ((c[1] - c[2]) / (k || 1) + 6) % 6 : mx === c[1] ? (c[2] - c[0]) / k + 2 : (c[0] - c[1]) / k + 4) * 4 }; };
// 정해 둔 색이 지금 표지에 없는 색이면 쓰지 않고 표지의 색을 쓴다
const onCover = ink => !look.bins || look.plan && look.plan.on[0] === 'typed' || ink.some(x => { const { k, h } = toneOf(rgb(x)); let s = 0; for (let i = -2; i <= 2; i++) s += look.bins[(Math.floor(h) + i + 24) % 24]; return k > .1 && s > .1; });
const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255), blend = (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k);
// 조명과 가사는 늘 같은 두 색을 나눠 쓴다. 어두운 색은 글자로 읽히게 밝힌다
const bright = (c, min) => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11; return l >= min ? c : blend(c, [1, 1, 1], (min - l) / (1 - l)); };
function tint() {
  const [h, sat, h2, hg = h] = hue, st = document.documentElement.style;
  target = own ? own.map(c => c.slice()) : [hsl(hg, sat * .72, .56), hsl(h2, sat, .47)];
  const ink = look.scene === 'dir' && DIR.inkOf(look.plan) || look.light; if (ink && (document.body.classList.contains('filmon') || onCover(ink))) target = ink.map(rgb);
  if (S.settings.custom) target = [S.settings.c1, S.settings.c2].map(rgb);
  if (S.settings.two === false) target = [target[0], target[0]];
  const [one, two] = target, white = look.scene === 'chat';
  const text = white ? [1, 1, 1] : bright(look.scene === 'stars' ? two : one, look.scene === 'dir' ? .84 : .78), icon = white ? [1, 1, 1] : bright(look.scene === 'stars' ? one : two, .6);
  const rgba = (c, al) => `rgba(${c.map(v => Math.round(v * 255)).join()},${al})`;
  st.setProperty('--m1', css(bright(one, .42))); st.setProperty('--m2', css(bright(two, .34)));
  st.setProperty('--a', css(text)); st.setProperty('--b', css(icon));
  st.setProperty('--ck', css(bright(one, .74))); st.setProperty('--g1', rgba(text, .45)); st.setProperty('--g2', rgba(text, .22));
}
function palette(img) {
  const c = document.createElement('canvas'); c.width = c.height = 40;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 40, 40);
  const d = g.getImageData(0, 0, 40, 40).data, bins = new Float32Array(24); let sum = 0;
  for (let i = 0; i < d.length; i += 4) {
    const [r, gg, b] = [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), k = mx - mn;
    if (k < .12) continue;
    const h = (mx === r ? ((gg - b) / k + 6) % 6 : mx === gg ? (b - r) / k + 2 : (r - gg) / k + 4) / 6;
    const wt = k * k * mx; bins[Math.floor(h * 24) % 24] += wt; sum += wt;
  }
  // 어두운 표지는 화면에 깔면 그냥 까맣게 보인다. 밝기를 재서 끌어올리고, 거의 검은 표지에는 조명 색을 섞는다
  let sumL = 0; for (let i = 0; i < d.length; i += 4) sumL += (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255; const mean = sumL / (d.length / 4);
  look.gain = Math.max(1, Math.min(2.6, .3 / Math.max(.02, mean))); look.haze = Math.max(0, Math.min(1, (.17 - mean) / .12)); document.documentElement.style.setProperty('--lift', look.gain.toFixed(2));
  if (sum < 12) { look.bins = null; look.colorful = false; const t = [0, 0, 0]; for (let i = 0; i < d.length; i++) if (i % 4 < 3) t[i % 4] += d[i]; const m = Math.max(1, ...t), w = t.map(v => v / m); return setPalette(blend([1, 1, 1], w, .5).map(v => v * .93), blend([1, 1, 1], w, .8).map(v => v * .62)); } // 흑백 표지는 흰색과 은색으로
  look.bins = bins.map(v => v / sum); const soft = bins.map((v, i) => v + .6 * (bins[(i + 1) % 24] + bins[(i + 23) % 24])), top = soft.indexOf(Math.max(...soft)); let second = -1;
  look.colorful = [...bins].filter(v => v > Math.max(...bins) * .15).length >= 6;
  soft.forEach((v, i) => { const dist = Math.min(Math.abs(i - top), 24 - Math.abs(i - top)); if (dist >= 3 && v > soft[top] * .22 && (second < 0 || v > soft[second])) second = i; });
  // 그 색을 띤 점들의 실제 색을 평균 낸다. 어두운 색은 밝히되 색감은 그대로 둔다
  const real = n => { let t = [0, 0, 0], ws = 0; for (let i = 0; i < d.length; i += 4) { const c = [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], { k, mx, h } = toneOf(c), q = Math.abs(Math.floor(h) % 24 - n); if (k < .12 || Math.min(q, 24 - q) > 1) continue; const w = (k * k * mx) ** 1.5; ws += w; t = t.map((v, j) => v + c[j] * w); } const m = Math.max(.001, ...t) / (ws || 1); return t.map(v => v / (ws || 1) / m * Math.max(m, .92)); };
  const one = real(top); setPalette(one, second < 0 ? one.map(v => v * .62) : real(second));
}

// ── 앨범 효과 ──
let artImg = null, fxNext = 0;
const fx = $('fx'), F = fx.getContext('2d'); fx.width = 960; fx.height = 600;
let sampled = {};
function sample(img, w, h) { // 표지를 작은 격자로 줄여 색을 읽는다
  if (sampled.src === img.src && sampled.w === w) return sampled.d;
  const c = document.createElement('canvas'), side = Math.min(img.naturalWidth, img.naturalHeight); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2 + side * .1875, side, side * .625, 0, 0, w, h);
  sampled = { src: img.src, w, d: g.getImageData(0, 0, w, h).data }; return sampled.d;
}
function drawFx(now) {
  const W = 960, H = 600, img = artImg, kind = look.art;
  if (kind === 'drift' || !img) { F.clearRect(0, 0, W, H); return; }
  const iw = img.naturalWidth, ih = img.naturalHeight, side = Math.min(iw, ih), sx = (iw - side) / 2, sy = (ih - side) / 2;
  if (kind === 'glitch') { // 색이 뒤집힌 조각이 순간적으로 끼어든다
    if (now < fxNext) return;
    F.globalCompositeOperation = 'source-over'; F.filter = 'none'; F.clearRect(0, 0, W, H);
    const calm = Math.random() < .42 - level * .3; fxNext = now + (calm ? 260 + Math.random() * 420 : 55 + Math.random() * 90);
    if (calm) return;
    if (Math.random() < .3) { F.globalCompositeOperation = 'lighter'; F.filter = `hue-rotate(${60 + Math.random() * 240}deg) saturate(2.2)`; const o = Math.random() * 260 - 130; F.globalAlpha = .75; F.drawImage(img, sx, sy, side, side, 126 + o, -54, 708, 708); F.globalAlpha = 1; }
    for (let i = 0, n = 3 + Math.random() * 8; i < n; i++) {
      const y = Math.random() * H, h = 8 + Math.random() * 70, x = 126 + Math.random() * 500, w = 60 + Math.random() * 420;
      F.globalCompositeOperation = Math.random() < .5 ? 'source-over' : 'lighter'; F.filter = `hue-rotate(${Math.random() * 360}deg) saturate(2.4) contrast(1.3)`;
      const ry = Math.max(0, Math.min(1, (y + 54) / 708)), rh = Math.min(h / 708, 1 - ry); if (rh <= 0) continue;
      F.drawImage(img, sx + side * (x - 126) / 708, sy + side * ry, side * Math.min(w / 708, 1 - (x - 126) / 708), side * rh, x + Math.random() * 240 - 120, y, w, h);
    }
    return;
  }
  if (kind === 'aura') { // 번진 표지 위로 불티가 날린다
    if (now < fxNext) return; fxNext = now + 33; F.globalCompositeOperation = 'source-over'; F.filter = 'none'; F.globalAlpha = 1; F.clearRect(0, 0, W, H); F.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const a = Math.sin(i * 91.7) * 43758.5, b = a - Math.floor(a), life = (phase * (.09 + b * .1) + b * 7 + i * .37) % 1, ang = i * 2.4, d = 40 + life * 620;
      const x = W / 2 + Math.cos(ang) * d, y = H * .5 + Math.sin(ang) * d * .7, len = 2 + life * (9 + level * 26);
      F.globalAlpha = Math.sin(life * Math.PI) * (.25 + b * .6); F.strokeStyle = '#fff'; F.lineWidth = .8 + life * 1.5;
      F.beginPath(); F.moveTo(x, y); F.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len * .7); F.stroke();
    }
    F.globalAlpha = 1; return;
  }
  if (kind === 'code') { // 표지를 코드 글자로 다시 쓴다
    if (now < fxNext) return; fxNext = now + 110;
    const C = 128, R = 50, d = sample(img, C, R), cw = W / C, ch = H / R, set = ' .:-=/\\_+;*<>#%@';
    F.globalCompositeOperation = 'source-over'; F.filter = 'none'; F.globalAlpha = 1; F.fillStyle = '#000'; F.fillRect(0, 0, W, H);
    F.font = `600 ${ch * .98}px Consolas,"DejaVu Sans Mono",monospace`; F.textBaseline = 'top';
    for (let y = 0; y < R; y++) {
      const slip = Math.sin(y * 1.7 + Math.floor(phase * 2.5) * 2.1) > .9 - level * .12 ? 3 : 0;
      for (let x = 0; x < C; x++) {
        const k = (y * C + (x + slip) % C) * 4, l = (d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255;
        const e = k + 4 < d.length ? (d[k + 5] - d[k + 1]) / 255 : 0, i = Math.min(set.length - 1, Math.floor(Math.pow(l, .75) * set.length + Math.sin(x * 3.1 + y * 7.7 + Math.floor(phase * 1.5)) * .9));
        if (i < 1) continue;
        F.fillStyle = `rgb(${Math.min(255, d[k] * 1.35 + 14)},${Math.min(255, d[k + 1] * 1.35 + 14)},${Math.min(255, d[k + 2] * 1.35 + 14)})`;
        F.fillText(e > .07 ? '/' : e < -.07 ? '\\' : set[i], x * cw, y * ch);
      }
    }
    return;
  }
  if (now < fxNext) return; fxNext = now + 33;
  F.globalCompositeOperation = 'source-over'; F.filter = 'none'; F.globalAlpha = 1; F.fillStyle = '#000'; F.fillRect(0, 0, W, H);
  if (kind === 'mirror') { // 만화경
    for (let i = 0; i < 12; i++) {
      F.save(); F.translate(W / 2, H / 2); F.rotate((i + i % 2) * Math.PI / 6 + phase * .05); if (i % 2) F.scale(1, -1);
      F.beginPath(); F.moveTo(0, 0); F.arc(0, 0, 620, -.01, Math.PI / 6 + .01); F.closePath(); F.clip();
      const z = 1.15 + .12 * Math.sin(phase * .4) + level * .08; F.rotate(Math.sin(phase * .2) * .28); F.drawImage(img, sx, sy, side, side, -260 * z, -260 * z, 900 * z, 900 * z); F.restore();
    }
  } else if (kind === 'dots') { // 하프톤 점
    const px = sample(img, 80, 50);
    for (let y = 0; y < 50; y++) for (let x = 0; x < 80; x++) {
      const k = (y * 80 + x) * 4, l = (px[k] * .3 + px[k + 1] * .59 + px[k + 2] * .11) / 255;
      const p = .75 + .35 * Math.sin(phase * 2.2 - Math.hypot(x - 40, y - 25) * .28) + level * .25, rad = 1 + 6.4 * Math.sqrt(l) * p;
      F.fillStyle = `rgb(${Math.min(255, px[k] * 1.15)},${Math.min(255, px[k + 1] * 1.15)},${Math.min(255, px[k + 2] * 1.15)})`; F.beginPath(); F.arc(x * 12 + 6, y * 12 + 6, Math.min(rad, 8), 0, 6.3); F.fill();
    }
  } else { // 물결
    for (let y = 0; y < H; y += 5) {
      const o = Math.sin(y * .017 + phase * 1.6) * (26 + level * 40) + Math.sin(y * .05 - phase * 2.3) * 9;
      F.drawImage(img, sx, sy + side * (.1875 + .625 * y / H), side, side * .625 * 5 / H + 1, -60 + o, y, W + 120, 6);
    }
  }
}

// ── 테두리 조명 ──
const canvas = $('ring');
canvas.addEventListener('webglcontextlost', () => { canvas.style.display = 'none'; document.body.classList.add('nogl'); });
const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
let U;
if (!gl || gl.isContextLost()) { canvas.style.display = 'none'; document.body.classList.add('nogl'); }
if (gl) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;
uniform vec2 r,k2;uniform float t,l,n,hk;uniform vec3 a,b;
void main(){
  float u=min(r.x,r.y); vec2 q=gl_FragCoord.xy-r*.5, h=r*.5, k=vec2(u*.03);
  // 화면 모양(둥근 모서리)과, 모서리에서도 꺾이지 않는 부드러운 거리
  vec2 d=abs(q)-h+k; float shape=length(max(d,0.))+min(max(d.x,d.y),0.)-k.x;
  vec2 z=max(h-abs(q),vec2(.5)), zi=u*.05/z; zi*=zi; float edge=u*.05/pow(dot(zi*zi,vec2(1.)),.25);
  edge=mix(max(-shape,0.),edge,smoothstep(0.,u*.06,-shape));
  // 테두리를 한 바퀴 0~1로 편 좌표. 각도를 쓰므로 이음매가 없다
  float s=atan(q.y/h.y,q.x/h.x)/6.28318+.5;
  // 0 긴 한 줄기, 1 마주 도는 두 줄기, 2 숨 쉬는 전체 테두리, 3 반대로 도는 줄기
  float f=fract(s-t*.13), seg;
  if(n>.5&&n<1.5) f=fract(s*2.-t*.18); else if(n>2.5) f=fract(-s-t*.13);
  seg=smoothstep(0.,.36,f)*(1.-smoothstep(.5,.86,f));
  if(n>1.5&&n<2.5) seg=.3+.7*(.5+.5*sin(s*12.566-t*1.3))*(.75+.25*sin(t*.9));
  if(n>3.5) seg=.8;
  seg=max(seg,hk*(.72+.28*sin(s*6.28318-t*2.2)));
  // 두께가 물결치고 끝으로 갈수록 가늘어진다
  float wave=.5+.5*sin(s*31.416+t*1.9)*sin(s*18.85-t*1.3);
  float w=u*(.0016+seg*(.0052+.0065*wave+.009*l))*k2.x*(1.+hk*.65), x=edge/w, sp=k2.y+.01;
  // 하얗게 달아오른 심, 색이 진한 띠, 멀리 번지는 빛을 따로 쌓는다
  float core=exp(-x*x*2.6), body=exp(-pow(x,1.35)*.62), halo=exp(-edge/(u*.034*sp))*.3*k2.y, air=exp(-edge/(u*(.15+.1*hk)*sp))*(.07+.06*hk*(.5+.5*l))*k2.y;
  float m=smoothstep(0.,.16,seg)*(.93*body+halo*(.7+.6*l)+air)*(.82+.18*l)+.05*k2.y*exp(-edge/(u*.03));
  vec3 c=mix(b,a,smoothstep(.1,.8,seg)); c=mix(c,vec3(1.),core*seg*.5);
  // 어두운 곳에 띠가 생기지 않게 아주 약한 잡음을 섞는다
  m+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012*step(.004,m);
  m=clamp(m,0.,1.); m*=1.-smoothstep(-1.,1.,shape);
  gl_FragColor=vec4(min(c,1.)*m,m);
}`));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  U = Object.fromEntries(['r', 't', 'l', 'a', 'b', 'n', 'k2', 'hk'].map(n => [n, gl.getUniformLocation(pr, n)]));
}
// 가벼운 모드: 켜 두었거나, 자동일 때 화면이 4초 넘게 버벅이면 흐림 효과를 걷어낸다
let lite = false, slow = false, frames = 0, since = 0, bad = 0;
function setLite() {
  const v = S.settings.lite === 'on' || S.settings.lite !== 'off' && slow; if (v === lite) return;
  lite = v; document.body.classList.toggle('lite', lite); if (lite) $('art').style.setProperty('--z', 1.04); resize();
}
function pace(now, playing) {
  if (now - since > 3000 || !playing) { since = now; frames = 0; bad = 0; return; } // 숨겨졌거나 멈춘 동안은 세지 않는다
  frames++; if (now - since < 1000) return;
  const fps = frames * 1000 / (now - since); since = now; frames = 0; bad = fps < 40 ? bad + 1 : 0;
  if (bad >= 4 && !slow && S.settings.lite === 'auto') { slow = true; setLite(); }
}
let odd = false;
function resize() {
  MO.size(lite);
  const k = Math.min(devicePixelRatio, (lite ? 640 : 1280) / innerWidth);
  canvas.width = Math.round(innerWidth * k); canvas.height = Math.round(innerHeight * k); if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  document.documentElement.style.setProperty('--u', Math.min(innerHeight, innerWidth * .625) / 100 + 'px');
  clear(true);
}
const calmer = matchMedia('(prefers-reduced-motion:reduce)'); let lastHit = 0, ambT = 0, analyser, bins, avg = 0, lastT = 0, lastDraw = 0;
async function startBeat() { // 윈도우에서 나는 소리의 저음 크기만 읽는다
  const st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
  st.getVideoTracks().forEach(t => t.stop());
  const ac = new AudioContext(); await ac.resume(); analyser = ac.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = .5;
  bins = new Uint8Array(analyser.frequencyBinCount); ac.createMediaStreamSource(st).connect(analyser);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (now - lastDraw < 15) return; lastDraw = now;
  const dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  tick();
  const playing = !!(S.clock && S.clock.playing && S.track); pace(now, playing); odd = !odd;
  let v = .3 + .2 * Math.sin(now / 900);
  if (S.settings.motion === 'still') v = .35;
  else if (analyser && S.settings.motion === 'music') {
    analyser.getByteFrequencyData(bins); let s = 0; for (let i = 1; i < 6; i++) s += bins[i]; s /= 5 * 255;
    avg += (s - avg) * .02; v = Math.max(0, Math.min(1, .25 + (s - avg) * 4)); if (s < .01) v = .3;
  }
  if (analyser && playing && S.settings.beat !== false && S.settings.motion !== 'still') {
    if (S.settings.motion !== 'music') analyser.getByteFrequencyData(bins);
    const b = beats.feed((bins[1] + bins[2] + bins[3]) / 765, now); if (b) kick = Math.max(kick, b);
  }
  kick *= Math.exp(-dt * 7.5); if (kick < .004) kick = 0;
  hookAmt += ((hook ? 1 : 0) - hookAmt) * Math.min(1, dt * (hook ? 6 : 2));
  // 박자마다 가사, 앨범 카드, 배경이 같이 튄다. 후렴에서는 더 크게
  const hit = calmer.matches ? 0 : kick * (hook ? 1.6 : 1);
  if (hit !== lastHit) { lastHit = hit; $('stage').style.scale = 1 + hit * .028; $('card').style.scale = 1 + hit * .045; $('clock').style.scale = 1 + hit * .012; }
  level += (v - level) * (v > level ? .5 : .1);
  if (S.settings.motion !== 'still') phase += dt * (1 + level * .8);
  document.body.classList.toggle('paused', !playing);
  moveVideo(now, hit);
  if (playing && !lite) $('art').style.setProperty('--z', (1.035 + .035 * Math.sin(now / 7000) + (S.settings.motion === 'music' ? level * .012 : 0) + hit * .02 + hookAmt * .05).toFixed(4));
  if (now - ambT > 90) { ambT = now; for (const e of [$('amb'), $('card'), $('cine'), $('tv'), $('opener')]) { e.style.setProperty('--ga', css(colors[0])); e.style.setProperty('--gb', css(colors[1])); e.style.setProperty('--lv', level.toFixed(2)); }
    const len = S.track && S.track.duration || 0, at = position() - (S.settings.offset || 0); $('bar').style.opacity = len ? 1 : 0; $('bar').firstChild.style.transform = `scaleX(${len ? Math.max(0, Math.min(1, at / len)) : 0})`; }
  colors = colors.map((c, i) => c.map((x, j) => x + ((now < flare.until && flare.col && !S.settings.custom ? flare.col : target)[i][j] - x) * Math.min(1, dt * (now < flare.until ? 9 : 2.5))));
  const show = S.settings.glow && (playing || !S.track && S.settings.mode === 'screen'); canvas.style.opacity = show ? 1 : 0; document.body.classList.toggle('lit', show);
  if (playing && !(lite && odd) && S.settings.mode === 'screen' && (document.body.classList.contains('intro') || look.backdrop && document.body.classList.contains('fxbg'))) drawFx(now);
  if (document.body.classList.contains('motion') && document.body.classList.contains('has-art') && !(lite && odd) && (!/\b(tv|filmon)\b/.test(document.body.className) || document.body.classList.contains('cut'))) MO.draw(now, { play: playing && S.settings.motion !== 'still' && !calmer.matches, lv: level, hit, hk: hookAmt, dim: !document.body.classList.contains('intro'), c: colors, gain: look.gain || 1, haze: look.haze || 0 });
  DUST.draw(now, playing && !lite && !calmer.matches && S.settings.mode === 'screen', level, hit);
  if (gl && show && !(lite && odd)) { gl.uniform2f(U.r, canvas.width, canvas.height); gl.uniform1f(U.t, phase); gl.uniform1f(U.l, Math.min(1.35, level * (chorus.length && !hook ? .85 : 1) + kick * .45)); gl.uniform1f(U.hk, hookAmt); gl.uniform1f(U.n, S.settings.motion === 'still' ? 4 : REEL() && look.pattern === 2 ? 0 : look.pattern); gl.uniform2f(U.k2, S.settings.thick, S.settings.spread); gl.uniform3fv(U.a, colors[0]); gl.uniform3fv(U.b, colors[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
}

// ── 영상 ──
let tube = null, tubeAt = null, tubeOn = null, tubeTimer, filmT = 0;
const songAt = () => Math.max(0, position() - (S.settings.offset || 0));
let tubeWait = 0, tubeCc = 0, tubeQ = '', tubeT = 0, tubeRate = 1;
let stall = 0; const hideTube = () => { document.body.classList.add('cut'); };
const HD = /^(hd|highres)/, tubeNow = () => tubeAt + (tubeOn ? (performance.now() - tubeT) / 1000 * tubeRate : 0);
function dropTube() { clearTimeout(tubeTimer); clearTimeout(tubeWait); clearTimeout(stall); tubeWait = 0; tube = tubeAt = tubeOn = null; document.body.classList.remove('cut', 'ownsub'); tubeQ = ''; tubeRate = 1; $('tube').replaceChildren(); $('opener').replaceChildren(); document.body.classList.remove('opening'); if (document.body.classList.contains('tv')) { document.body.classList.remove('tv', 'wide'); clear(true); applyLook(); } }
function showVideo() {
  const v = S.settings.mode === 'screen' ? S.video : null, film = $('film'); dropTube();
  document.body.classList.remove('filmon'); tint(); film.removeAttribute('src'); film.load(); dropShots();
  if (!v) return;
  filmName = (v.name || (S.track ? S.track.title : '')).replace(/\s*[([].*$/, '').trim();
  if (v.type === 'file') { film.src = v.url; return; }
  if (v.type === 'photos') { startShots(v.urls); return; }
  // 유튜브는 공식 플레이어를 가리지 않고 그대로 보여 준다. 가사는 그 아래에 놓인다
  const f = document.createElement('iframe'), loop = v.kind === 'scene'; cutI = 0; cutT = 0;
  f.allow = 'autoplay; encrypted-media'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = 'YouTube';
  f.src = `https://www.youtube-nocookie.com/embed/${v.id}?` + new URLSearchParams({ autoplay: 1, mute: 1, controls: 0, iv_load_policy: 3, fs: 0, disablekb: 1, playsinline: 1, rel: 0, enablejsapi: 1, ...(loop ? { loop: 1, playlist: v.id, ...(v.cuts ? { start: Math.floor(v.cuts[0][0]) } : {}) } : { start: Math.floor(songAt() + (v.own || 0)) }) });
  // 유튜브는 창 크기에 맞춰 화질을 고른다. 크게 만들어 놓고 줄여 보여 주면 더 선명한 화질이 온다
  const k = lite ? 1 : Math.max(1, Math.min(2, 2560 / (innerWidth * devicePixelRatio))); f.style.cssText = `width:${k * 100}%;height:${k * 100}%;transform:scale(${1 / k});transform-origin:0 0`;
  f.onload = () => { const hi = setInterval(() => { if (tube !== f || tubeAt !== null) clearInterval(hi); else tell(f, { event: 'listening', id: 1 }); }, 400); };
  tubeCc = 20; tube = f; $('tube').append(f); tubeTimer = setTimeout(() => { if (tube === f && tubeAt === null) dropTube(); }, 15000);
}
const tell = (f, m) => f.contentWindow && f.contentWindow.postMessage(JSON.stringify(m), 'https://www.youtube-nocookie.com');
const order = (func, ...args) => tube && tell(tube, { event: 'command', func, args });
addEventListener('message', e => {
  if (!tube || e.origin !== 'https://www.youtube-nocookie.com' || e.source !== tube.contentWindow) return;
  let m; try { m = JSON.parse(e.data); } catch { return; }
  if (m.event === 'onError' || m.info && m.info.videoData && m.info.videoData.errorCode) return dropTube(); // 밖에서 못 트는 영상이면 앨범 화면으로 돌아간다
  if (m.info && typeof m.info.currentTime === 'number') { tubeAt = m.info.currentTime; tubeT = performance.now(); nextCut(); }
  if (m.info && m.info.playerState !== undefined && document.body.classList.contains('tv') && !S.video.cuts && S.clock && S.clock.playing) { // 영상이 끊기면 유튜브 제목이 뜨므로 다시 흐를 때까지 커버로 가린다
    clearTimeout(stall); if (m.info.playerState !== 1) hideTube(); else if (document.body.classList.contains('cut')) stall = setTimeout(() => document.body.classList.remove('cut'), 3400);
  }
  if (m.info && m.info.playbackQuality) tubeQ = m.info.playbackQuality;
  if (m.info && m.info.playerState === 1 && !tubeWait) {
    const mv = S.video.kind === 'mv'; if (mv) { filmT = performance.now(); order('seekTo', songAt() + (S.video.own || 0) + .4, true); } // 열기 전에 노래 위치부터 맞춘다
    const f = tube, since = performance.now(), open = () => { // 재생 직후 잠깐 뜨는 제목과 버튼이 사라지고 화질이 올라온 뒤에 연다
    if (tube !== f) return; if (!HD.test(tubeQ) && performance.now() - since < (mv ? 7000 : 5500)) { tubeWait = setTimeout(open, 300); return; }
    document.body.classList.toggle('ownsub', S.video.own != null); document.body.classList.add('tv'); setWide(); order('unloadModule', 'captions'); clear(true); applyLook(); openVideo($('tv')); }; tubeWait = setTimeout(open, mv ? 3600 : 1700); }
});
$('film').addEventListener('playing', () => { if (document.body.classList.contains('filmon')) return; document.body.classList.add('filmon'); tint(); openVideo($('film')); });
$('film').addEventListener('error', () => document.body.classList.remove('filmon'));
// 대표 인물이 나오는 구간만 골라 이어 튼다. 다른 사람이 나오기 직전에 다음 구간으로 건너뛴다
let cutI = 0, cutT = 0;
const CUT_LEAD = 3.6; // 건너뛴 직후에는 유튜브 제목이 뜨므로 조금 앞에서 시작하고, 구간에 닿을 때까지 앨범 커버로 가린다
function nextCut() {
  const c = S.video && S.video.cuts; if (!c) return;
  const [a, b] = c[cutI % c.length], hid = document.body.classList;
  if (performance.now() - cutT > 1200 && tubeAt >= a - CUT_LEAD - 1.5 && tubeAt < b - .5) { hid.toggle('cut', tubeAt < Math.max(a, CUT_LEAD)); return; }
  if (performance.now() - cutT < 1500) return;
  if (tubeAt >= b - .5 && tubeAt < b + 3) cutI++; // 끝까지 봤으면 다음 구간, 엉뚱한 곳이면 제자리로
  cutT = performance.now(); hid.add('cut');
  tubeCc = 20; const to = Math.max(0, c[cutI % c.length][0] - CUT_LEAD), f = tube; cutT += 4000;
  Promise.allSettled($('tv').getAnimations().map(x => x.finished)).then(() => requestAnimationFrame(() => setTimeout(() => { if (tube !== f) return; cutT = performance.now(); order('seekTo', to, true); }, 150))); // 완전히 가려진 뒤에 건너뛴다
}
// 사진과 짤: 몇 초마다 다음 장으로 넘어가며 천천히 다가간다. 세로 사진은 자르지 않고 뒤를 흐리게 채운다
let shotTimer = 0, shotRun = 0;
function dropShots() { clearTimeout(shotTimer); shotRun++; $('shots').replaceChildren(); $('shots').classList.remove('on'); }
function startShots(urls) {
  const box = $('shots'), run = shotRun; let i = 0, bad = 0;
  const next = () => {
    if (run !== shotRun || bad >= urls.length) return;
    const url = urls[i++ % urls.length], img = new Image(); img.alt = '';
    img.onerror = () => { bad++; next(); };
    img.onload = () => {
      if (run !== shotRun) return; bad = 0;
      const d = document.createElement('div'), old = [...box.children], from = i % 2 ? [1.04, 1.16] : [1.16, 1.04];
      if (img.naturalWidth / img.naturalHeight < innerWidth / innerHeight * .72) { d.className = 'tall'; d.append(img.cloneNode()); }
      d.append(img); box.append(d);
      if (!lite && !calmer.matches) {
        img.animate([{ transform: `scale(${from[0]})` }, { transform: `scale(${from[1]})` }], { duration: 6000, fill: 'forwards' });
        if (old.length) d.animate([[{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], [{ clipPath: 'inset(50% 0)' }, { clipPath: 'inset(0)' }], [{ opacity: 0, transform: 'scale(1.25)' }, { opacity: 1, transform: 'none' }]][i % 3], { duration: 420, easing: 'cubic-bezier(.7,0,.2,1)' });
      }
      setTimeout(() => old.forEach(o => o.remove()), 450); kick = 1;
      if (!box.classList.contains('on')) { box.classList.add('on'); document.body.classList.add('filmon'); tint(); openVideo(box); }
      shotTimer = setTimeout(next, 4200);
    };
    img.src = url;
  };
  next();
}
// 등장: 이름이 한 글자씩 꽂히고, 빛줄기가 그어진 뒤 위아래로 갈라지며 영상이 열린다
let filmName = '';
function openVideo(el) {
  const box = $('opener'), name = filmName; box.replaceChildren(); $('marq').childNodes.forEach(b => { b.textContent = (name + '   ').repeat(Math.max(3, Math.ceil(36 / (name.length + 3)))); });
  if (lite || calmer.matches || !name) return;
  document.body.classList.add('opening');
  const ms = OPENERS[pickOpener(name, look.hash || 0)](box, el, name), mine = box.firstChild;
  setTimeout(() => { if (mine.isConnected) { box.replaceChildren(); document.body.classList.remove('opening'); } kick = 1; }, ms);
}
// 카메라: 천천히 좌우로 돌고, 비트에 살짝 다가온다. 뒤의 글자는 반대로 움직여 깊이가 생긴다
const cam = { x: 0, y: 0 };
function moveVideo(now, hit) {
  const b = document.body.classList;
  if (b.contains('tv')) {
    const still = b.contains('wide') || lite || calmer.matches, k = hook ? 1.5 : 1, ry = still ? 0 : Math.sin(now / 3100) * 5 * k, rx = still ? 0 : Math.sin(now / 4300 + 1) * 2.2 * k;
    cam.x += (rx - cam.x) * .06; cam.y += (ry - cam.y) * .06;
    $('tv').style.transform = `translateX(-50%) perspective(${innerWidth}px) rotateX(${cam.x.toFixed(3)}deg) rotateY(${cam.y.toFixed(3)}deg) scale(${(1 + (still ? 0 : hit * .022 + hookAmt * .012)).toFixed(4)})`;
    $('marq').style.transform = `translateX(${(cam.y * -.7).toFixed(2)}vw)`; $('cine').style.setProperty('--hit', hit.toFixed(2)); $('tv').style.setProperty('--hit', hit.toFixed(2));
  } else if (b.contains('filmon') && !lite && !calmer.matches) $('film').style.transform = `scale(${(1.03 + Math.sin(now / 5200) * .02 + hit * .025 + hookAmt * .03).toFixed(4)}) rotate(${(Math.sin(now / 6100) * .35).toFixed(3)}deg)`;
}
function setWide() { // 전주, 간주, 가사 없는 곡에서는 영상을 화면 전체로
  const p = position(), L = S.lines || [], next = L.find(l => l.start > p), prev = L.findLast(l => l.start <= p), was = document.body.classList.contains('wide');
  const near = next && next.start - p < 2 || prev && p < prev.end + 1 || prev && next && next.start - prev.end < 8;
  const on = !!tube && document.body.classList.contains('tv') && (S.settings.wide === 'full' || !near);
  if (on !== was) document.body.classList.toggle('wide', on);
}
setInterval(() => { // 노래와 영상의 재생, 멈춤, 위치를 맞춘다
  const on = !!(S.clock && S.clock.playing && S.track && S.settings.shown !== false), film = $('film'), at = songAt();
  if (film.src) {
    const len = S.track && S.track.duration || 0, whole = len && Math.abs(film.duration - len) < Math.max(25, len * .2); // 노래와 길이가 비슷하면 뮤비로 보고 위치를 맞춘다
    if (whole && Math.abs(film.currentTime - at) > .5 && at < film.duration) film.currentTime = at;
    if (on && film.paused) film.play().catch(() => {}); else if (!on && !film.paused) film.pause();
  }
  setWide();
  if (tube && tubeAt !== null) {
    if (tubeCc-- > 0) order('unloadModule', 'captions'); // 자막은 늦게 켜지기도 해서 몇 번 끈다
    if (on !== tubeOn) { tubeOn = on; order(on ? 'playVideo' : 'pauseVideo'); }
    if (on && S.video.kind === 'mv' && performance.now() - filmT > 5000) { // 가사가 들어 있는 영상은 속도를 잠깐 바꿔 가며 노래에 바짝 붙인다
      const own = S.video.own, off = tubeNow() - at - (own || 0);
      if (Math.abs(off) > (own != null ? 2.5 : 6)) { filmT = performance.now(); if (document.body.classList.contains('tv')) { hideTube(); clearTimeout(stall); stall = setTimeout(() => document.body.classList.remove('cut'), 4200); } order('seekTo', at + (own || 0) + .3, true); tubeRate = 1; order('setPlaybackRate', 1); }
      else if (own != null) { const rate = off > .22 ? .75 : off < -.22 ? 1.25 : Math.abs(off) < .1 || tubeRate > 1 === off > 0 ? 1 : tubeRate; if (rate !== tubeRate) { tubeRate = rate; order('setPlaybackRate', rate); } }
    }
  }
}, 700);

// ── 연결 ──
let hintTimer, toastTimer;
const flash = (el, ms, old) => { clearTimeout(old); el.classList.add('show'); return setTimeout(() => el.classList.remove('show'), ms); };
// 표지를 화면에 깐다. 그림이 없거나 깨졌으면 조명 색이 흐르는 배경이 대신 깔린다
function noCover() { artImg = null; look.gain = 1; look.haze = 0; document.body.classList.remove('has-art'); setPalette((look.hash % 24 + .5) / 24, .85, ((look.hash >>> 5) % 24 + .5) / 24); }
function useCover(t, url, big) {
      const img = new Image(); img.onerror = () => { if (S.track === t && !document.body.classList.contains('has-art')) noCover(); };
      img.onload = () => { if (S.track === t) { palette(img); document.body.classList.add('has-art'); applyLook(); artImg = img; fxNext = 0; const same = MO.key === look.hash; MO.key = look.hash; if (!same || !MO.big) { MO.big = false; MO.set(img, look.hash, same); } if (big) MO.big = true; document.querySelectorAll('#art img,#card img').forEach(i => { i.src = url; });
        if (S.settings.card !== 'off' && S.settings.mode === 'screen') { $('card').firstChild.animate([{ transform: 'perspective(90vh) rotateY(-38deg) scale(.55)', opacity: 0, filter: 'blur(14px)' }, { transform: 'none', opacity: 1, filter: 'none' }], { duration: 950, easing: 'cubic-bezier(.16,1,.3,1)' }); return; }
        // 작은 표지 카드로 시작해 화면으로 펼쳐진다
        $('art').animate([{ transform: 'scale(.3)', clipPath: 'inset(0 21% round 6%)', filter: 'blur(0)' }, { transform: 'scale(.31)', clipPath: 'inset(0 21% round 6%)', filter: 'blur(0)', offset: .55, easing: 'cubic-bezier(.5,0,.1,1)' }, { transform: 'scale(.7)', filter: 'blur(14px)', offset: .75 }, { transform: 'none', clipPath: 'inset(0 0 round 0%)', filter: 'blur(0)' }], { duration: 2100 }); } };
      img.src = url;
}
addEventListener('motionback', () => { MO.size(lite); if (artImg) { MO.key = look.hash; MO.big = false; MO.set(bigImg && bigImg.k === look.hash ? bigImg.im : artImg, look.hash); } applyLook(); });
let bigImg = null;
const on = {
  track(t) {
    if (t && (!S.track || S.track.title !== t.title || S.track.artist !== t.artist)) S.take = (S.take ?? Math.floor(Math.random() * 2)) + 1;
    S.track = t; clear(); S.lines = null; dropStack(); applyLook(); $('title').textContent = t ? t.title : ''; $('artist').textContent = t ? t.artist : '';
    if (!t) S.clock = null;
    if (t && t.thumb) useCover(t, 'data:image/*;base64,' + t.thumb); else noCover();
  },
  cover(c) { // 같은 표지의 더 선명한 그림이 오면 바꿔 끼운다. 음악 앱이 표지를 안 줬으면 이 그림을 표지로 쓴다
    if (!S.track || c.key !== S.track.key) return; if (!artImg) { MO.big = false; useCover(S.track, c.urls[0], true); return; } let i = 0;
    const next = () => { if (i >= c.urls.length) return; const im = new Image(); im.onerror = next; im.onload = () => { if (!S.track || c.key !== S.track.key || MO.big) return; if (!MO.alike(artImg, im)) return next(); MO.big = true; bigImg = { k: look.hash, im }; MO.set(im, look.hash, true); }; im.src = c.urls[i++]; }; next();
  },
  lyrics(l) { S.lines = l; chorus = findChorus(l, S.track ? S.track.title : ''); clear(); applyLook(); },
  clock(c) { S.clock = c; },
  settings(s) {
    if (s.mode === 'wallpaper') s = { ...s, mode: 'screen', wallpaper: true }; // 배경 모드도 화면 모습은 전체 화면과 같다
    document.body.classList.toggle('wallpaper', !!s.wallpaper);
    const redo = ['bg', 'art', 'two', 'custom', 'c1', 'c2'].some(k => s[k] !== S.settings[k]);
    const mode = s.mode !== S.settings.mode || !document.body.classList.contains(s.mode), rebuild = mode || s.size !== S.settings.size || s.fancy !== S.settings.fancy || s.icons !== S.settings.icons || s.point !== S.settings.point || s.hook !== S.settings.hook || s.reel !== S.settings.reel || s.scene !== S.settings.scene;
    S.settings = s; setLite(); document.body.classList.toggle('side', s.side !== false); document.body.classList.toggle('pinned', !!s.pinned); document.body.classList.toggle('reel', s.reel !== false); document.body.classList.toggle('screen', s.mode === 'screen'); document.body.classList.toggle('overlay', s.mode !== 'screen');
    document.documentElement.style.setProperty('--s', s.size); document.documentElement.style.setProperty('--y', (s.mode === 'screen' ? s.y : s.yo) || 0); document.body.classList.toggle('cards', s.card !== 'off'); document.body.classList.toggle('cardtop', s.card === 'always'); document.body.classList.toggle('noclock', s.clock === false || s.y > 11); if (rebuild) { clear(true); applyLook(); } else if (redo) { fxNext = 0; applyLook(); }
    wall();
    document.body.classList.toggle('full', s.wide !== 'auto' && s.mode === 'screen');
    document.body.classList.toggle('calm', s.fancy !== true); document.body.classList.toggle('nowords', s.words === false);
    if (mode) showVideo();
    if (mode && s.mode === 'screen' && !s.wallpaper) hintTimer = flash($('hint'), 4000, hintTimer);
  },
  state(s) { S.state = s; wall(); },
  video(v) { S.video = v; showVideo(); },
  toast(m) { $('toast').textContent = m; toastTimer = flash($('toast'), 1600, toastTimer); },
};
const TIPS = { prev: ['Previous', '이전 곡'], play: ['Play / Pause', '재생 / 일시정지'], next: ['Next', '다음 곡'], art: ['Cover style', '앨범 스타일 바꾸기'], scene: ['Lyric style', '가사 연출 바꾸기'], quieter: ['Volume down', '소리 작게'], louder: ['Volume up', '소리 크게'], pin: ['Save this look', '이 곡의 모습 고정'], settings: ['Settings', '설정'], exit: ['Back to desktop', '바탕화면으로'] };
function wall() {
  const d = new Date(), ko = S.settings.lang === 'ko';
  $('date').textContent = ko ? d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }) : d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).replace(',', '');
  $('idle').children[0].textContent = ko ? '노래를 틀어 주세요' : 'Play any song';
  $('idle').children[1].textContent = ko ? '스포티파이, 유튜브 등에서 틀면 바로 시작합니다' : 'Spotify, YouTube or any player. Lyrics start on their own.';
  $('idle').children[2].textContent = ko ? '데모 보기' : 'Watch a demo';
  $('state').textContent = S.track && !S.lines ? ({ find: ['Finding lyrics', '가사를 찾는 중'], none: ['No synced lyrics for this song', '이 곡은 싱크 가사가 없어요'], offline: ["Can't reach the lyrics server. Trying again.", '가사 서버에 연결하지 못했어요. 다시 시도합니다.'], off: ['Online lyrics are off', '인터넷 가사 찾기가 꺼져 있어요'] }[S.state] || ['', ''])[+ko] : '';
  $('hint').textContent = ko ? 'Esc 바탕화면으로 돌아가기' : 'Press Esc to return to desktop';
  document.querySelectorAll('#player button').forEach(b => { b.title = b.ariaLabel = TIPS[b.dataset.a][+ko]; });
   $('time').textContent = `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`; }
setInterval(wall, 1000); wall(); addEventListener('resize', resize); resize(); setPalette(0, .98, .985, .925);
if (window.glow) { Object.keys(on).forEach(k => glow.on(k, on[k])); addEventListener('dblclick', e => e.target.closest('button') || glow.exitScreen()); }
let awakeTimer;
addEventListener('mousemove', e => { if (!e.movementX && !e.movementY) return; document.body.classList.add('awake'); clearTimeout(awakeTimer); awakeTimer = setTimeout(() => document.body.classList.remove('awake'), 2500); });
$('idle').lastChild.addEventListener('click', () => window.glow && glow.action('demo'));
$('player').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !window.glow) return; const a = b.dataset.a;
  if (a === 'exit') glow.exitScreen(); else if (['prev', 'play', 'next', 'quieter', 'louder'].includes(a)) glow.media(a); else glow.action(a);
});
{ // 필름 질감: 작은 잡음 타일을 만들어 깐다
  const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'), d = x.createImageData(220, 220);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < .5 ? 255 : 0; d.data[i + 3] = Math.random() * 255; }
  x.putImageData(d, 0, 0); $('grain').style.backgroundImage = `url(${c.toDataURL()})`;
}
/* 재질 */ Promise.allSettled(DIR.VOICES.map(v => document.fonts.load(`40px V-${v}`))).then(() => { if (look.scene === 'dir') clear(); }); // 가사가 나오기 전에 글꼴을 미리 읽는다
document.fonts.load('700 40px P').finally(() => { requestAnimationFrame(frame); if (window.glow) glow.ready(); });
