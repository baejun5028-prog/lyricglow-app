// 곡마다 고유한 가사 연출을 짠다. 같은 곡은 항상 같은 연출이 나온다.
// 분위기(mood) + 글꼴(voice) + 등장(enter) + 퇴장(exit) + 카메라(hold) + 구도(shots: 절과 후렴이 다르다)
// 단어 하나만 강조하지 않는다. 구도, 크기, 상자, 움직임은 줄 전체에 건다.
const DIR = (() => {
  const VOICES = ['anton', 'bebas', 'playfair', 'cormorant', 'mono', 'marker', 'caveat', 'orbitron', 'syne', 'unbounded', 'cinzel', 'xmas', 'pacifico', 'abril', 'rye', 'monoton', 'grotesk', 'righteous', 'heavy', 'thin', 'bangers', 'graffiti', 'drip', 'typed', 'vt', 'stencil', 'chalk', 'horror', 'pixel', 'tube', 'gothic', 'dots'];
  const ENTERS = ['rise', 'fall', 'sweep', 'swell', 'flip', 'mask', 'type', 'stamp', 'blur', 'track', 'drop', 'spin', 'jolt', 'wipe', 'flicker', 'melt'];
  const EXITS = ['fade', 'up', 'down', 'shrink', 'burst', 'wipe', 'scatter', 'flicker'];
  const HOLDS = ['push', 'pull', 'left', 'right', 'sway', 'float'];
  // 구도: [알맞은 단어 수(최소, 최대)]
  const SHOTS = { line: [1, 99], block: [3, 14], stair: [1, 99], left: [1, 99], wide: [1, 5], tower: [2, 4], bar: [1, 99], frame: [1, 99], arc: [3, 8], tilt: [1, 99], split: [1, 99], echo: [1, 5], plane: [1, 99], duo: [4, 12], ring: [2, 7], tape: [1, 99] };
  // 자막의 재질: 가사가 화면 위 글자가 아니라 그 곡의 세계에 있는 물건으로 나온다
  // v 글꼴, u 상자 단위(word 단어마다, row 줄마다, all 통째로, 없으면 글자만), s 구도, e 등장, p 놓이는 면
  const SURF = {
    plain: {}, comic: { v: 'bangers', u: 'word', s: ['stair', 'block3', 'line'], e: 'stamp', gap: .6, lead: 1.42 }, road: { v: 'anton', s: ['line2'], e: 'wipe', p: 'floor' }, street: { v: 'grotesk', u: 'row', s: ['stair', 'line'], e: 'mask', lead: 1.5 },
    subway: { v: 'heavy', u: 'all', s: ['left', 'line'], e: 'mask', lead: 1.06 }, graffiti: { v: 'graffiti', s: ['block', 'tilted'], e: 'wipe', lead: 1.02 }, drip: { v: 'drip', s: ['line', 'block'], e: 'melt' }, sticker: { v: 'marker', u: 'row', s: ['line', 'stair'], e: 'stamp', lead: 1.75 },
    neon: { v: 'tube', u: 'all', s: ['line', 'duo'], e: 'flicker', lead: 1.1 }, poster: { v: 'anton', u: 'all', s: ['block'], e: 'stamp' }, marquee: { v: 'bebas', u: 'all', s: ['line'], e: 'drop', lead: 1.14 }, note: { v: 'caveat', u: 'all', s: ['left', 'line'], e: 'wipe', lead: 1.02 },
    typed: { v: 'typed', u: 'row', s: ['line', 'stair'], e: 'type', lead: 1.4 }, crt: { v: 'vt', u: 'all', s: ['left'], e: 'type' }, led: { v: 'dots', u: 'all', s: ['line'], e: 'type', lead: 1.06 }, chalk: { v: 'chalk', s: ['line', 'split'], e: 'wipe' }, plate: { v: 'stencil', u: 'all', s: ['line', 'block'], e: 'stamp', lead: 1.08 },
    plaque: { v: 'cinzel', u: 'all', s: ['line'], e: 'mask', lead: 1.1 }, wood: { v: 'rye', u: 'row', s: ['stair', 'line'], e: 'stamp', lead: 1.5 }, wanted: { v: 'rye', u: 'all', s: ['block'], e: 'stamp' }, frost: { v: 'thin', u: 'all', s: ['line', 'left'], e: 'blur', lead: 1.1 }, flap: { v: 'bebas', s: ['line', 'left'], e: 'flip', gap: .34, lead: 1.2 },
    bulbs: { v: 'grotesk', s: ['line', 'arc'], e: 'drop', gap: .34, lead: 1.45 }, tag: { v: 'xmas', u: 'word', s: ['stair', 'line'], e: 'drop', gap: .7, lead: 1.5 }, title: { v: 'cinzel', s: ['wide', 'line'], e: 'track' }, water: { v: 'cormorant', s: ['line1', 'wide'], e: 'blur' }, crawl: { v: 'heavy', s: ['block3'], e: 'fall', p: 'crawl' },
    holo: { v: 'orbitron', u: 'all', s: ['left', 'line'], e: 'flicker', lead: 1.12 }, horror: { v: 'horror', s: ['line', 'duo'], e: 'melt' }, pixel: { v: 'pixel', u: 'all', s: ['left'], e: 'type', lead: 1.35 }, news: { v: 'abril', u: 'all', s: ['line', 'block3'], e: 'mask', lead: 1.02 }, gothic: { v: 'gothic', s: ['line', 'arc'], e: 'swell' },
    ribbon: { v: 'pacifico', u: 'row', s: ['line'], e: 'sweep', lead: 1.45 }, bubble: { v: 'unbounded', u: 'row', s: ['stair', 'line'], e: 'swell', lead: 1.5 }, tear: { v: 'marker', u: 'row', s: ['stair', 'line'], e: 'wipe', lead: 1.4 }, bib: { v: 'bebas', u: 'word', s: ['line', 'block3'], e: 'flip', gap: .55, lead: 1.4 }, sew: { v: 'heavy', u: 'word', s: ['line'], e: 'jolt', gap: .5, lead: 1.35 },
  };
  const WORLD = { neon: 'neon marquee road plain led flap', ember: 'drip plate graffiti plain wanted poster', ice: 'frost title plain water note', rain: 'water frost note plain typed', space: 'crawl holo title plain led', love: 'ribbon note neon plain bubble typed', gold: 'plaque marquee title plain news', party: 'bubble bulbs comic marquee sticker plain', steel: 'plate bib poster plain led tear', glitch: 'crt tear graffiti pixel plain sticker', film: 'typed note title plain news flap', road: 'road street flap plain wood led', dark: 'horror gothic drip title plain tear', xmas: 'tag bulbs ribbon plain sticker', haze: 'title water note plain frost typed', pulse: 'graffiti tear poster comic plain bib', clean: 'comic street flap plain poster sticker bubble' };
  // 대표곡의 자막: 맨 앞 재질 하나를 곡 전체에 쓴다. 나머지는 후보로 적어 둔 것
  const SETS = {
    outside: 'bib flap / poster road', manonamission: 'plate chalk / bib', itsari: 'wood drip / wanted', thefoggydew: 'note plaque / gothic', badreputation: 'bib tear / graffiti', thetimeisnow: 'led bib / poster', mytimeisnow: 'led bib / poster', restinpeace: 'gothic plaque / horror',
    backinblack: 'holo plate / plain', ironman: 'plate holo / plain', shoottothrill: 'holo led / plate', immigrantsong: 'plain gothic / plain', hookedonafeeling: 'sticker note / bulbs', comeandgetyourlove: 'sticker pixel / bubble', allthestars: 'plaque title / crawl', starspangledman: 'poster marquee / news', venom: 'drip tear / horror', somethingintheway: 'note water / typed',
    sunflower: 'comic road subway sticker / comic graffiti', whatsupdanger: 'tear comic / poster road', amidreaming: 'graffiti / title plain', annihilate: 'crt comic / graffiti', calling: 'comic neon / sticker', hero: 'news street / comic', spiderman: 'comic news / graffiti', spidermantheme: 'comic news / graffiti',
    eyeofthetiger: 'plain bib / plain', dangerzone: 'holo led / plain', iaintworried: 'bubble led / ribbon', seeyouagain: 'road street / title', myheartwillgoon: 'water note / title', loseyourself: 'note graffiti / tear', skyfall: 'title plaque / plain', whereismymind: 'typed tear / plain', cityofstars: 'marquee title / neon', meninblack: 'crt holo / led',
    thepoweroflove: 'led neon / flap', johnnybgoode: 'marquee poster / neon', whativedone: 'holo plate / crt', dancethenight: 'bubble ribbon / marquee', runningupthathill: 'crt note / horror', bloodymary: 'gothic typed / horror', googoomuck: 'horror typed / drip', redrighthand: 'typed news / drip',
    enemy: 'graffiti drip / tear', golden: 'neon marquee / plaque', ireallywanttostayatyourhouse: 'crt holo / neon', letitgo: 'frost title / plain', howfarillgo: 'water wood / ribbon', wedonttalkaboutbruno: 'tag news / ribbon', circleoflife: 'wood title / plain', youvegotafriendinme: 'wood sticker / wanted', happy: 'bubble sticker / comic', cantstopthefeeling: 'plain bulbs / plain', allstar: 'wood note / wanted', pokemontheme: 'pixel plain / plain',
    kissntell: 'tag ribbon / bulbs', kissandtell: 'tag ribbon / bulbs', blindinglights: 'neon road / led', saveyourtears: 'water neon / title', badguy: 'crt sticker / drip', asitwas: 'typed flap / note', shapeofyou: 'chalk bib / poster', believer: 'plain / plain', levitating: 'crawl pixel / bubble', flowers: 'note ribbon / plaque', uptownfunk: 'marquee street / plaque', bohemianrhapsody: 'plaque title / marquee', billiejean: 'plain news / plain', smellsliketeenspirit: 'chalk graffiti / tear', someonelikeyou: 'note typed / water', birdsofafeather: 'note water / title', espresso: 'ribbon marquee / bubble', apt: 'comic pixel / sticker', diewithasmile: 'typed title / marquee', cruelsummer: 'neon note / plain', starboy: 'neon plaque / plain', humble: 'plaque poster / plain', thriller: 'horror news / drip', alliwantforchristmasisyou: 'tag ribbon / bulbs', lastchristmas: 'note tag / frost', santababy: 'ribbon plaque / tag', jinglebellrock: 'bulbs sticker / tag',
  };
  // 재질이나 분위기에 고유한 색이 있으면 조명도 그 색을 쓴다. 없으면 글자와 조명이 앨범 색을 함께 쓴다
  // 뮤직비디오를 보고 정한 곡(songs.js)에 쓰는 재질. 색은 모두 그 곡의 두 색에서 나온다
  Object.assign(SURF, {
    drive: { u: 'row', lead: 1.2 }, hollow: {}, flame: {}, spot: { u: 'all' }, credit: { u: 'all', lead: 1.1 }, chrome: {}, slice: {}, extrude: { lead: 1.12 }, retro: { lead: 1.16 }, mist: {}, disco: {}, vhs: {},
    mag: { u: 'all' }, swatch: { u: 'row', lead: 1.36 }, cut: { u: 'word', gap: .5, lead: 1.34 }, velvet: { u: 'all' }, ticket: { u: 'all' }, polaroid: { u: 'all' }, airmail: { u: 'all' }, sketch: {}, wave: { u: 'all' },
  });
  const BOOK = Object.entries(typeof SONGBOOK !== 'undefined' ? SONGBOOK : require('./songs.js')).map(([k, v]) => { const [t, a] = k.split('|'), [mood, on, voice, layout, enter, exit, hold, c1, c2] = v.split(' '); return { t, a, mood, on, voice, layout, enter, exit, hold, ink: c1 && [c1, c2] }; });
  // 음악 앱에 따라 가수 이름이 한글이나 일본어로 오기도 한다
  const KNOWN_AS = { 방탄소년단: 'bts', 아이유: 'iu', 정국: 'jungkook', 지민: 'jimin', 제니: 'jennie', 로제: 'rose', 리사: 'lisa', 지수: 'jisoo', 블랙핑크: 'blackpink', 에스파: 'aespa', 뉴진스: 'newjeans', 아이브: 'ive', 아이들: 'idle', 르세라핌: 'lesserafim', 트와이스: 'twice', 빅뱅: 'bigbang', 지드래곤: 'gdragon', 싸이: 'psy', 세븐틴: 'seventeen', 스트레이키즈: 'straykids', 데이식스: 'day6', 악뮤: 'akmu', 혁오: 'hyukoh', 엑소: 'exo', 샤이니: 'shinee', 슈퍼주니어: 'superjunior', 레드벨벳: 'redvelvet', 엔하이픈: 'enhypen', 투모로우바이투게더: 'tomorrowxtogether', 아일릿: 'illit', 우즈: 'woodz', 검정치마: 'theblackskirts', 임영웅: 'limyoungwoong', 한로로: 'hanroro', 이무진: 'leemujin', 성시경: 'sungsikyung', 딘: 'dean', 크러쉬: 'crush', 넬: 'nell', 米津玄師: 'kenshiyonezu', 髭男: 'officialhigedandism', 藤井風: 'fujiikaze', 宇多田: 'utadahikaru', 竹内: 'mariyatakeuchi', 松原: 'mikimatsubara' };
  const sameArtist = (n, track) => { if (!n) return true; const raw = (track.artist || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), all = [flatKey(track.artist), flatKey(track.title + track.artist), raw]; for (const k in KNOWN_AS) if (raw.includes(k)) all.push(KNOWN_AS[k]); return all.some(x => n.length > 2 ? x.includes(n) : x === n || all[0].startsWith(n)); };
  const BY = Object.create(null); BOOK.forEach(b => (BY[b.t] ??= []).push(b));
  const INK = { road: ['#ffcc33', '#ff8a2a'], street: ['#2fbf7f', '#1c7fd8'], subway: ['#ffd23f', '#e8443a'], marquee: ['#ffdf9a', '#d8283c'], note: ['#8fb4ff', '#4a63d8'], typed: ['#f0cf95', '#b9803f'], crt: ['#6dff9e', '#1fae5c'], led: ['#ffb12a', '#ff6a1a'], plate: ['#cfdcec', '#6f8fb5'], plaque: ['#f2c866', '#b67a22'], wood: ['#e0a05a', '#9c5a26'], wanted: ['#ead2a0', '#a8692a'], frost: ['#cfeaff', '#5aa8ff'], water: ['#9fdcff', '#3b86e0'], crawl: ['#ffd84a', '#e8a21a'], holo: ['#7fe9ff', '#23a0ff'], horror: ['#e0142a', '#7a0614'], gothic: ['#d83a4c', '#7c0f20'], news: ['#efe2c4', '#b09a6c'], bulbs: ['#ff4b5c', '#2fc06a'], tag: ['#ff4b5c', '#e8c46a'], flap: ['#ffd23f', '#ff9a2a'] };
  const MOODINK = { ember: ['#ffb04a', '#ff5a1f'], gold: ['#ffd878', '#c98a2c'], ice: ['#cfeaff', '#63b0ff'], steel: ['#d3dfec', '#7f97b5'], dark: ['#d8142c', '#6a0716'], xmas: ['#ff4b5c', '#2fae62'], film: ['#ffcf94', '#c9793a'], rain: ['#9cc9f2', '#4a86c8'], glitch: ['#ff3d66', '#19d3f0'] };
  const byTone = { led: { 1: ['#ff4b3a', '#ff8a5a'], 3: ['#5ef2ff', '#2a9fe0'], 4: ['#ff4b3a', '#ff8a5a'] }, crt: { 1: ['#ffc266', '#d9822a'], 2: ['#ffc266', '#d9822a'] }, street: { 2: ['#5a92ff', '#1c4fa8'], 3: ['#5a92ff', '#1c4fa8'] }, flap: { 0: null, 3: null, 4: null } };
  const inkOf = plan => { if (!plan || plan.scene !== 'dir') return null; if (plan.ink) return plan.ink; const m = plan.on[0], t = byTone[m]; return t && plan.tone in t ? t[plan.tone] : INK[m] || (m === 'plain' && MOODINK[plan.mood]) || null; };
  // 대표곡 가운데 물건 자막보다 장면이 어울리는 곡
  const AS = { cityofstars: 'stars', calling: 'chat', somethingintheway: 'whisper', whereismymind: 'tunnel', levitating: 'stars', birdsofafeather: 'flow', humble: 'punch', cruelsummer: 'scatter', diewithasmile: 'stars', runningupthathill: 'tunnel' };
  // 실제 별자리의 모양(왼쪽에서 오른쪽으로 읽도록 다듬었다). p: 가사가 앉는 길, x: 말 없이 모양만 채우는 별 [x, y, 이어질 별 번호], cut: 이 별 앞에서 길이 끊긴다, close: 이어 닫는 두 별
  const SKY = {
    dipper: { p: [[0, .22], [.2, .1], [.38, .3], [.55, .44], [.63, .92], [.95, .96], [1, .46]], close: [[6, 3]] }, cassiopeia: { p: [[0, .16], [.25, .9], [.5, .36], [.75, 1], [1, .08]] },
    cygnus: { p: [[0, 1], [.26, .74], [.5, .5], [.75, .28], [1, .02]], x: [[.24, .1, 2], [.76, .95, 2]] }, orion: { p: [[0, .05], [.36, .4], [.5, .5], [.64, .6], [1, .95]], x: [[.06, .86, 1], [.94, .16, 3]], }, leo: { p: [[0, .82], [.24, .5], [.52, .56], [.76, .62], [.8, .24], [1, .06]], x: [[.3, 1, 1], [.7, 1, 3]] },
    scorpius: { p: [[0, .08], [.15, .4], [.32, .46], [.47, .66], [.6, .96], [.82, 1], [1, .66]], x: [[0, .66, 1]] }, lyra: { p: [[0, .1], [.3, .34], [.66, .22], [1, .78]], x: [[.58, .96, 3], [.3, .34, 5]] }, gemini: { p: [[0, .12], [.34, .2], [.68, .06], [1, .22], [0, .86], [.34, .94], [.68, .78], [1, .96]], cut: 4, close: [[0, 4], [2, 6]] },
    corona: { p: [[0, .06], [.12, .56], [.31, .92], [.5, 1], [.69, .92], [.88, .56], [1, .06]] }, aquila: { p: [[0, .62], [.26, .16], [.5, .5], [.74, .16], [1, .62]], x: [[.5, 1, 2]] }, draco: { p: [[0, .36], [.14, .04], [.3, .42], [.44, .88], [.64, .94], [.73, .48], [.86, .12], [1, .5]] },
    taurus: { p: [[0, 0], [.3, .46], [.47, .82], [.64, .5], [1, .08]], x: [[.47, 1, 2]] }, pegasus: { p: [[0, .8], [.26, .22], [.62, .16], [.82, .54], [1, .3]], x: [[.3, .92, 1], [.62, .9, 5]], close: [[2, 6]] }, sagitta: { p: [[0, .92], [.34, .68], [.68, .4], [1, .12]], x: [[.02, .5, 1], [.3, 1, 1]] },
    heart: { p: [[0, .28], [.2, .7], [.5, 1], [.8, .7], [1, .28]], x: [[.22, 0, 0], [.5, .26, 5], [.78, 0, 6]], close: [[7, 4]] }, aries: { p: [[0, .72], [.42, .2], [.74, .4], [1, .92]] }, delphinus: { p: [[0, .98], [.36, .58], [.6, .12], [1, .3]], x: [[.72, .7, 3]], close: [[4, 1]] }, hydra: { p: [[0, .2], [.12, .56], [.27, .24], [.42, .62], [.58, .94], [.74, .6], [.88, .82], [1, .4]] },
  };
  // 한 줄에 쓸 별자리와 단어가 앉을 자리. 곡마다 다섯 개를 골라 돌려 쓰고, 같은 가사는 같은 별자리로 나온다
  function sky(n, seed, idx, textHash, chorus) {
    const r = rng(seed ^ 0x51a7), all = Object.keys(SKY), mine = []; while (mine.length < 5) { const k = all[Math.floor(r() * all.length)]; if (!mine.includes(k)) mine.push(k); }
    const pool = mine.filter(k => n < 7 || k === 'gemini' || SKY[k].p.length > 4), list = pool.length ? pool : ['gemini'], name = n > 8 ? 'gemini' : list[(chorus ? textHash : idx) % list.length], s = SKY[name], flip = r() < .5, P = s.p.map(([x, y]) => [x, flip ? 1 - y : y]), X = (s.x || []).map(([x, y, to]) => [x, flip ? 1 - y : y, to]);
    // 단어 수에 맞게 길 위의 별을 고르거나 사이에 끼워 넣는다
    const path = P.map((p, i) => ({ x: p[0], y: p[1], i }));
    while (path.length < n) { let b = 1, d = -1; for (let i = 1; i < path.length; i++) { if (path[i].i === s.cut) continue; const q = Math.hypot((path[i].x - path[i - 1].x) * 1.8, path[i].y - path[i - 1].y); if (q > d) { d = q; b = i; } } path.splice(b, 0, { x: (path[b].x + path[b - 1].x) / 2, y: (path[b].y + path[b - 1].y) / 2, i: -1 }); }
    const at = n === 1 ? [Math.floor(path.length / 2)] : Array.from({ length: n }, (_, k) => Math.round(k * (path.length - 1) / (n - 1))); at.forEach((p, k) => { path[p].w = k; });
    return { name, path, cut: s.cut, extra: X, close: s.close || [], P };
  }
  const MOODS = {
    neon: { re: /^(night|nights|tonight|light|lights|neon|city|blinding|glow|glowing|electric|midnight|street|streets|bright)$/, v: ['monoton', 'righteous', 'orbitron', 'thin', 'pacifico'], e: ['flicker', 'track', 'blur', 'wipe'], x: ['flicker', 'fade', 'shrink'], h: ['push', 'float', 'left'], s: ['frame', 'line', 'wide', 'echo', 'split', 'ring'], dust: 'bokeh' },
    ember: { re: /^(fire|burn|burning|burns|flame|flames|hell|heat|hot|smoke|ashes|devil|inferno|lit|gasoline|match|matches|sun)$/, v: ['anton', 'heavy', 'marker', 'bebas', 'rye'], e: ['rise', 'stamp', 'melt', 'jolt'], x: ['up', 'burst', 'scatter'], h: ['push', 'sway'], s: ['block', 'tower', 'tilt', 'echo', 'duo', 'stair'], dust: 'ember' },
    ice: { re: /^(cold|ice|snow|winter|frozen|freeze|freezing|december|frost|storm|chill)$/, v: ['thin', 'cinzel', 'cormorant', 'syne'], e: ['blur', 'swell', 'mask', 'fall'], x: ['fade', 'down', 'scatter'], h: ['pull', 'float', 'push'], s: ['line', 'wide', 'arc', 'left', 'frame'], dust: 'snow' },
    rain: { re: /^(rain|raining|water|ocean|sea|river|waves|wave|tears|tear|cry|crying|cried|drown|drowning|swim|deep|sink|umbrella|flood)$/, v: ['cormorant', 'thin', 'playfair', 'grotesk', 'caveat'], e: ['fall', 'melt', 'blur', 'mask'], x: ['down', 'fade'], h: ['float', 'left', 'pull'], s: ['left', 'stair', 'line', 'split', 'plane'], dust: 'rain' },
    space: { re: /^(star|stars|moon|sky|space|heaven|universe|planet|galaxy|fly|flying|angel|angels|gravity|mars|satellite|wings|clouds|cloud)$/, v: ['orbitron', 'syne', 'thin', 'unbounded', 'grotesk'], e: ['swell', 'track', 'blur', 'spin'], x: ['shrink', 'fade', 'burst'], h: ['pull', 'float', 'push'], s: ['arc', 'ring', 'wide', 'plane', 'line'], dust: 'star' },
    love: { re: /^(love|loving|lover|loved|kiss|kisses|baby|darling|honey|sweet|heart|hearts|lips|forever|beautiful|marry|sugar)$/, v: ['pacifico', 'playfair', 'caveat', 'abril', 'cormorant'], e: ['swell', 'sweep', 'wipe', 'rise'], x: ['fade', 'up', 'shrink'], h: ['push', 'float', 'sway'], s: ['line', 'duo', 'arc', 'stair', 'left', 'tape'], dust: 'bokeh' },
    gold: { re: /^(money|gold|golden|diamond|diamonds|rich|cash|king|queen|crown|bands|dollar|dollars|chain|million|millions|thrift|luxury|royals)$/, v: ['abril', 'cinzel', 'anton', 'playfair', 'heavy'], e: ['mask', 'wipe', 'flip', 'stamp'], x: ['wipe', 'shrink', 'fade'], h: ['push', 'left'], s: ['block', 'wide', 'frame', 'bar', 'duo'], dust: 'glint' },
    party: { re: /^(dance|dancing|dancin|party|club|dj|floor|shake|jump|jumping|bounce|friday|saturday|weekend|music|radio|drink|drinks|shots|groove|boogie)$/, v: ['unbounded', 'righteous', 'syne', 'heavy', 'anton'], e: ['drop', 'spin', 'flip', 'stamp'], x: ['burst', 'scatter', 'up'], h: ['sway', 'push'], s: ['tilt', 'tape', 'bar', 'block', 'arc', 'stair', 'tower'], dust: 'confetti' },
    steel: { re: /^(fight|fighting|fighter|war|power|strong|stronger|champion|champions|warrior|battle|soldier|gun|guns|iron|metal|thunder|tiger|unstoppable|survivor|mission|army|win|winner)$/, v: ['anton', 'bebas', 'heavy', 'cinzel', 'rye'], e: ['stamp', 'jolt', 'wipe', 'drop'], x: ['burst', 'wipe', 'shrink'], h: ['push', 'left', 'right'], s: ['block', 'tower', 'bar', 'plane', 'echo', 'tilt', 'duo'], dust: 'spark' },
    glitch: { re: /^(crazy|insane|bad|enemy|monster|monsters|villain|digital|computer|robot|psycho|poison|toxic|mad|freak|danger|dangerous|zombie|venom|virus)$/, v: ['mono', 'orbitron', 'bebas', 'syne', 'marker'], e: ['jolt', 'type', 'flicker', 'stamp'], x: ['flicker', 'scatter', 'burst'], h: ['left', 'right', 'push'], s: ['frame', 'bar', 'left', 'tilt', 'echo', 'tape', 'block'], dust: '' },
    film: { re: /^(memory|memories|remember|yesterday|summer|goodbye|photograph|picture|pictures|years|young|old|ago|childhood|letter|used|miss|missing|autumn|august)$/, v: ['playfair', 'cormorant', 'caveat', 'mono', 'abril'], e: ['blur', 'type', 'mask', 'melt'], x: ['fade', 'wipe'], h: ['float', 'pull', 'right'], s: ['left', 'line', 'tape', 'split', 'duo', 'frame'], dust: 'dust' },
    road: { re: /^(drive|driving|car|road|highway|run|running|ride|riding|wheels|fast|speed|race|engine|train|miles|town|bike|chase)$/, v: ['bebas', 'righteous', 'rye', 'anton', 'grotesk'], e: ['sweep', 'wipe', 'track', 'jolt'], x: ['wipe', 'shrink', 'up'], h: ['left', 'right', 'push'], s: ['plane', 'bar', 'stair', 'wide', 'split', 'tilt'], dust: 'speed' },
    dark: { re: /^(dark|darkness|dead|die|dying|death|blood|bloody|ghost|ghosts|shadow|shadows|grave|scared|fear|demons|demon|haunted|alone|lonely|pain|broken|scars|bleed)$/, v: ['cinzel', 'marker', 'cormorant', 'rye', 'bebas'], e: ['melt', 'blur', 'flicker', 'fall'], x: ['fade', 'down', 'flicker'], h: ['push', 'float', 'pull'], s: ['line', 'left', 'echo', 'tower', 'split', 'wide'], dust: 'dust' },
    xmas: { re: /^(christmas|santa|sleigh|reindeer|mistletoe|jingle|bells|noel|merry|rudolph|snowman)$/, v: ['xmas', 'pacifico', 'righteous'], e: ['drop', 'swell', 'spin'], x: ['up', 'shrink', 'burst'], h: ['sway', 'float'], s: ['arc', 'tape', 'line', 'stair', 'ring'], dust: 'snow' },
    haze: { re: /^$/, v: ['thin', 'cormorant', 'grotesk', 'caveat', 'playfair'], e: ['blur', 'melt', 'mask', 'track'], x: ['fade', 'up', 'down'], h: ['float', 'pull', 'left'], s: ['line', 'left', 'wide', 'split', 'arc', 'duo'], dust: 'dust' },
    pulse: { re: /^$/, v: ['heavy', 'syne', 'unbounded', 'bebas', 'mono'], e: ['stamp', 'jolt', 'flip', 'type'], x: ['burst', 'wipe', 'scatter'], h: ['push', 'left', 'right'], s: ['block', 'bar', 'tilt', 'tower', 'tape', 'plane', 'duo'], dust: '' },
    clean: { re: /^$/, v: ['heavy', 'grotesk', 'abril', 'righteous', 'syne'], e: ['rise', 'mask', 'flip', 'sweep', 'track'], x: ['up', 'fade', 'shrink'], h: ['push', 'float', 'sway'], s: ['line', 'duo', 'stair', 'block', 'split', 'bar', 'arc'], dust: '' },
  };
  // 직접 정한 곡: '제목|가수 일부': '분위기 글꼴 등장 퇴장 카메라 / 절 구도 / 후렴 구도'
  const SONGS = {
    'outside|calvinharris': 'road grotesk track shrink push / left split wide / block echo', 'manonamission|larceny': 'steel anton stamp burst push / bar tower duo / block tilt',
    'itsari|sepultura': 'ember rye melt up sway / tower line / echo', 'thefoggydew|': 'film cinzel mask fade pull / line left / arc',
    'badreputation|joanjett': 'glitch marker jolt scatter left / tape tilt left / tower echo', 'thetimeisnow|johncena': 'steel bebas wipe burst right / bar block / tower echo', 'mytimeisnow|johncena': 'steel bebas wipe burst right / bar block / tower echo',
    'restinpeace|': 'dark cinzel flicker fade push / wide line / tower',
    'backinblack|acdc': 'steel anton stamp wipe push / frame block plane / tower echo', 'ironman|blacksabbath': 'steel heavy jolt shrink left / plane frame tower / block', 'shoottothrill|acdc': 'ember bebas wipe burst right / tilt bar stair / echo block',
    'immigrantsong|ledzeppelin': 'neon cinzel flicker burst push / plane wide line / tower echo', 'hookedonafeeling|blueswede': 'party righteous spin up sway / arc tape stair / ring echo', 'comeandgetyourlove|redbone': 'space righteous sweep shrink float / stair arc duo / ring tape',
    'allthestars|kendricklamar': 'space syne swell fade pull / left split bar / arc wide', 'starspangledman|': 'gold abril flip up sway / bar arc stair / frame ring', 'venom|eminem': 'dark marker melt flicker push / tilt left tower / block echo', 'somethingintheway|nirvana': 'rain cormorant melt down pull / left line / wide',
    'sunflower|postmalone': 'love righteous swell up float / arc stair duo / ring line', 'whatsupdanger|blackway': 'glitch bebas jolt scatter right / tilt plane bar / tower echo', 'amidreaming|metroboomin': 'space unbounded blur fade pull / split left wide / arc plane', 'annihilate|metroboomin': 'glitch syne stamp burst left / tape block bar / tilt tower', 'calling|metroboomin': 'space orbitron track shrink float / line split frame / ring wide',
    'hero|chadkroeger': 'steel cinzel rise burst push / left stair duo / plane block', 'spiderman|ramones': 'party marker drop scatter sway / tilt tape tower / echo block', 'spidermantheme|': 'party unbounded flip burst right / stair tilt / arc block',
    'eyeofthetiger|survivor': 'steel rye stamp wipe left / stair duo bar / block tower', 'dangerzone|kennyloggins': 'road righteous wipe wipe right / plane stair bar / echo tilt', 'iaintworried|onerepublic': 'party pacifico sweep up float / arc duo tape / stair ring',
    'seeyouagain|wizkhalifa': 'road caveat rise fade pull / plane left split / arc line', 'myheartwillgoon|': 'rain playfair melt fade float / line split / arc wide', 'loseyourself|eminem': 'steel mono type wipe push / left bar frame / block tower', 'skyfall|adele': 'gold cinzel mask shrink pull / wide split line / frame echo',
    'whereismymind|pixies': 'glitch caveat spin fade sway / ring tilt / wide', 'cityofstars|': 'neon cormorant swell fade float / arc line left / ring', 'meninblack|willsmith': 'neon orbitron wipe flicker right / frame bar tilt / block echo',
    'thepoweroflove|hueylewis': 'neon righteous flicker burst push / plane duo stair / tilt ring', 'johnnybgoode|': 'party rye drop up sway / tape stair arc / tilt echo', 'whativedone|linkinpark': 'steel orbitron jolt scatter push / left frame split / block plane',
    'dancethenight|dualipa': 'party pacifico spin burst sway / tape arc duo / ring stair', 'runningupthathill|katebush': 'dark playfair rise up push / stair split left / plane arc', 'bloodymary|ladygaga': 'dark abril mask down float / echo wide left / ring tower', 'googoomuck|thecramps': 'dark rye drop scatter sway / tilt tape / tower', 'redrighthand|nickcave': 'ember cinzel fall down pull / left frame wide / tower line',
    'enemy|imaginedragons': 'glitch marker stamp burst left / tilt left tape / tower block', 'golden|huntrx': 'gold unbounded rise burst push / arc duo wide / echo block', 'ireallywanttostayatyourhouse|': 'neon mono flicker flicker float / frame left split / ring wide',
    'letitgo|idinamenzel': 'ice cinzel swell scatter pull / line stair arc / wide plane', 'howfarillgo|': 'rain abril sweep up left / stair arc duo / plane wide', 'wedonttalkaboutbruno|': 'party abril flip scatter sway / tape bar split / tilt ring', 'circleoflife|': 'ember rye rise up push / arc wide line / ring plane',
    'youvegotafriendinme|': 'film rye drop up sway / tape arc stair / ring', 'happy|pharrell': 'party righteous drop up sway / tape stair bar / tower arc', 'cantstopthefeeling|justintimberlake': 'party syne spin burst sway / arc tilt duo / ring tape', 'allstar|smashmouth': 'space marker drop burst right / tape tilt left / arc tower', 'pokemontheme|': 'steel unbounded flip burst push / stair block duo / echo arc',
    'kissntell|aespa': 'xmas righteous drop burst sway / tape arc stair / ring tilt', 'kissandtell|aespa': 'xmas righteous drop burst sway / tape arc stair / ring tilt',
    'blindinglights|theweeknd': 'neon monoton flicker shrink push / plane split wide / echo frame', 'saveyourtears|theweeknd': 'rain righteous melt fade left / split duo line / arc frame', 'badguy|billieeilish': 'glitch marker type flicker float / left tower tape / echo tilt', 'asitwas|harrystyles': 'film abril sweep fade right / stair split tape / duo ring',
    'shapeofyou|edsheeran': 'love heavy flip up sway / bar left stair / block arc', 'believer|imaginedragons': 'ember anton stamp burst push / left duo bar / tower echo', 'levitating|dualipa': 'space righteous spin up float / arc tape stair / ring plane', 'flowers|mileycyrus': 'love abril mask up push / duo left bar / arc block', 'uptownfunk|': 'gold righteous flip burst sway / bar tilt tape / tower echo',
    'bohemianrhapsody|queen': 'gold playfair mask fade pull / line arc split / frame echo', 'billiejean|michaeljackson': 'neon abril wipe shrink left / bar split wide / frame tilt', 'smellsliketeenspirit|nirvana': 'glitch marker jolt scatter sway / tilt left / tower echo', 'someonelikeyou|adele': 'film cormorant blur fade float / left line split / arc wide', 'birdsofafeather|billieeilish': 'haze caveat swell up float / arc duo line / ring left', 'espresso|sabrinacarpenter': 'love pacifico drop up sway / tape duo bar / arc stair',
    'apt|rose': 'party unbounded drop burst sway / tape tower tilt / block ring', 'diewithasmile|': 'film playfair sweep fade push / split arc duo / wide frame', 'cruelsummer|taylorswift': 'neon syne swell burst push / stair left duo / echo arc', 'starboy|theweeknd': 'neon bebas wipe flicker right / bar plane frame / tower echo', 'humble|kendricklamar': 'gold bebas stamp wipe left / tower block bar / echo', 'thriller|michaeljackson': 'dark rye fall flicker push / tilt stair left / tower echo',
    'allIwantforchristmasisyou|': 'xmas xmas drop up sway / arc tape duo / ring stair', 'lastchristmas|wham': 'xmas pacifico swell up float / tape line split / arc ring', 'santababy|': 'xmas playfair sweep fade sway / duo arc tape / ring', 'jinglebellrock|': 'xmas righteous spin up sway / tape stair / arc tilt',
  };
  const flatKey = x => (x || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[([].*$|\s(feat|ft)\.? .*$/, '').split(' - ')[0].replace(/[^\p{L}\p{N}]/gu, '');
  const TABLE = Object.entries(SONGS).map(([k, v]) => { const [t, a] = k.split('|'), [head, verse, chorus] = v.split('/').map(x => x.trim().split(/\s+/)); return { t: t.toLowerCase(), a, mood: head[0], voice: head[1], enter: head[2], exit: head[3], hold: head[4], verse, chorus }; });
  const bareWord = w => w.toLowerCase().replace(/[’']/g, "'").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function speedOf(lines) { const r = lines.filter(l => l.words.length > 2).map(l => l.words.length / Math.max(.4, l.words[l.words.length - 1].t - l.words[0].t + .3)).sort((a, b) => a - b); return r[r.length >> 1] || 2; }
  function moodOf(track, lines, r) { // 제목과 가사에 많이 나오는 말로 분위기를 읽고, 없으면 빠르기로 정한다
    const score = {}, add = (w, n) => { for (const k in MOODS) if (MOODS[k].re.test(w)) score[k] = (score[k] || 0) + n; };
    const n = lines.reduce((s, l) => s + l.words.length, 0) || 1; lines.forEach(l => l.words.forEach(w => add(bareWord(w.text), 100 / n)));
    track.title.split(/[([]/)[0].split(/\s+/).forEach(w => add(bareWord(w), 5));
    if (score.love) score.love *= .6; // 사랑은 거의 모든 노래에 나온다
    const best = Object.keys(score).sort((a, b) => score[b] - score[a])[0]; if (best && score[best] >= 1.1) return best;
    const v = speedOf(lines); return v < 1.7 ? 'haze' : v > 3.1 ? 'pulse' : r() < .5 ? 'clean' : v < 2.3 ? 'haze' : 'pulse';
  }
  // 방식: 물건 자막(object), 글자 디자인(type), 장면(stars, chat...) 중 곡에 맞는 것
  const CLASSIC = { neon: ['tunnel', 'stars', 'flow'], ember: ['punch', 'scatter'], ice: ['stars', 'whisper'], rain: ['whisper', 'flow'], space: ['stars', 'stars', 'tunnel'], love: ['chat', 'flow', 'stars'], gold: ['roller', 'punch'], party: ['scatter', 'punch', 'roller'], steel: ['punch', 'roller'], glitch: ['punch', 'tunnel'], film: ['flow', 'whisper', 'chat'], road: ['tunnel', 'roller'], dark: ['whisper', 'tunnel'], xmas: ['stars', 'scatter'], haze: ['whisper', 'stars', 'flow'], pulse: ['punch', 'tunnel', 'roller'], clean: ['flow', 'scatter', 'roller', 'chat'] };
  const worldOf = (t, mood, some) => { const x = SETS[t] && SETS[t].split('/').map(p => p.trim().split(' ')); const on = [x ? x[0][0] : some(WORLD[mood].split(' '), 1)[0]]; return { on, onChorus: on }; }; // 한 곡에는 재질 하나만 쓴다
  const PATTERN = [[0, 1, 2], [0, 0, 1, 2], [0, 1, 0, 2], [0, 1, 1, 2], [0, 1, 2, 1], [0, 0, 1, 1, 2]];
  // 노래의 뼈대를 정한다. take는 '다른 버전'의 번호
  function direct(track, lines, chorus, hash, take = 0) {
    const r = rng(hash ^ Math.imul(take + 1, 0x9e3779b1)), of = a => a[Math.floor(r() * a.length)], some = (a, n) => { const b = [...a], o = []; while (o.length < n && b.length) o.push(b.splice(Math.floor(r() * b.length), 1)[0]); return o; };
    const t = flatKey(track.title), a = flatKey(track.artist), hit = !take && TABLE.find(x => x.t === t && (a.includes(x.a) || flatKey(track.title + track.artist).includes(x.a)));
    const tone = Math.floor(r() * 5);
    const shot = !take && LAID[t] && a.includes(LAID[t]) ? 'plane' : undefined;
    const book = !take && (BY[t] || []).find(x => x.a.split('/').some(n => sameArtist(n, track)));
    if (book) { const own = MOODS[book.mood]; return { ...book, on: [book.on], onChorus: [book.on], tone, scene: 'dir', known: true, book: true, dust: own.dust, verse: [book.layout], chorus: [book.layout], bridge: [book.layout], pattern: [0], lean: r() < .5 ? -1 : 1, seed: hash }; }
    if (hit) return { ...hit, ...worldOf(t, hit.mood, some), tone, scene: AS[t] || 'dir', known: true, dust: MOODS[hit.mood].dust, pattern: of(PATTERN), lean: r() < .5 ? -1 : 1, bridge: some(MOODS[hit.mood].s.filter(s => !hit.verse.includes(s) && !hit.chorus.includes(s)), 1), seed: hash };
    const mood = moodOf(track, lines, r), m = MOODS[mood], shots = some(m.s, 6);
    const w = r(), way = take ? ['object', 'type', 'scene'][take - 1] : SETS[t] ? 'object' : w < .28 ? 'scene' : w < .56 ? 'type' : 'object', world = way === 'object' ? worldOf(take ? '' : t, mood, some) : { on: ['plain'], onChorus: ['plain'] };
    return { ...world, shot, scene: way === 'scene' ? of(CLASSIC[mood]) : 'dir', tone, mood, voice: of(m.v), enter: of(m.e), exit: of(m.x), hold: of(m.h), dust: m.dust, verse: shots.slice(0, 3), chorus: shots.slice(3, 5), bridge: shots.slice(5).concat(shots[0]).slice(0, 1), pattern: of(PATTERN), lean: r() < .5 ? -1 : 1, seed: hash };
  }
  // 줄마다 단어 수가 달라도 같은 모습으로 보이는 구도. plane은 옆으로 눕는 구도
  const LEAN = ['plane', 'tilt', 'tape']; // 글자가 기울어지는 구도. 콕 집어 정한 곡에만 쓴다
  const EVEN = ['line', 'left', 'line', 'stair', 'line', 'split', 'line', 'bar', 'line', 'frame', 'line', 'plane']; // 똑바로 나오는 것이 기본. 옆으로 눕는 건 열두 곡에 한 곡쯤
  const LAID = { chemical: 'postmalone' }; // 옆으로 눕는 모습을 마음에 들어 한 곡
  const STEADY = ['plane', 'left', 'stair', 'split', 'tilt', 'bar', 'tape', 'frame', 'line'];
  const layoutOf = (plan, X) => { if (plan.book) return plan.layout; const own = (X.s || []).filter(s => STEADY.includes(s)); if (X.s) return own[plan.seed % own.length] || 'line'; const mine = [...plan.verse, ...plan.chorus].filter(s => STEADY.includes(s)); if (plan.shot) return plan.shot; if (plan.known) return mine.find(s => !LEAN.includes(s)) || 'line'; return EVEN[(plan.seed >>> 3) % EVEN.length]; };
  // 한 곡은 처음부터 끝까지 한 가지 모습이다: 재질, 글꼴, 등장, 구도, 기울기가 모두 하나. 후렴에서만 조금 커진다
  function shotOf(plan, lines, idx, chorus) {
    const line = lines[idx], surf = plan.on[0], X = SURF[surf];
    return { shot: layoutOf(plan, X), surf, voice: plan.book ? plan.voice : X.v || plan.voice, chorus: chorus.some(c => line.start >= c.start - .05 && line.start < c.end), enter: plan.book ? plan.enter : X.e || plan.enter };
  }
  // 줄을 폭이 고르게 n행으로 나눈다
  function rowsOf(ws, n, gap) {
    n = Math.min(n, ws.length); const total = ws.reduce((s, w) => s + w.w + gap, 0), rows = [[]]; let acc = 0;
    ws.forEach((w, i) => { if (rows[rows.length - 1].length && rows.length < n && (acc + w.w / 2 > total * rows.length / n || ws.length - i <= n - rows.length)) rows.push([]); rows[rows.length - 1].push(w); acc += w.w + gap; });
    return rows;
  }
  // 단어 자리와 크기를 계산한다. ws: [{w, h}] (기본 크기에서 잰 값). 돌려주는 값: {f: 크기 배율, x, y: 중심, r: 기울기}
  function arrange(shot, words, W, H, gap, o = {}) {
    const ws = words.map((w, i) => ({ ...w, i })), n = ws.length, big = o.chorus ? (o.even ? 1.1 : 1.14) : 1, lean = o.lean || 1, maxW = W * .78, maxH = H * (o.room || .5), LD = o.lead || 1, line1 = shot === 'line1', total = ws.reduce((s, w) => s + w.w, 0) + gap * (n - 1), lh = Math.max(...ws.map(w => w.h)), out = new Array(n), marks = [];
    const wide = r => r.reduce((s, w) => s + w.w, 0) + gap * (r.length - 1);
    const count = line1 ? 1 : Math.max(1, Math.min(shot === 'line2' ? 2 : o.rows || 4, Math.ceil(total * (o.even ? 1.12 : 1) / (W * (o.even ? .58 : .5))))), low = o.rows === 2;
    if (shot === 'block3') { shot = n > 3 ? 'stack3' : 'line'; } if (shot === 'tilted' || shot === 'line2' || line1) shot = 'line';
    // 행마다 배율(f)과 밀기(dx)를 받아 가운데에 쌓는다
    const stack = (rows, fs, dxs, lead = 1, align = 0) => {
      let hs = rows.map((r, i) => lh * fs[i] * Math.max(lead, LD)), ext = Math.max(...rows.map((r, i) => wide(r) * fs[i] + Math.abs(dxs[i]) * 2)), k = Math.min(1, maxW / ext, maxH / hs.reduce((a, b) => a + b, 0));
      hs = hs.map(h => h * k); const sum = hs.reduce((a, b) => a + b, 0), blockW = Math.max(...rows.map((r, i) => wide(r) * fs[i] * k)); let y = H / 2 - sum / 2;
      rows.forEach((r, ri) => { const f = fs[ri] * k, rw = wide(r) * f; let x = align ? W / 2 - blockW / 2 + (align > 0 ? 0 : blockW - rw) : W / 2 - rw / 2 + dxs[ri] * k; marks.push({ x, y: y + hs[ri] / 2, w: rw, h: lh * f, first: r[0].i, last: r[r.length - 1].i }); r.forEach(w => { out[w.i] = { f, x: x + w.w * f / 2, y: y + hs[ri] / 2, r: 0 }; x += (w.w + gap) * f; }); y += hs[ri]; });
    };
    const fit = (rows, target, cap = 1.7) => { if (o.even) { cap = 1.12 * big; target = W * .72; } // 글자 크기를 줄마다 바꾸지 않는다. 넘칠 때만 줄인다
      const f = Math.min(cap, target / Math.max(...rows.map(wide))); return rows.map(() => f); }, zero = r => r.map(() => 0);
    if (shot === 'block' || shot === 'tower') {
      const rows = shot === 'tower' ? ws.map(w => [w]) : rowsOf(ws, low ? 2 : Math.max(2, Math.min(4, Math.round(n / 2.4))), gap), t = W * (shot === 'tower' ? .36 : .5) * big, raw = rows.map(r => t / wide(r)), min = Math.min(...raw);
      stack(rows, raw.map(f => Math.min(f, min * 2.1, 2.4)), zero(rows), .94);
    } else if (shot === 'stack3') {
      const rows = rowsOf(ws, low ? 2 : Math.min(3, Math.max(2, Math.round(n / 3))), gap); stack(rows, fit(rows, W * .5 * big, 1.3), zero(rows));
    } else if (shot === 'duo') {
      const rows = rowsOf(ws, 2, gap), top = o.seed & 1; stack(rows, rows.map((r, i) => Math.min(i === top ? 1.75 : .72, W * (i === top ? .66 : .4) / wide(r)) * big), zero(rows), 1.02);
    } else if (shot === 'stair') {
      const rows = rowsOf(ws, n < 3 ? 1 : low ? 2 : Math.min(3, Math.max(2, count)), gap), step = W * .07 * lean; stack(rows, fit(rows, W * .46 * big, 1.35), rows.map((_, i) => (i - (rows.length - 1) / 2) * step), 1.02);
    } else if (shot === 'left') {
      const rows = rowsOf(ws, o.even ? count : low ? 2 : Math.max(2, count), gap); stack(rows, fit(rows, W * .5 * big, 1.25), zero(rows), 1.02, lean);
    } else if (shot === 'split') {
      const rows = rowsOf(ws, 2, gap), d = W * .055 * lean; stack(rows, fit(rows, W * .52 * big, 1.35), [-d, d], 1.32); const a = marks[0], b = marks[1]; if (b) marks.rule = { x: W / 2, y: (a.y + b.y) / 2, w: Math.max(a.w, b.w) * .9 };
    } else if (shot === 'wide') { // 한 줄을 화면 폭으로 넓게 벌린다
      const f = Math.min(1.5, W * .74 / total, maxH / lh), room = Math.max(0, Math.min(W * .74 - total * f, W * .09 * (n - 1))), g = n > 1 ? room / (n - 1) : 0; let x = W / 2 - (total * f + g * (n - 1)) / 2;
      ws.forEach(w => { out[w.i] = { f, x: x + w.w * f / 2, y: H / 2, r: 0 }; x += (w.w + gap) * f + g; });
    } else if (shot === 'arc' || shot === 'ring') { // 활 모양으로 휜다. ring은 더 많이 휜다
      const bend = (shot === 'ring' ? 1.5 : .72) * Math.min(1, total / (W * .5)) , f = Math.min(1.3 * big, W * (shot === 'ring' ? .66 : .7) / total, maxH * .62 / lh), len = total * f, R = len / bend, up = shot === 'ring' && o.seed & 2 ? -1 : 1; let s = -len / 2;
      ws.forEach(w => { const mid = s + w.w * f / 2, a = mid / R; out[w.i] = { f, x: W / 2 + Math.sin(a) * R, y: H / 2 + up * ((1 - Math.cos(a)) * R - (1 - Math.cos(bend / 2)) * R / 2), r: up * a * 57.2958 }; s += (w.w + gap) * f; });
    } else {
      const rows = rowsOf(ws, shot === 'echo' ? 1 : low ? Math.min(2, count) : count, gap); stack(rows, fit(rows, W * ({ echo: .62, bar: .46, tape: .44, frame: .46, plane: .6, tilt: .52 }[shot] || .56) * big, { bar: 1, tape: 1, frame: 1.1, echo: 1.5 }[shot] || 1.35), shot === 'tape' ? rows.map((_, i) => (i % 2 ? 1 : -1) * W * .02 * (rows.length > 1) * lean) : zero(rows), { bar: 1.3, tape: 1.36 }[shot] || 1.02);
      if (shot === 'tape') marks.forEach((m, i) => { m.r = (i % 2 ? 1.6 : -2.2) * lean; ws.filter(w => w.i >= m.first && w.i <= m.last).forEach(w => { const p = out[w.i], a = m.r / 57.2958; p.y += (p.x - (m.x + m.w / 2)) * Math.tan(a); p.r = m.r; }); });
    }
    return { pos: out, marks };
  }
  return { BOOK, inkOf, INK, MOODINK, STEADY, SKY, sky, CLASSIC, AS, SURF, WORLD, SETS, VOICES, ENTERS, EXITS, HOLDS, SHOTS, MOODS, TABLE, direct, shotOf, arrange, rowsOf, flatKey };
})();
if (typeof module !== 'undefined') module.exports = DIR;
