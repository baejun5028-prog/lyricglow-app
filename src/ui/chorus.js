// 반복되는 가사로 후렴 구간을 찾는다. [{start, end}] (초)
function findChorus(lines, title = '') {
  if (!lines || lines.length < 6) return [];
  const norm = s => s.toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const key = lines.map(l => norm(l.words.map(w => w.text).join(' '))), name = norm(title.split(/ - |[([]/)[0]);
  // 짧은 감탄사나 바로 옆줄끼리의 반복은 후렴으로 치지 않는다: 떨어진 곳에서 다시 나온 횟수를 센다
  const seen = {}; key.forEach((k, i) => { const a = seen[k] ??= []; if (k.split(' ').length > 1 || k.length > 5 || k === name) if (!a.length || lines[i].start - a[a.length - 1] > 12) a.push(lines[i].start); });
  const times = key.map(k => seen[k].length), total = lines.length;
  const pick = min => {
    const out = [];
    for (let i = 0; i < total; i++) {
      if (times[i] < min) continue;
      let j = i, last = i; // 사이에 한 줄쯤 다른 가사가 끼어도 이어서 본다
      while (j + 1 < total && lines[j + 1].start - lines[j].start < 12) { j++; if (times[j] >= min) last = j; else if (j - last > 1) break; }
      const n = last - i + 1, sec = lines[last].end - lines[i].start, words = new Set(key.slice(i, last + 1).join(' ').split(' ')).size;
      if ((n >= 2 && sec >= 5 || sec >= 8) && words >= 3) out.push({ start: lines[i].start, end: lines[last].end, a: i, b: last });
      i = last;
    }
    return out;
  };
  const max = Math.max(...times); if (max < 2) return [];
  // 노래 대부분이 반복이면 가장 자주 되풀이되는 부분만 남긴다
  for (let m = 2; m <= max; m++) {
    const s = pick(m), share = s.reduce((x, c) => x + c.b - c.a + 1, 0) / total;
    if (s.length >= 2 && share <= .6) return s.map(({ start, end }) => ({ start, end }));
  }
  return [];
}

// 저음 크기에서 쿵 하는 순간을 찾는다
class BeatFinder {
  constructor() { this.h = []; this.prev = 0; this.last = -1e9; }
  feed(v, now) {
    const h = this.h, rise = v - this.prev; this.prev = v;
    h.push([now, v]); while (h.length && now - h[0][0] > 1500) h.shift();
    if (h.length < 12) return 0;
    const mean = h.reduce((s, x) => s + x[1], 0) / h.length, dev = Math.sqrt(h.reduce((s, x) => s + (x[1] - mean) ** 2, 0) / h.length);
    if (v < .08 || rise < .015 || dev < .012 || v < mean + dev * .9 || now - this.last < 240) return 0;
    this.last = now; return Math.min(1, .55 + (v - mean) * 1.6);
  }
}
if (typeof module !== 'undefined') module.exports = { findChorus, BeatFinder };
