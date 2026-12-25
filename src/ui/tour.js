// 처음 켰을 때 나오는 안내. 설정과 트레이 메뉴에서 다시 볼 수 있다
const $ = id => document.getElementById(id), pages = [...document.querySelectorAll('article')];
let step = 0, last = null;
function go(n) {
  step = Math.max(0, Math.min(pages.length - 1, n)); document.body.dataset.step = step; document.body.dataset.name = ['hello', 'play', 'where', 'mini', 'fit', 'keys', 'help'][step]; pages.forEach((p, i) => p.classList.toggle('on', i === step));
  $('steps').textContent = `${step + 1} / ${pages.length}`; $('prev').hidden = !step; $('skip').hidden = step === pages.length - 1; $('next').textContent = step === pages.length - 1 ? '시작하기' : '다음';
}
function settings(s) {
  // 단축키를 직접 눌러 본 줄에 표시한다
  if (last && document.body.dataset.name === 'keys') for (const k of ['mode', 'scene', 'shown', 'mini']) if (last[k] !== s[k]) document.querySelector(`li[data-k=${k}]`).classList.add('ok');
  last = s; document.querySelectorAll('[data-r]').forEach(r => { if (r !== document.activeElement) r.value = s[r.dataset.r]; }); $('pc').style.setProperty('--big', s.size); $('online').checked = s.online; document.body.dataset.mode = s.mode; document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-checked', b.dataset.m === s.mode));
}
function track(t) {
  const [b, small] = $('now').firstElementChild.children; $('now').classList.toggle('ok', !!t); document.body.classList.toggle('song', !!(t && t.thumb)); $('demo').hidden = !!t;
  b.textContent = t ? t.title : '노래를 기다리고 있어요'; small.textContent = t ? (t.demo ? '데모를 틀고 있어요' : `${t.artist}, 잘 연결됐어요`) : '지금 틀 노래가 없으면 데모를 보세요';
  if (t && t.thumb) document.querySelector('#back img').src = 'data:image/*;base64,' + t.thumb;
}
$('next').addEventListener('click', () => step === pages.length - 1 ? close() : go(step + 1)); $('prev').addEventListener('click', () => go(step - 1)); $('skip').addEventListener('click', () => close());
$('demo').addEventListener('click', () => glow.action('demo')); $('online').addEventListener('change', e => glow.set('online', e.target.checked));
document.querySelectorAll('[data-r]').forEach(r => r.addEventListener('input', () => glow.set(r.dataset.r, Number(r.value)))); $('scene').addEventListener('click', () => glow.action('scene'));
document.querySelectorAll('#modes button').forEach(b => b.addEventListener('click', () => glow.action(b.dataset.m)));
addEventListener('keydown', e => { if (e.ctrlKey || e.altKey || e.target.type === 'range') return; if (e.key === 'ArrowRight') go(step + 1); if (e.key === 'ArrowLeft') go(step - 1); });
glow.on('settings', settings); glow.on('track', track); glow.miniNow().then(n => { settings(n.settings); track(n.track); });
go(0);
