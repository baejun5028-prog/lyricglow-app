// 시작점: 받아 둔 최신 코드를 켜고, 제대로 켜졌는지 지켜본다.
const { app } = require('electron'), fs = require('fs'), path = require('path'), Module = require('module');
const { Live } = require('./live');
const HOME = path.join(__dirname, '..'), pkg = require('../package.json');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  // 내려받은 코드도 함께 들어 있는 부품을 쓰게 한다
  process.env.LG_HOME = HOME; process.env.NODE_PATH = [path.join(HOME, 'node_modules'), process.env.NODE_PATH].filter(Boolean).join(path.delimiter); Module._initPaths();
  const data = app.getPath('userData'), log = m => { try { fs.appendFileSync(path.join(data, 'log.txt'), `${new Date().toISOString()} ${m}\n`); } catch {} };
  let built = ''; try { built = fs.readFileSync(path.join(HOME, 'BUILD'), 'utf8').trim(); } catch {}
  const live = new Live({ root: path.join(data, 'live'), base: HOME, repo: pkg.repo, branch: pkg.branch || 'main', shell: pkg.shell || 1, built, log, open: pkg.open });
  const again = () => { app.relaunch(); app.exit(0); };
  let trial = null, reload = null, on = true, since = 0, fresh = false;
  const fail = why => { log('새 버전 문제: ' + why); clearTimeout(trial); trial = null; fresh = false; const ui = since; live.reject(live.s.current); if (ui && reload) { since = 0; reload(live.dir()); } else again(); };
  const watch = () => { clearTimeout(trial); trial = setTimeout(() => fail('제때 켜지지 않음'), 25000); };
  const tick = async ask => {
    if (trial) return; const r = await live.check(ask); if (!r) return; fresh = true;
    if (r.ui && reload) { since = 1; watch(); reload(live.dir()); } else { try { fs.writeFileSync(path.join(data, 'live', 'fresh'), ''); } catch {} again(); }
  };
  const mark = path.join(data, 'live', 'fresh'); if (fs.existsSync(mark)) { fresh = true; fs.rmSync(mark, { force: true }); }
  global.LG = {
    ui: () => path.join(live.dir(), 'src', 'ui'),
    onReload: f => { reload = f; },
    ready: () => { if (trial) { clearTimeout(trial); trial = setTimeout(() => { trial = null; since = 0; live.accept(); }, 4000); } const f = fresh; fresh = false; return f; }, // 켜지고 4초 동안 문제가 없으면 합격
    broke: m => { if (trial) fail(m); },
    set: v => { on = v; }, check: () => tick(true),
    info: () => ({ status: live.status, version: live.version.slice(0, 7), at: live.at }),
  };
  const dir = live.start();
  if (live.s.current && live.s.current !== live.s.good) { watch(); process.on('uncaughtException', e => { if (trial) fail(e.message); else log('오류 ' + (e.stack || e.message)); }); }
  try { require(path.join(dir, 'src', 'main.js')); } catch (e) { if (!live.s.current) throw e; fail(e.message); }
  app.whenReady().then(() => { setTimeout(() => on && tick(), 6000); setInterval(() => on && tick(), Math.max(30, pkg.every || 30) * 1000); });
}
