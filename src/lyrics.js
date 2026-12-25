// 가사 검색(lrclib.net)과 시간 정보 해석
const yaml = require('js-yaml');
const API = 'https://lrclib.net/api';
const HEADERS = { 'User-Agent': 'LyricGlow/1.0' };

const NOISE = /\s*[([【][^)\]】]*(official|video|audio|lyrics?|visuali[sz]er|m\/?v|remaster(ed)?|hd|4k|가사|뮤직비디오|live clip|color coded)[^)\]】]*[)\]】]/gi;

function cleanTrack({ title = '', artist = '' }) {
  let t = title.replace(NOISE, '').replace(/\s*\|.*$/, '').trim();
  let a = artist.replace(/\s*-\s*Topic$/i, '').replace(/\s*VEVO$/i, '').split(' — ')[0].trim();
  const m = t.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (m) {
    // "가수 - 제목" 형식의 유튜브 제목. "제목 - Remastered 2011"은 뒤를 버린다.
    if (/remaster|version|edit|mix|live|from\b|soundtrack/i.test(m[2])) t = m[1];
    else { a = m[1]; t = m[2]; }
  }
  // 가수 '제목' Official MV 형식
  const q = t.match(/^(.{1,60}?)\s+['‘“"]([^'’”"]+)['’”"]\s*(official|m\/?v|lyrics?|audio|teaser|performance|$)/i);
  if (q && q[1].trim()) { a = q[1].replace(/\s*\([^)]*\)/g, '').trim(); t = q[2]; }
  t = t.replace(/\s*[([](feat|ft|with)\.?\s[^)\]]*[)\]]/gi, '').replace(/^["'“‘](.+)["'”’]$/, '$1').trim();
  return { title: t || title, artist: a };
}

function splitWords(text) {
  if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(text) && !/\s\S+\s/.test(text)) {
    return [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(text)].map(s => s.segment).filter(s => s.trim());
  }
  return text.split(/\s+/).filter(Boolean);
}

// 줄 단위 시간만 있을 때 단어 길이에 비례해 시간을 나눈다
function spreadWords(text, start, end) {
  const words = splitWords(text);
  const weight = w => 1 + (/[가-힣\u3040-\u30ff\u4e00-\u9fff]/.test(w) ? w.length * 0.9 : (w.match(/[aeiouy]+/gi) || [1]).length * 1.1);
  const total = words.reduce((s, w) => s + weight(w), 0) || 1;
  const span = Math.min((end - start) * 0.82, total * 0.22);
  let t = start;
  return words.map(w => { const r = { text: w, t }; t += (span * weight(w)) / total; return r; });
}

function finish(lines) {
  lines.sort((a, b) => a.start - b.start);
  const out = [];
  lines.forEach((l, i) => {
    if (!l.text.trim() || /^[♪♫\s]+$/.test(l.text)) return;
    const next = lines[i + 1] ? lines[i + 1].start : l.start + 6;
    const words = l.words && l.words.length ? l.words : spreadWords(l.text, l.start, Math.max(next, l.start + 0.3));
    const sungEnd = Math.max(l.end || 0, words[words.length - 1].t + 0.6);
    out.push({ start: Math.min(l.start, words[0].t), end: Math.max(l.start + 0.2, Math.min(next, sungEnd + 2.5)), words });
  });
  return out;
}

function parseLrc(lrc) {
  const lines = [];
  for (const raw of (lrc || '').split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    if (!stamps.length) continue;
    const full = raw.replace(/\[[^\]]*\]/g, '').replace(/<\d+:[\d.]+>/g, '').trim(), text = /^[^^]*[가-힣\u3040-\u30ff][^^]*\^/.test(full) ? full.split('^')[0].trim() : full; // '원문^번역' 꼴
    for (const s of stamps) lines.push({ start: +s[1] * 60 + +s[2], text });
  }
  return finish(lines);
}

function parseLyricsfile(src) {
  let doc;
  try { doc = yaml.load(src, { schema: yaml.JSON_SCHEMA }); } catch { return []; }
  if (!doc || !Array.isArray(doc.lines)) return [];
  const lines = [];
  for (const l of doc.lines) {
    if (typeof l.start_ms !== 'number') continue;
    const words = [];
    let glue = false;
    for (const w of l.words || []) {
      const text = String(w.text ?? '');
      if (!text.trim()) { glue = false; continue; }
      if (typeof w.start_ms !== 'number') continue;
      // 공백 없이 이어지는 조각은 한 단어로 합친다
      if (glue && !/^\s/.test(text) && words.length) words[words.length - 1].text += text.trim();
      else words.push({ text: text.trim(), t: w.start_ms / 1000 });
      glue = !/\s$/.test(text) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(text);
    }
    lines.push({ start: l.start_ms / 1000, end: (l.end_ms || 0) / 1000, text: String(l.text ?? ''), words });
  }
  return finish(lines);
}

