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
    const text = raw.replace(/\[[^\]]*\]/g, '').replace(/<\d+:[\d.]+>/g, '').trim();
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

function pick(rows, track) {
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

async function findLyrics(raw, fetchFn = fetch) {
  const track = { ...cleanTrack(raw), duration: raw.duration };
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
  if (!hit) return null;
  let vote = agree(rows, track, hit);
  if (vote.split) { // 서로 어긋나면 더 많이 모아서 정한다
    const more = await getJson(`${API}/search?` + new URLSearchParams({ q: `${track.title} ${track.artist}`.trim() }), fetchFn).catch(() => null) || [];
    vote = agree([...rows, ...more], track, hit);
  }
  hit = vote.hit;
  let lines = hit.hasWordSync ? parseLyricsfile(hit.lyricsfile) : [];
  const wordSync = lines.length > 0;
  if (!wordSync) lines = parseLrc(hit.syncedLyrics);
  return lines.length ? { lines, wordSync } : null;
}

module.exports = { cleanTrack, parseLrc, parseLyricsfile, pick, agree, findLyrics, splitWords };
