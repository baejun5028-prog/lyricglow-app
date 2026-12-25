const $ = id => document.getElementById(id), root = document.body.classList, card = $('card');
let clock = null, duration = 0;
const signed = (n, d) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(d);
const press = (e, on) => e.setAttribute('aria-pressed', String(!!on));
function track(t) {
  duration = t ? t.duration : 0; $('title').textContent = t ? t.title : '재생 중인 음악 없음'; $('artist').textContent = t ? t.artist : '음악 앱에서 노래를 틀어 주세요';
  document.querySelectorAll('.art').forEach(i => { i.src = t && t.thumb ? 'data:image/jpeg;base64,' + t.thumb : 'tray.png'; });
  if (!t) at(null);
}
function settings(s) {
  press($('t-power'), s.shown !== false); press($('t-words'), s.words); press($('t-clip'), s.video !== 'off');
  document.querySelectorAll('.seg button').forEach(b => press(b, s.mode === b.dataset.a));
  $('shift').textContent = signed(s.nudged || 0, 1) + '초'; $('lift').textContent = signed(s.mode === 'screen' ? s.y : s.yo, 0);
  document.querySelectorAll('[data-a=slower],[data-a=faster],[data-a=scene]').forEach(b => { b.disabled = !s.song; });
  $('find').hidden = s.online; root.toggle('left', s.miniSide === 'left'); size();
}
function at(c) { clock = c; root.toggle('playing', !!c && c.playing); ring(); }
function ring() { const p = clock && duration ? (clock.position + (clock.playing ? (Date.now() - clock.at) / 1000 : 0)) / duration : 0; $('ball').style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4)); }
const size = () => glow.mini('height', card.offsetHeight);
glow.on('mini', v => { root.toggle('open', v); card.inert = !v; if (!v) document.activeElement?.blur(); });
glow.on('track', track); glow.on('settings', settings); glow.on('clock', at);
glow.miniNow().then(n => { settings(n.settings); track(n.track); at(n.clock); });
setInterval(ring, 1000); new ResizeObserver(size).observe(card);

// 짧게 누르면 열고 접기, 누른 채 움직이면 옮기기
function hold(el, tap) {
  let from = null, moving = false;
  el.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.ic')) return; from = [e.screenX, e.screenY]; moving = false; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (from && !moving && Math.hypot(e.screenX - from[0], e.screenY - from[1]) > 5) { moving = true; glow.mini('grab'); } });
  el.addEventListener('lostpointercapture', () => { if (moving) glow.mini('drop'); from = null; });
  el.addEventListener('click', e => { if (moving) { moving = false; return; } if (tap && !e.target.closest('.ic')) tap(); });
}
hold($('ball'), () => glow.mini('open', true)); hold($('bar'));
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
  if (b.dataset.m === 'close') glow.mini('open', false);
  else if (b.id === 'findon') glow.set('online', true);
  else if (['prev', 'play', 'next', 'quieter', 'louder'].includes(a)) glow.media(a); else if (a) glow.action(a);
});
addEventListener('keydown', e => { if (e.key === 'Escape') glow.mini('open', false); });