const norm = s => (s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]/gu, '');
const similar = (a, b) => { a = norm(a); b = norm(b); return !!a && !!b && (a.includes(b) || b.includes(a)); };

// ── 가사의 언어 ──
// 같은 제목으로 한국어판, 일본어판, 영문 발음 표기, 번역이 섞여 올라온다. 먼저 그 노래의 언어를 정하고 그 안에서만 고른다
const HANGUL = /[가-힣]/, KANA = /[\u3040-\u30ff]/, HAN = /[\u4e00-\u9fff]/, NATIVE = ['ko', 'ja', 'zh'];
const KO_SOUND = /eu[lnmrk]|eo[nsbmktl]|yeon|igeon|euda|oreu|eopp?s|yeo|jeo|geo|neo|seo|deo|heo|beo|meo|geu|neu|seu|deu|reul|jiman|kka|tta|ppa|ssa|jja|haeyo|hago|haji|hanb|saram|uri(ga|ui|neun)?$|naega|neol|^(nae|nan|nal|na|ni|ne|neo|geu|geot|hae|gat|mal|mam|nun|jom|wae|deo|gin|han|da|dan|modeun|modu|jigeum|oneul|sarang\w*|maeum\w*|anya|aniya|gateun|gati|ije|amu\w*|eodi\w*|itji|jugo|boyeo)$/;
const NOT_KO = /^(neon|video|people|seoul|geometry|george|surgeon|pigeon|dungeon|stereo|rodeo|romeo|museum|petroleum|european|someone|one|none|done|gone|video|videos|da|na|han|dan|nan|ne|ni|gin|mal)$/;
const JA_SOUND = /^(wa|wo|boku\w*|kimi\w*|watashi\w*|anata\w*|kara|made|nai|naku|desu|masu|shite|shita|sono|kono|ano|itsu\w*|kokoro\w*|yume\w*|sekai\w*|ima|mada|motto|zutto|kitto|dake|hitori\w*|futari\w*|kaze|sora|hoshi|yoru|asa|hana|namida|mirai|omoi\w*|koto|mono|toki|demo|nara|nani\w*|doko\w*|dare\w*|ga|ni)$/;
const words = t => (t.toLowerCase().match(/\p{L}+/gu) || []);
const sounds = t => { const w = words(t).filter(x => x.length > 1); if (!w.length) return 0; const ko = w.filter(x => !NOT_KO.test(x) && KO_SOUND.test(x)).length, ja = w.filter(x => JA_SOUND.test(x)).length; return Math.max(ko, ja) / w.length; };
const tongueOfLine = t => HANGUL.test(t) ? 'ko' : KANA.test(t) ? 'ja' : HAN.test(t) ? 'zh' : 'lat';
const plain = r => (r.syncedLyrics || r.plainLyrics || '').split(/\r?\n/).map(l => l.replace(/\[[^\]]*\]|<[^>]*>/g, '').trim()).filter(l => /\p{L}/u.test(l));
function tongue(L) { // ko, ja, zh, lat(영어 등), rom(한국어나 일본어를 영문자로 소리 나는 대로 적은 것)
  if (!L.length) return '';
  const n = { ko: 0, ja: 0, zh: 0, lat: 0 }; L.forEach(l => n[tongueOfLine(l)]++);
  if (n.ko >= L.length * .12 && n.ko >= n.ja) return 'ko'; if (n.ja >= L.length * .12) return 'ja'; if (n.zh >= L.length * .3) return 'zh';
  return sounds(L.join(' ')) >= .17 ? 'rom' : 'lat';
}
const ASKED = [[/japanese|日本語|일본어|일어|\bjp\b|jpn/i, 'ja'], [/korean|한국어|韓国語|\bkr\b|kor ver/i, 'ko'], [/english|영어|英語|\beng\b/i, 'lat'], [/chinese|mandarin|중국어|中文|\bchn\b/i, 'zh']];
function home(rows, track) { // 이 노래의 언어. 제목에 적혀 있으면 그대로, 아니면 올라온 가사가 가장 많은 원어
  const name = `${track.title} ${track.raw || ''}`, asked = ASKED.find(([re]) => re.test(name)); if (asked) return asked[1];
  const mine = rows.filter(r => r && similar(r.trackName, track.title) && (!track.artist || similar(r.artistName, track.artist) || (track.duration && Math.abs(r.duration - track.duration) <= 2)) && !ASKED.some(([re]) => re.test(r.trackName)));
  const n = {}; const has = mine.some(r => NATIVE.includes(tongue(plain(r)))); mine.forEach(r => { let k = tongue(plain(r)); if (k === 'lat' && has && sounds(plain(r).join(' ')) >= .06) k = 'rom'; /* 영어가 많이 섞인 발음 표기 */ if (k) n[k] = (n[k] || 0) + 1; });
  const best = NATIVE.filter(k => n[k]).sort((a, b) => n[b] - n[a])[0];
  if (KANA.test(track.title) && n.ja) return 'ja'; if (HANGUL.test(track.title) && n.ko) return 'ko';
  return best && (n[best] >= (n.lat || 0) || n.rom) ? best : n.lat ? 'lat' : n.rom ? 'rom' : '';
}
// 원문 줄마다 발음 표기 줄이 붙어 있으면 원문만 남긴다
function onlyNative(lines) {
  const T = lines.map(l => l.words.map(w => w.text).join(' ')), native = T.map(t => tongueOfLine(t) !== 'lat'), rom = T.map((t, i) => !native[i] && sounds(t) >= .34);
  const a = native.filter(Boolean).length, b = rom.filter(Boolean).length; return a >= 5 && b >= a * .5 ? lines.filter((l, i) => !rom[i]) : lines;
}
function pick(rows, track) {
  const want = home(rows, track), same = want ? rows.filter(r => r && tongue(plain(r)) === want) : rows;
  return best(same, track) || best(rows, track);
}
function best(rows, track) {
  const ok = rows
    .filter(r => r && (r.syncedLyrics || r.hasWordSync) && similar(r.trackName, track.title))
    .map(r => ({ r, diff: track.duration ? Math.abs(r.duration - track.duration) : 0, artist: !track.artist || similar(r.artistName, track.artist) }))
    // 가수 표기가 다르면(한글/영문) 길이가 거의 같을 때만 받아들인다
    .filter(x => x.artist ? x.diff <= 12 : (track.duration && x.diff <= 2));
  ok.sort((a, b) => (b.artist - a.artist) || ((b.diff <= 2 && b.r.hasWordSync ? 1 : 0) - (a.diff <= 2 && a.r.hasWordSync ? 1 : 0)) || (Math.round(a.diff / 2) - Math.round(b.diff / 2)) || ((b.r.hasWordSync ? 1 : 0) - (a.r.hasWordSync ? 1 : 0)));
  return ok[0] && ok[0].r;
}

