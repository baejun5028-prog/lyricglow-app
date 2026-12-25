// 사용자가 직접 넣은 가사 파일(.lrc)을 곡별로 보관한다
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { parseLrc } = require('./lyrics');
const nameOf = key => crypto.createHash('sha1').update(key).digest('hex').slice(0, 20) + '.lrc';
function decode(buf) { // 오래된 한글 가사 파일은 UTF-8이 아닌 경우가 많다
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder(buf[0] === 0xff && buf[1] === 0xfe ? 'utf-16le' : 'euc-kr').decode(buf); }
}
class OwnLyrics {
  constructor(dir) { this.dir = dir; }
  file(key) { return path.join(this.dir, nameOf(key)); }
  has(key) { return !!key && fs.existsSync(this.file(key)); }
  read(key) { if (!this.has(key)) return null; const lines = parseLrc(fs.readFileSync(this.file(key), 'utf8')); return lines && lines.length ? { lines, own: true } : null; }
  add(key, source) { // 시간 표시가 있는 가사인지 먼저 확인하고 복사한다
    if (fs.statSync(source).size > 1e6) return false;
    const text = decode(fs.readFileSync(source)), lines = parseLrc(text); if (!lines || !lines.length) return false;
    fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(this.file(key), text); return true;
  }
  drop(key) { if (this.has(key)) fs.unlinkSync(this.file(key)); }
}
module.exports = { OwnLyrics };
