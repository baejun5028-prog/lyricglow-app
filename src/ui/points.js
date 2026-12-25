// 가사 한 줄마다 포인트 단어 하나를 골라 뜻에 맞는 움직임을 준다.
// c: 글자 색(밝은색, 진한색), bit: 단어에서 튀어나오는 조각
const POINTS = {
  love: { c: ['#ff9ab8', '#ff3d73'], bit: 'heart', w: 'love loves loved loving lover heart hearts baby babe darling kiss kisses kissing honey sweet 사랑 심장 마음 키스 입술' },
  break: { c: ['#ffb0a8', '#e0483e'], bit: 'chip', w: 'break breaks breaking broke broken heartbreak heartbroken hurt hurts hurting pain cut tear apart shatter bleed blood scar scars 이별 헤어 아파 아픈 상처 부서 깨져' },
  fire: { c: ['#ffc061', '#ff4a1c'], bit: 'ember', w: 'fire burn burns burning burned flame flames hot heat hell blaze lit smoke 불꽃 불타 타올라 뜨거' },
  cold: { c: ['#d4f1ff', '#58b8f2'], bit: 'snowflake', w: 'cold snow winter ice icy frozen freeze freezing chill december 겨울 추워 차가 눈꽃 얼어' },
  rain: { c: ['#b5d9ff', '#3f8cf0'], bit: 'drop', w: 'rain raining rainy storm tears cry cries crying cried water ocean sea river drown drowning swim wave waves 비가 빗 눈물 울 바다 파도' },
  fall: { c: null, w: 'fall falls falling fell down drop drops dropping low under ground knees sink sinking 떨어 쓰러 내려 무너' },
  rise: { c: ['#cfe6ff', '#5aa2ff'], bit: 'streak', w: 'up high higher fly flying flew rise rising sky heaven heavens top above angel angels wings plane climb 하늘 날아 올라 비행 높이 천국' },
  speed: { c: null, bit: 'dash', w: 'run runs running ran drive driving fast faster ride riding car race chase chasing speed highway road quick 달려 뛰어 도망 운전 드라이브 빨리' },
  night: { c: ['#ffe9a8', '#c9a2ff'], bit: 'moon', w: 'night nights tonight midnight moon dark darkness sleep sleeping asleep evening shadow shadows bed 오늘밤 밤 달빛 달이 어둠 잠' },
  shine: { c: ['#fff0b8', '#ffc53d'], bit: 'sparkle', w: 'star stars shine shining light lights glow gold golden diamond diamonds sun sunshine sunflower sunlight bright magic dream dreams dreaming money rich crown king queen 별 빛 반짝 태양 햇살 꿈 돈' },
  shake: { c: ['#ffffff', '#ffd23d'], w: 'crazy mad loud scream screaming shout boom beat bang shake wild insane power thunder lightning electric fight war kill bad damn wake 미쳐 미친 소리쳐 흔들 터져' },
  dance: { c: ['#ffb3f0', '#a45cff'], bit: 'note', w: 'dance dancing danced party music song songs sing singing sang move moving rhythm groove celebrate play playing 춤 노래 음악 파티 멜로디' },
  gone: { c: null, bit: 'dust', w: 'gone go goes leave leaves leaving left goodbye bye away lost lose losing disappear ghost ghosts fade fading die dying dead wind over miss missing 떠나 사라 잃 안녕 바람 죽 보내' },
  slow: { c: null, w: 'time slow slowly forever wait waiting waited always long stay hour hours never end ever moment 시간 영원 기다 천천히 오래 언제나' },
  hush: { c: null, w: 'alone lonely quiet silence silent whisper whispers empty nobody lonesome sad secret soft 혼자 외로 조용 침묵 비밀 슬퍼 슬픈' },
  blink: { c: null, w: 'eyes eye look looking looks see seeing seen saw watch watching stare face blind 눈빛 눈을 눈이 봐 바라' },
  twist: { c: null, w: 'turn turning turned round around again back spin spinning world head mind circles 돌아 다시 세상' },
};
const POINT_EN = {}, POINT_KO = [];
for (const [k, v] of Object.entries(POINTS)) for (const w of v.w.split(' ')) if (/[가-힣]/.test(w)) POINT_KO.push([w, k]); else POINT_EN[w] ??= k;
POINT_KO.sort((a, b) => b[0].length - a[0].length);
function pointOf(word) {
  const w = bare(word); if (!w) return null;
  if (Object.hasOwn(POINT_EN, w)) return POINT_EN[w];
  if (/n'$/.test(w) && POINT_EN[w.slice(0, -1) + 'g']) return POINT_EN[w.slice(0, -1) + 'g'];
  const k = /[가-힣]/.test(w) && POINT_KO.find(([stem]) => w.startsWith(stem)); return k ? k[1] : null;
}
const DULL = /^(the|and|for|but|that|this|with|you|your|you're|i'm|i'll|i've|it's|was|were|are|been|have|has|had|not|don't|can't|won't|just|from|when|what|they|them|there|then|than|cause|because|gonna|wanna|got|get|its|all|some|would|could|should|yeah|ooh|woah|like|into|will|who|how|why|where|her|his|she|him|our|out|too|something|nothing|everything|anything|someone|everybody|really|these|those|about|through|before|after)$/;
let lastPoint = '';
function choosePoint(line, idx, titled) { // [몇 번째 단어, 효과]
  const found = line.words.map(({ text }, i) => ({ i, fx: pointOf(text) })).filter(x => x.fx);
  // 제목 단어를 먼저, 그다음은 바로 앞줄과 다른 효과를 먼저 고른다
  const best = found.find(x => titled.has(bare(line.words[x.i].text))) || found.find(x => x.fx !== lastPoint) || found[found.length - 1];
  if (best) { lastPoint = best.fx; return [best.i, best.fx]; }
  let i = line.words.findIndex(({ text }) => titled.has(bare(text)));
  if (i >= 0) { lastPoint = 'box'; return [i, 'box']; }
  // 뜻이 뚜렷한 단어가 없으면 가장 긴 단어를 돌아가며 다르게 강조한다
  line.words.forEach(({ text }, n) => { const w = bare(text); if (w && !DULL.test(w) && w.length >= (i < 0 ? 1 : bare(line.words[i].text).length)) i = n; });
  if (i < 0) i = line.words.length - 1;
  return [i, lastPoint = ['box', 'zoom', 'line', 'hollow'][(idx + look.accent) % 4]];
}

const rnd = (a, b) => a + Math.random() * (b - a);
function bits(kind, box, col, em) { // 단어 둘레에서 조각이 튀어나온다
  if (document.querySelectorAll('.pt-bit').length > 60) return;
  const n = { heart: 9, snowflake: 12, drop: 12, moon: 5, sparkle: 11, note: 7, ember: 20, streak: 10, dash: 9, chip: 12, dust: 22 }[kind];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div'), icon = ICONS[kind === 'note' ? 'music-note' : kind]; d.className = 'pt-bit ' + kind;
    if (icon) d.innerHTML = icon;
    const s = em * ({ heart: rnd(.18, .42), snowflake: rnd(.14, .32), drop: rnd(.12, .24), moon: rnd(.2, .4), sparkle: rnd(.14, .42), note: rnd(.2, .36), ember: rnd(.03, .08), dust: rnd(.03, .07), chip: rnd(.06, .16), streak: rnd(.03, .045), dash: rnd(.03, .045) }[kind]);
    const x = box.left + box.width * (i + Math.random()) / n, mid = box.top + box.height / 2, side = (x - box.left - box.width / 2) / (box.width / 2 || 1), y = kind === 'dash' ? box.top + box.height * rnd(.1, .9) : mid + box.height * rnd(-.3, .3);
    const near = Math.random(), soft = near > .82 ? .12 : near < .25 ? .06 : 0, zf = near > .82 ? 1.9 : near < .25 ? .7 : 1;
    d.style.cssText = `left:${kind === 'dash' ? box.left - em * rnd(0, .4) : x}px;top:${y}px;font-size:${s * (icon ? zf : 1)}px;filter:${icon && soft ? `blur(${soft}em) ` : ''}drop-shadow(0 0 .35em currentColor);color:${Math.random() < .5 ? col[0] : col[1]}`;
    $('bits').append(d);
    const go = { // 움직인 끝 위치(글자 크기 기준)와 회전, 시간
      heart: [side * .5 + rnd(-.25, .25), rnd(-1.8, -.9), rnd(-30, 30), rnd(1100, 1900)], moon: [side * .5, rnd(-1.3, -.7), rnd(-20, 20), rnd(1500, 2200)],
      note: [side * .7, rnd(-1.4, -.7), rnd(-35, 35), rnd(1000, 1600)], sparkle: [side * 1.1 + rnd(-.3, .3), rnd(-.9, .9), rnd(-60, 60), rnd(600, 1200)],
      snowflake: [rnd(-.5, .5), rnd(.8, 2), rnd(-120, 120), rnd(1500, 2500)], drop: [0, rnd(.9, 2), 0, rnd(550, 1000)], ember: [side * .3 + rnd(-.3, .3), rnd(-1.6, -.6), 0, rnd(700, 1500)],
      dust: [rnd(.6, 2.2), rnd(-.7, .2), 0, rnd(900, 1700)], chip: [side * 1.1, rnd(.5, 1.7), rnd(-260, 260), rnd(700, 1200)], streak: [0, rnd(-1.5, -.5), 0, rnd(450, 800)], dash: [rnd(-2.4, -1), 0, 0, rnd(350, 650)],
    }[kind], [dx, dy, r, ms] = go, down = kind === 'drop' || kind === 'chip';
    d.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 1, transform: `translate(calc(-50% + ${dx * em * .3}px),calc(-50% + ${dy * em * (down ? .08 : .35)}px)) rotate(${r * .3}deg) scale(1)`, offset: .25 },
      { opacity: 0, transform: `translate(calc(-50% + ${dx * em}px),calc(-50% + ${dy * em}px)) rotate(${r}deg) scale(${kind === 'ember' || kind === 'sparkle' ? .2 : .85})` }],
      { duration: ms, delay: i * (kind === 'dust' ? 22 : 14), easing: down ? 'cubic-bezier(.5,.1,.9,.7)' : 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }).onfinish = () => d.remove();
  }
}
const flare = { until: 0, col: null }; // 포인트 순간 테두리 조명도 같이 반응한다
function firePoint(c, w) {
  const fx = w.fx, p = POINTS[fx] && (REEL() ? { ...POINTS[fx], c: null } : POINTS[fx]), t = w.el.querySelector('.t'), cs = [...w.el.querySelectorAll('.c')], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (current !== c || !w.on || !t || DEEP(c.scene) && !w.el.classList.contains('cur')) return;
  const box = t.getBoundingClientRect(), em = Math.min(box.height / 1.13, innerHeight * .2), st = getComputedStyle(w.el), col = p && p.c || [st.getPropertyValue('--a').trim() || '#fff', st.getPropertyValue('--b').trim() || '#fff'];
  flare.until = performance.now() + 650; flare.col = p && p.c ? p.c.map(x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255)) : null;
  level = Math.max(level, .95);
  if (calm) return;
  if (p && p.bit) bits(p.bit, box, col, em);
  const T = (k, ms, easing = 'ease-out') => t.animate(k, { duration: ms, easing });
  const C = (k, ms, gap, easing = 'ease-in-out') => cs.forEach((s, i) => s.animate(typeof k === 'function' ? k(i) : k, { duration: ms, delay: i * gap, easing }));
  const m = (...v) => v.map(x => ({ transform: x }));
  ({
    love: () => T(m('scale(1)', 'scale(1.2)', 'scale(1.02)', 'scale(1.16)', 'scale(1)'), 780),
    break: () => C(i => [{ transform: 'none' }, { transform: `translate(${(i % 2 ? 1 : -1) * .02}em,${(i % 2 ? .11 : -.09)}em) rotate(${(i % 2 ? 1 : -1) * 7}deg)`, offset: .2 }, { transform: `translate(${(i % 2 ? 1 : -1) * .015}em,${(i % 2 ? .07 : -.06)}em) rotate(${(i % 2 ? 1 : -1) * 5}deg)`, offset: .75 }, { transform: 'none' }], 1000, 0),
    fire: () => C([{ transform: 'none', textShadow: '0 0 0 #ff5a1c00' }, { transform: 'translateY(-.05em) scaleY(1.09)', textShadow: '0 -.06em .28em #ff5a1ce0' }, { transform: 'scaleY(.97)', textShadow: '0 -.03em .16em #ff5a1c90' }, { transform: 'translateY(-.03em) scaleY(1.06)', textShadow: '0 -.08em .3em #ffa02cd0' }, { transform: 'none', textShadow: '0 0 0 #ff5a1c00' }], 900, 55),
    cold: () => C(i => m('none', ...[1, -1, 1, -1, 1, -1].map(s => `translateX(${s * (i % 2 ? .025 : -.025)}em)`), 'none'), 520, 0, 'linear'),
    rain: () => C(m('none', 'translateY(.12em) scaleY(1.08)', 'translateY(-.03em)', 'none'), 800, 60),
    fall: () => C(i => [{ transform: 'none' }, { transform: `translateY(.62em) rotate(${i % 2 ? 11 : -9}deg)`, easing: 'cubic-bezier(.2,.7,.4,1)', offset: .38 }, { transform: `translateY(.42em) rotate(${i % 2 ? 6 : -5}deg)`, offset: .55 }, { transform: `translateY(.6em) rotate(${i % 2 ? 10 : -8}deg)`, offset: .75 }, { transform: 'none' }], 1150, 38, 'cubic-bezier(.6,0,.9,.5)'),
    rise: () => C(m('none', 'translateY(-.34em)', 'none'), 950, 48, 'cubic-bezier(.3,.8,.4,1)'),
    speed: () => T([{ transform: 'translateX(-.7em) skewX(-26deg)', filter: 'blur(.08em)' }, { transform: 'translateX(.14em) skewX(-14deg)', offset: .5 }, { transform: 'none' }], 520, 'cubic-bezier(.1,.8,.3,1)'),
    night: () => C([{ textShadow: '0 0 0 #ffe9a800' }, { textShadow: '0 0 .38em #ffe9a8e0', offset: .4 }, { textShadow: '0 0 0 #ffe9a800' }], 1600, 70),
    shine: () => C([{ transform: 'none', textShadow: '0 0 0 #fff0', filter: 'none' }, { transform: 'scale(1.09)', textShadow: '0 0 .3em #fff3c0', filter: 'brightness(1.5)', offset: .35 }, { transform: 'none', textShadow: '0 0 0 #fff0', filter: 'none' }], 560, 75),
    shake: () => T(m('none', 'translate(.07em,-.05em) rotate(2deg) scale(1.13)', 'translate(-.08em,.04em) rotate(-2.500deg) scale(1.13)', 'translate(.07em,.05em) rotate(1.500deg) scale(1.11)', 'translate(-.05em,-.04em) rotate(-1.500deg) scale(1.08)', 'translate(.03em,.02em) scale(1.04)', 'none'), 520, 'linear'),
    dance: () => C(i => m('none', `translateY(-.24em) rotate(${i % 2 ? 9 : -9}deg)`, 'translateY(.05em)', `translateY(-.13em) rotate(${i % 2 ? -6 : 6}deg)`, 'none'), 900, 70),
    gone: () => C(i => [{ transform: 'none', opacity: 1, filter: 'none' }, { transform: `translate(${.1 + i * .03}em,-.06em)`, opacity: .3, filter: 'blur(.07em)', offset: .55 }, { transform: 'none', opacity: .8, filter: 'none' }], 1300, 60),
    slow: () => C(i => m('none', `translateX(${(i - (cs.length - 1) / 2) * .075}em)`, 'none'), 1700, 0),
    hush: () => T([{ transform: 'none', opacity: 1 }, { transform: 'scale(.82)', opacity: .65, offset: .4 }, { transform: 'none', opacity: 1 }], 1700, 'ease-in-out'),
    blink: () => T([{ transform: 'none' }, { transform: 'scaleY(.06)', offset: .22 }, { transform: 'none', offset: .42 }, { transform: 'none', offset: .56 }, { transform: 'scaleY(.06)', offset: .7 }, { transform: 'none' }], 760, 'ease-in-out'),
    twist: () => C([{ transform: 'perspective(3em) rotateY(0)' }, { transform: 'perspective(3em) rotateY(360deg)' }], 850, 45, 'cubic-bezier(.4,.1,.2,1)'),
    zoom: () => T(m('none', 'scale(1.2)', 'scale(1.17)', 'none'), 900, 'cubic-bezier(.2,.9,.3,1)'),
    hollow: () => C([{ color: 'transparent', webkitTextStroke: `.022em ${col[0]}` }, { color: 'transparent', webkitTextStroke: `.022em ${col[0]}`, offset: .6 }, { webkitTextStroke: `0em ${col[0]}` }], 1000, 45),
  }[fx] || (() => {}))();
}