// 같은 곡의 가사가 여러 벌이면 시간을 서로 견준다. 혼자 1초 가까이 어긋난 가사는 잘못 맞춘 것이다
const median = a => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : null;
const starts = r => {
  const seen = {};
  return new Map(parseLrc(r.syncedLyrics).map(l => { const k = norm(l.words.map(w => w.text).join('')).slice(0, 14); seen[k] = (seen[k] || 0) + 1; return [k + '#' + seen[k], l.start]; }));
};
function gap(a, b) { // b가 a보다 몇 초 늦은지. 겹치는 줄이 적으면 비교하지 않는다
  const d = []; for (const [k, t] of a) if (b.has(k)) d.push(b.get(k) - t);
  return d.length >= 5 && d.length >= Math.min(a.size, b.size) * .4 ? median(d) : null;
}
const NEAR = .8, COPY = .12;
function agree(rows, track, hit) {
  if (!track.duration || !hit || !hit.syncedLyrics) return { hit, split: false };
  const kinds = []; // 베낀 가사는 한 표로 센다
  for (const r of [hit, ...rows]) {
    if (!r || !r.syncedLyrics || Math.abs(r.duration - track.duration) > 2.5 || !similar(r.trackName, track.title)) continue;
    const at = starts(r); if (at.size < 5) continue;
    if (!kinds.some(k => { const g = gap(k.at, at); return g !== null && Math.abs(g) < COPY; })) kinds.push({ r, at });
  }
  if (!kinds.length || kinds[0].r !== hit) return { hit, split: false };
  for (const k of kinds) { k.gaps = kinds.filter(o => o !== k).map(o => gap(k.at, o.at)).filter(g => g !== null); k.near = k.gaps.filter(g => Math.abs(g) < NEAR); }
  const mine = kinds[0], split = mine.gaps.some(g => Math.abs(g) >= NEAR);
  const best = Math.max(...kinds.map(k => k.near.length)); if (!split || best < 1 || best <= mine.near.length) return { hit, split };
  const sum = k => k.near.reduce((n, g) => n + Math.abs(g), 0);
  return { hit: kinds.filter(k => k.near.length === best).sort((a, b) => sum(a) - sum(b))[0].r, split };
}

