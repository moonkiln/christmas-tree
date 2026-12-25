import { SONGS, LEAD_IN, arrange, Synth } from './synth.js';

// 曲子用普通媒体元素播放：iPhone 静音模式会静掉 Web Audio，但不影响媒体播放。
// 灯光所需的旋律时间点从乐谱算出，再对照播放进度触发。
export class Music {
  constructor() {
    this.playing = false;
    this.onSong = () => {};
    this.onState = () => {};
    const el = (this.el = new Audio());
    el.preload = 'auto';
    el.setAttribute('playsinline', '');
    for (const type of ['play', 'playing', 'pause']) el.addEventListener(type, () => this.onState());
    el.addEventListener('ended', () => this.next());
    this.load(0);

    // 来电、切后台等会打断播放；回到页面或再次触摸时接着放
    // （播放按钮自己会处理，这里跳过，免得刚恢复又被它暂停）
    const wake = (e) => {
      if (!e?.target.closest?.('#play') && this.playing && !this.audible) this.resume();
    };
    for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, wake, true);
    const phone = matchMedia('(pointer: coarse)').matches;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) wake();
      else if (phone && this.playing) el.pause();
    });
  }

  get audible() { return this.playing && !this.el.paused; }

  load(index) {
    this.index = index % SONGS.length;
    this.song = SONGS[this.index];
    const spb = 60 / this.song.bpm;
    this.cues = arrange(this.song).events
      .filter((e) => e.type === 'lead')
      .map((e) => ({ at: LEAD_IN + e.t * spb, midi: e.midi - 12, vel: e.vel }));
    this.cursor = 0;
    this.el.src = 'music/' + this.song.file + '.m4a';
  }

  // 必须在用户手势里同步调用
  start() {
    this.playing = true;
    this.onSong(this.song);
    this.resume();
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      this.fx = new Synth(new (window.AudioContext || window.webkitAudioContext)());
      this.fx.ctx.resume().catch(() => {});
    } catch { /* 没有音效也不影响音乐 */ }
  }

  resume() {
    this.el.play().catch(() => this.onState());
    this.fx?.ctx.resume().catch(() => {});
  }

  setPlaying(on) {
    this.playing = on;
    if (on) this.resume();
    else this.el.pause();
  }

  next() {
    this.load(this.index + 1);
    this.onSong(this.song);
    this.setPlaying(true);
  }

  // 返回已经响起、还没有被画面消费的旋律音
  drain() {
    const now = this.el.currentTime, out = [];
    while (this.cursor < this.cues.length && this.cues[this.cursor].at <= now) {
      const cue = this.cues[this.cursor++];
      if (cue.at > now - 0.3) out.push(cue);
    }
    return out;
  }

  firework() { if (this.audible && this.fx?.ctx.state === 'running') this.fx.firework(); }
  shimmer() { if (this.audible && this.fx?.ctx.state === 'running') this.fx.shimmer(); }
  chime(notes, gap) {
    if (!this.audible || this.fx?.ctx.state !== 'running') return;
    notes.forEach((midi, i) => this.fx.bell(midi, this.fx.ctx.currentTime + i * gap, 0.1));
  }
  jingle() { if (this.audible && this.fx?.ctx.state === 'running') this.fx.sleigh(this.fx.ctx.currentTime, 0.07); }
}
