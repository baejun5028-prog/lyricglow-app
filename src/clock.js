// 플레이어가 가끔만 알려주는 재생 위치를 매끄럽게 이어 주는 시계
class PlaybackClock {
  constructor() { this.key = null; }
  // now, lastUpdated: 밀리초 / position, duration: 초
  update({ key, position, duration, playing, lastUpdated }, now) {
    if (key !== this.key) {
      // 곡이 바뀐 직후에는 이전 곡의 위치가 남아 있을 수 있다
      const stale = this.key !== null && position === this.rawPos && position > 3;
      Object.assign(this, { key, base: stale ? 0 : this._fresh(position, duration, playing, lastUpdated, now), at: now });
    } else if (position !== this.rawPos) {
      const next = this._fresh(position, duration, playing, lastUpdated, now);
      // 작은 흔들림은 무시해 글자가 떨리지 않게 한다. 재생 위치는 늦게 전해지는 쪽으로만 틀리므로, 앞서면 바로 따라간다
      const gap = next - this.at_(now);
      if (!playing || !this.playing || gap > 0.04 || gap < -0.12) { this.base = next; this.at = now; }
    } else if (playing !== this.playing) {
      // 다시 재생할 때는 확인한 순간이 아니라 실제로 재생이 시작된 순간부터 센다
      const late = playing && lastUpdated !== this.rawAt ? Math.max(0, Math.min(1, (now - lastUpdated) / 1000)) || 0 : 0;
      this.base = this.at_(now) + late; this.at = now;
    }
    this.rawPos = position; this.rawAt = lastUpdated; this.playing = playing; this.duration = duration;
    return { position: this.at_(now), at: now, playing };
  }
  _fresh(position, duration, playing, lastUpdated, now) {
    const age = (now - lastUpdated) / 1000;
    if (!playing || !(age > 0) || (duration && position + age > duration + 1) || age > 3600) return position;
    return position + age;
  }
  at_(now) { return this.playing ? this.base + (now - this.at) / 1000 : this.base; }
}
module.exports = { PlaybackClock };
