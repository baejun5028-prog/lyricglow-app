const fields = [...document.querySelectorAll('[data-k]')];
function show(s) {
  fields.forEach(f => { if (f === document.activeElement && f.type === 'range') return; if (f.type === 'checkbox') f.checked = s[f.dataset.k]; else f.value = s[f.dataset.k]; });
  const p = document.getElementById('pin'); p.checked = s.pinned; p.disabled = !s.song; document.getElementById('song').textContent = s.song || '노래를 틀면 쓸 수 있어요'; document.getElementById('pinned').hidden = !s.pinned;
  document.getElementById('power').checked = s.shown !== false;
  const own = document.getElementById('own'); own.disabled = !s.song; own.textContent = s.own ? '넣은 가사 지우기' : '파일 고르기';
  const vid = document.getElementById('video'); vid.disabled = !s.song; vid.textContent = s.videoSet ? '넣은 영상 빼기' : '파일 고르기'; document.querySelectorAll('#link *').forEach(e => { e.disabled = !s.song; });
  const off = !s.custom; document.querySelector('.colors').classList.toggle('off', off); document.querySelectorAll('.colors input').forEach(i => { i.disabled = off; });
}
fields.forEach(f => f.addEventListener('input', () => glow.set(f.dataset.k, f.type === 'checkbox' ? f.checked : f.type === 'range' || 'num' in f.dataset ? Number(f.value) : f.value)));
document.getElementById('tour').addEventListener('click', () => glow.action('tour'));
document.getElementById('scene').addEventListener('click', () => glow.action('scene'));
document.getElementById('video').addEventListener('click', () => glow.action('video'));
document.getElementById('clips').addEventListener('click', () => glow.action('clips'));
document.getElementById('own').addEventListener('click', () => glow.action('lyrics'));
document.getElementById('power').addEventListener('change', () => glow.action('power'));
document.getElementById('pin').addEventListener('change', () => glow.action('pin'));
glow.info().then(({ settings, displays }) => {
  const d = document.querySelector('[data-k=display]');
  displays.forEach(x => d.add(new Option(x.label + (x.primary ? ', 기본' : ''), x.id)));
  if (!displays.some(x => x.id === settings.display)) settings.display = displays.find(x => x.primary).id;
  show(settings);
});
glow.on('settings', s => show({ ...s, display: s.display || document.querySelector('[data-k=display]').value }));

const UPD = { ok: ['최신 버전입니다', ''], idle: ['확인하는 중', ''], dev: ['개발용으로 켜져 있어요', ''], offline: ['인터넷에 연결하지 못했어요', '잠시 뒤 다시 확인합니다'], login: ['GitHub 로그인이 필요해요', '지금 확인을 누르면 로그인 창이 뜹니다'], nogit: ['Git이 없어요', '저장소가 비공개라 Git이 필요합니다'], zip: ['새 압축 파일이 필요해요', '이번 업데이트는 직접 받아야 합니다'] };
async function showUpdate() { const u = await glow.update(), [a, b] = UPD[u.status] || UPD.offline, e = document.getElementById('upd'); e.firstChild.textContent = a; e.lastChild.textContent = b || (u.version ? '버전 ' + u.version : ''); }
document.getElementById('updnow').addEventListener('click', () => { glow.updateNow(); document.getElementById('upd').firstChild.textContent = '확인하는 중'; setTimeout(showUpdate, 5000); });
showUpdate(); setInterval(showUpdate, 5000);