async function getJson(url, fetchFn) {
  const res = await fetchFn(url, { headers: HEADERS, signal: AbortSignal.timeout(12000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}

// 가사 사이트에는 '체포하겠어'가 'You're Under Arrest'로만 올라와 있기도 하다. 음원 서비스에 같은 곡의 다른 제목을 물어본다
const EXTRA = /remix|sped ?up|slowed|instrumental|\binst\b|karaoke|acoustic|live\b|cover|piano|\bmr\b|노래방|반주/i;
async function otherNames(track, fetchFn) {
  const term = `${track.title} ${track.artist}`.trim();
  const ask = [
    getJson('https://itunes.apple.com/search?' + new URLSearchParams({ term, entity: 'song', limit: '10' }), fetchFn).then(d => (d.results || []).map(x => ({ title: x.trackName, artist: x.artistName, duration: (x.trackTimeMillis || 0) / 1000 }))),
    getJson('https://api.deezer.com/search?' + new URLSearchParams({ q: term, limit: '10' }), fetchFn).then(d => (d.data || []).map(x => ({ title: x.title, artist: (x.artist || {}).name, duration: x.duration }))),
  ];
  const got = (await Promise.all(ask.map(p => p.catch(() => [])))).flatMap(l => l.slice(0, 5).map((x, i) => ({ ...x, first: !i }))), seen = new Set([norm(track.title) + norm(track.artist)]);
  return got.filter(x => x.title && x.artist && (EXTRA.test(track.title) || !EXTRA.test(x.title)) && (!track.duration || !x.duration || Math.abs(x.duration - track.duration) <= (x.first && similar(x.artist, track.artist) ? 12 : 1.6)))
    .map(x => ({ ...cleanTrack({ title: x.title, artist: x.artist }), duration: track.duration })).filter(x => { const k = norm(x.title) + norm(x.artist); return !seen.has(k) && seen.add(k); }).slice(0, 3);
}
const search = async (o, fetchFn) => await getJson(`${API}/search?` + new URLSearchParams(o), fetchFn) || [];

async function findLyrics(raw, fetchFn = fetch) {
  const track = { ...cleanTrack(raw), duration: raw.duration, raw: raw.title };
  if (!track.title) return null;
  let rows = await getJson(`${API}/search?` + new URLSearchParams({ track_name: track.title, artist_name: track.artist }), fetchFn) || [];
  let hit = pick(rows, track);
  if (!hit) {
    rows = await getJson(`${API}/search?` + new URLSearchParams({ q: `${track.title} ${track.artist}`.trim() }), fetchFn) || [];
    hit = pick(rows, track);
  }
  if (!hit) {
    rows = await getJson(`${API}/search?` + new URLSearchParams({ track_name: track.title }), fetchFn) || [];
    hit = pick(rows, track);
  }
  if (!hit || tongue(plain(hit)) === 'rom') for (const name of await otherNames(track, fetchFn)) { // 다른 나라 제목으로 다시 찾는다
    const more = await search({ track_name: name.title, artist_name: name.artist }, fetchFn).catch(() => []), got = pick(more, name);
    if (got && (!hit || NATIVE.includes(tongue(plain(got))))) { rows = more; hit = got; Object.assign(track, { title: name.title, artist: name.artist }); if (tongue(plain(hit)) !== 'rom') break; }
  }
  if (!hit) return null;
  if (tongue(plain(hit)) === 'rom') { // 발음 표기만 찾았으면 원문 가사를 더 찾아본다
    const [a, b] = await Promise.all([{ q: `${track.title} ${track.artist}`.trim() }, { track_name: track.title }].map(x => getJson(`${API}/search?` + new URLSearchParams(x), fetchFn).catch(() => null)));
    const all = [...rows, ...(a || []), ...(b || [])], better = pick(all, track); if (better && NATIVE.includes(tongue(plain(better)))) { rows = all; hit = better; }
  }
  const said = tongue(plain(hit)); rows = rows.filter(r => r && tongue(plain(r)) === said); // 시간을 견줄 때도 같은 언어끼리
  let vote = agree(rows, track, hit);
  if (vote.split) { // 서로 어긋나면 더 많이 모아서 정한다
    const more = await getJson(`${API}/search?` + new URLSearchParams({ q: `${track.title} ${track.artist}`.trim() }), fetchFn).catch(() => null) || [];
    vote = agree([...rows, ...more.filter(r => r && tongue(plain(r)) === said)], track, hit);
  }
  hit = vote.hit;
  let lines = hit.hasWordSync ? parseLyricsfile(hit.lyricsfile) : [];
  let wordSync = lines.length > 0;
  if (wordSync && NATIVE.includes(said) && tongue(lines.map(l => l.words.map(w => w.text).join(' '))) !== said) { lines = []; wordSync = false; } // 단어별 가사만 발음 표기인 경우
  if (!lines.length) lines = parseLrc(hit.syncedLyrics);
  lines = onlyNative(lines);
  return lines.length ? { lines, wordSync } : null;
}

module.exports = { cleanTrack, parseLrc, parseLyricsfile, pick, agree, tongue, plain, home, findLyrics, splitWords };
