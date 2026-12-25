// 자동 업데이트: GitHub 저장소의 새 코드를 받아 두고, 문제가 있으면 이전 버전으로 돌아간다.
// 이 폴더(shell)는 업데이트로 바뀌지 않는다. 여기를 고치면 SHELL 숫자를 올리고 압축 파일을 새로 보내야 한다.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const { execFile } = require('child_process');
const SHA = /^[0-9a-f]{40}$/;
// tar 안에서 src 폴더와 package.json만 꺼낸다
function untar(buf, out) {
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = zlib.gunzipSync(buf, { maxOutputLength: 200e6 });
  let n = 0, long = '';
  for (let p = 0; p + 512 <= buf.length;) {
    const h = buf.subarray(p, p + 512); if (!h[0]) break;
    const str = (a, b) => { const s = h.subarray(a, b), z = s.indexOf(0); return s.subarray(0, z < 0 ? s.length : z).toString(); };
    const size = parseInt(str(124, 136).trim() || '0', 8), type = String.fromCharCode(h[156] || 48), body = buf.subarray(p + 512, p + 512 + size); p += 512 + Math.ceil(size / 512) * 512;
    if (type === 'x') { const m = /\d+ path=([^\n]+)\n/.exec(body.toString()); if (m) long = m[1]; continue; }
    if (type !== '0') continue;
    const full = long || [str(345, 500), str(0, 100)].filter(Boolean).join('/'), m = /^(?:[^/]+\/)?(src\/.+|package\.json)$/.exec(full); long = '';
    if (!m || m[1].split('/').some(x => x === '..' || x === '' || /[\\:]/.test(x))) continue;
    const f = path.join(out, m[1]); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body); n++;
  }
  return n;
}
function digest(dir, skip) { // 화면(src/ui) 말고 다른 파일이 바뀌었는지 비교한다
  const h = crypto.createHash('sha1');
  (function walk(d, r) { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) { const q = r + '/' + e.name; if (q === skip) continue; if (e.isDirectory()) walk(path.join(d, e.name), q); else h.update(q).update(fs.readFileSync(path.join(d, e.name))); } })(dir, '');
  return h.digest('hex');
}
class Live {
  constructor({ root, base, repo, branch, shell, built, log, open }) {
    Object.assign(this, { root, base, repo, branch, shell, built, openOnly: !!open, log: log || (() => {}) }); this.web = /^https:\/\/github\.com\//.test(repo); this.status = 'idle'; this.at = 0; this.busy = false;
    fs.mkdirSync(root, { recursive: true });
    try { this.s = JSON.parse(fs.readFileSync(path.join(root, 'state.json'), 'utf8')); } catch { this.s = null; }
    if (!this.s || this.s.built !== built) this.s = { built, current: '', good: '', bad: [], tries: 0 }; // 압축 파일을 새로 받았으면 그 버전에서 다시 시작
  }
  save() { const f = path.join(this.root, 'state.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(this.s)); fs.renameSync(f + '.tmp', f); }
  dir(sha = this.s.current) { return sha ? path.join(this.root, sha) : this.base; }
  get version() { return this.s.current || this.built; }
  start() { // 켤 버전을 고른다. 두 번 연달아 제대로 못 켜진 버전은 버린다
    const s = this.s;
    if (s.current && (s.current !== s.good && s.tries >= 2 || !fs.existsSync(path.join(this.dir(), 'src', 'main.js')))) this.reject(s.current);
    if (s.current && s.current !== s.good) s.tries++; this.save(); this.running = s.current; return this.dir(); // 화면만 바뀐 뒤에도 켜져 있는 코드의 폴더는 남겨야 한다
  }
  reject(sha) { const s = this.s; this.log('업데이트 되돌림 ' + sha.slice(0, 7)); s.bad = [sha, ...s.bad].slice(0, 20); s.current = s.good === sha ? '' : s.good; if (s.good === sha) s.good = ''; s.tries = 0; this.save(); }
  accept() { const s = this.s; if (s.good === s.current && !s.tries) return; s.good = s.current; s.tries = 0; this.save(); this.tidy(); }
  tidy() { for (const n of fs.readdirSync(this.root)) if ((SHA.test(n) || /^new-/.test(n)) && n !== this.s.good && n !== this.s.current && !n.endsWith(this.running || '-')) fs.rmSync(path.join(this.root, n), { recursive: true, force: true }); }
  git(args, ask) {
    const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', ...(ask ? {} : { GCM_INTERACTIVE: 'never' }) };
    const places = ['git', ...[process.env.ProgramFiles, process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Programs')].filter(Boolean).map(p => path.join(p, 'Git', 'cmd', 'git.exe'))];
    const run = i => new Promise((ok, no) => execFile(places[i], args, { cwd: this.root, env, windowsHide: true, timeout: ask ? 180000 : 45000, encoding: 'buffer', maxBuffer: 200e6 }, (e, out, err) => {
      if (e && e.code === 'ENOENT') return i + 1 < places.length ? run(i + 1).then(ok, no) : no(Object.assign(new Error('git 없음'), { kind: 'nogit' }));
      e ? no(Object.assign(new Error(String(err).trim().split('\n').pop().slice(0, 160) || e.message), { kind: /auth|credential|username|permission|not found|403|401/i.test(String(err)) ? 'login' : 'offline' })) : ok(out);
    }));
    return run(0);
  }
  async open() { // 공개 저장소면 로그인 없이 최신 번호를 읽는다. 비공개면 null
    if (!this.web || this.closed) return null;
    const r = await fetch(`${this.repo}/info/refs?service=git-upload-pack`, { headers: { 'User-Agent': 'git/2.40 LyricGlow' }, signal: AbortSignal.timeout(10000) });
    if ([401, 403, 404].includes(r.status)) { this.closed = true; return null; } if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { kind: 'offline' });
    const m = new RegExp(`([0-9a-f]{40}) refs/heads/${this.branch}\\n`).exec(await r.text()); return m ? m[1] : null;
  }
  async latest(ask) {
    let sha = await this.open().catch(e => { throw Object.assign(e, { kind: 'offline' }); }); if (sha) return { sha, how: 'web' };
    if (this.openOnly) { this.closed = false; throw Object.assign(new Error('공개 저장소를 읽지 못함'), { kind: 'offline' }); } // 지인용: 로그인도 Git도 묻지 않는다
    sha = String(await this.git(['ls-remote', this.repo, 'refs/heads/' + this.branch], ask)).slice(0, 40); if (!SHA.test(sha)) throw Object.assign(new Error('브랜치 없음'), { kind: 'offline' }); return { sha, how: 'git' };
  }
  async fetch({ sha, how }) {
    let tar;
    if (how === 'web') { const r = await fetch(`https://codeload.github.com/${this.repo.split('/').slice(3).join('/').replace(/\.git$/, '')}/tar.gz/${sha}`, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { kind: 'offline' }); tar = Buffer.from(await r.arrayBuffer()); }
    else {
      const g = path.join(this.root, 'repo'); if (!fs.existsSync(path.join(g, 'HEAD'))) await this.git(['init', '--bare', '-q', g]);
      await this.git(['--git-dir', g, 'fetch', '-q', '--depth', '1', this.repo, 'refs/heads/' + this.branch]); sha = String(await this.git(['--git-dir', g, 'rev-parse', 'FETCH_HEAD'])).trim();
      tar = await this.git(['--git-dir', g, '-c', 'core.autocrlf=false', 'archive', '--format=tar', sha, 'src', 'package.json']);
    }
    if (!SHA.test(sha)) throw new Error('잘못된 번호');
    const tmp = path.join(this.root, 'new-' + sha); fs.rmSync(tmp, { recursive: true, force: true }); untar(tar, tmp);
    if (!fs.existsSync(path.join(tmp, 'src', 'main.js')) || !fs.existsSync(path.join(tmp, 'src', 'ui', 'index.html'))) throw new Error('파일이 모자람');
    const need = JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'), 'utf8')).shell || 1; if (need > this.shell) { fs.rmSync(tmp, { recursive: true, force: true }); throw Object.assign(new Error('새 압축 파일 필요'), { kind: 'zip', sha }); }
    fs.rmSync(this.dir(sha), { recursive: true, force: true }); fs.renameSync(tmp, this.dir(sha)); return sha;
  }
  // 새 버전이 있으면 받아 두고 { ui: 화면만 바뀜 } 을 돌려준다
  async check(ask) {
    if (this.busy) return null; this.busy = true; if (ask) this.closed = false;
    try {
      const v = await this.latest(ask); this.at = Date.now(); this.status = 'ok';
      if (v.sha === this.version || this.s.bad.includes(v.sha) || v.sha === this.zipFor) { if (v.sha === this.zipFor) this.status = 'zip'; return null; }
      const old = this.dir(), sha = await this.fetch(v); if (sha === this.version || this.s.bad.includes(sha)) return null;
      const ui = digest(path.join(old, 'src'), '/ui') === digest(path.join(this.dir(sha), 'src'), '/ui');
      this.s.current = sha; this.s.tries = 0; this.save(); this.log('업데이트 ' + sha.slice(0, 7) + (ui ? ' 화면' : ' 전체')); return { ui, sha };
    } catch (e) { this.status = e.kind || 'offline'; if (e.kind === 'zip') this.zipFor = e.sha; if (e.message !== this.last) this.log('업데이트 ' + e.message); this.last = e.message; return null; }
    finally { this.busy = false; }
  }
}
module.exports = { Live, untar, digest };
