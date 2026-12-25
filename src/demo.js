// 음악 없이 확인하는 데모 (가사는 직접 쓴 예시)
const { parseLrc } = require('./lyrics');
const lrc = `[00:02.20] Late night love is on my mind
[00:05.00] Driving through the city lights
[00:07.80] 별이 쏟아지는 밤에
[00:10.40] 너와 음악을 듣고 있어
[00:13.20] Dance with me until the fire dies
[00:16.40] Glow
[00:18.00]`;
module.exports = { title: 'Glow', artist: 'LyricGlow 데모', duration: 20, lines: parseLrc(lrc) };
