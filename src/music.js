// 五首公版圣诞颂歌，全部用 Web Audio 实时合成，不依赖任何音频文件。
// 记谱：音名+八度:拍数，R 为休止；和弦：和弦名:拍数，- 为无和弦。

const TANNENBAUM_A = 'F4:.75 F4:.25 F4:1 G4:1 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 Bb4:1 E4:1 G4:1 F4:1';
const TANNENBAUM_AC = 'F:3 F:3 Gm:2 C7:1 C7:1 F:1';
const JINGLE_A = 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5';
const DECK_A = 'D5:1.5 C5:.5 B4:1 A4:1 G4:1 A4:1 B4:1 G4:1 A4:.5 B4:.5 C5:.5 A4:.5 B4:1.5 A4:.5 G4:1 F#4:1 G4:2';
const DECK_AC = 'G:4 G:4 D:2 G:2 G:1 D:1 G:2';

export const SONGS = [
  {
    title: '圣诞树', en: 'O Tannenbaum', bpm: 92, meter: 3, pickup: 1, bells: false,
    melody: 'C4:1 ' + TANNENBAUM_A + ' C4:1 ' + TANNENBAUM_A + ' R:.5 C5:.5 ' +
      'C5:.5 A4:.5 D5:1.5 C5:.5 C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5 Bb4:.5 G4:.5 C5:1.5 Bb4:.5 Bb4:.5 A4:.5 A4:1 C4:1 ' +
      TANNENBAUM_A,
    chords: '-:1 ' + TANNENBAUM_AC + ' F:1 ' + TANNENBAUM_AC + ' F:1 F:3 Gm:3 C7:3 F:3 ' + TANNENBAUM_AC,
  },
  {
    title: '铃儿响叮当', en: 'Jingle Bells', bpm: 176, meter: 4, pickup: 0, bells: true,
    melody: 'G4:1 E5:1 D5:1 C5:1 G4:3 G4:.5 G4:.5 G4:1 E5:1 D5:1 C5:1 A4:4 A4:1 F5:1 E5:1 D5:1 B4:4 G5:1 G5:1 F5:1 D5:1 E5:4 ' +
      'G4:1 E5:1 D5:1 C5:1 G4:4 G4:1 E5:1 D5:1 C5:1 A4:3 A4:1 A4:1 F5:1 E5:1 D5:1 G5:1 G5:1 G5:1 G5:1 A5:1 G5:1 F5:1 D5:1 C5:2 G5:2 ' +
      JINGLE_A + ' E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 ' + JINGLE_A + ' G5:1 G5:1 F5:1 D5:1 C5:4',
    chords: 'C:4 C:4 C:4 F:4 F:4 G:4 G7:4 C:4 C:4 C:4 C:4 F:4 F:4 G:4 G7:4 C:4 ' +
      'C:4 C:4 C:4 C:4 F:4 C:4 D7:4 G:4 C:4 C:4 C:4 C:4 F:4 C:4 G7:4 C:4',
  },
  {
    title: '平安夜', en: 'Silent Night', bpm: 84, meter: 3, pickup: 0, bells: false,
    melody: 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 ' +
      'A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 ' +
      'D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6',
    chords: 'C:12 G7:6 C:6 F:6 C:6 F:6 C:6 G7:6 C:6 C:3 G7:3 C:6',
  },
  {
    title: '祝你圣诞快乐', en: 'We Wish You a Merry Christmas', bpm: 152, meter: 3, pickup: 1, bells: true,
    melody: 'D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 ' +
      'B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2 D4:1 ' +
      'G4:1 G4:1 G4:1 F#4:2 F#4:1 G4:1 F#4:1 E4:1 D4:2 A4:1 B4:1 A4:1 G4:1 D5:1 D4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2',
    chords: '-:1 G:3 C:3 A7:3 D:3 G:3 Em:3 C:1 D7:2 G:3 G:3 D:3 A7:3 D:3 G:3 G:3 C:1 D7:2 G:2',
  },
  {
    title: '装点厅堂', en: 'Deck the Halls', bpm: 144, meter: 4, pickup: 0, bells: true,
    melody: DECK_A + ' ' + DECK_A + ' A4:1.5 B4:.5 C5:1 A4:1 B4:1.5 C5:.5 D5:1 A4:1 B4:.5 C#5:.5 D5:1 E5:.5 F#5:.5 G5:1 F#5:1 E5:1 D5:2 ' +
      'D5:1.5 C5:.5 B4:1 A4:1 G4:1 A4:1 B4:1 G4:1 E5:.5 E5:.5 E5:.5 E5:.5 D5:1.5 C5:.5 B4:1 A4:1 G4:2',
    chords: DECK_AC + ' ' + DECK_AC + ' D:4 G:3 D:1 Bm:2 Em:2 D:1 A7:1 D:2 G:4 G:4 C:2 G:2 G:1 D7:1 G:2',
  },
];

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitchClass = (n, acc) => STEP[n] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0);
const freq = (m) => 440 * 2 ** ((m - 69) / 12);

export function parseMelody(src) {
  let t = 0;
  const notes = [];
  for (const token of src.trim().split(/\s+/)) {
    const m = /^(?:([A-G])([#b]?)(\d)|R):([\d.]+)$/.exec(token);
    if (!m) throw new Error('bad note ' + token);
    const beats = +m[4];
    if (m[1]) notes.push({ t, beats, midi: 12 * (+m[3] + 1) + pitchClass(m[1], m[2]) });
    t += beats;
  }
  return { notes, beats: t };
}

export function parseChords(src) {
  let t = 0;
  const chords = [];
  for (const token of src.trim().split(/\s+/)) {
    const m = /^(?:([A-G])([#b]?)(m?)(7?)|-):([\d.]+)$/.exec(token);
    if (!m) throw new Error('bad chord ' + token);
    const beats = +m[5];
    if (m[1]) {
      const tones = [0, m[3] ? 3 : 4, 7];
      if (m[4]) tones.push(10);
      chords.push({ t, beats, root: pitchClass(m[1], m[2]), tones });
    }
    t += beats;
  }
  return { chords, beats: t };
}

// 把和弦音收拢到指定音区附近，让声部连接平顺
const voice = (chord, low) => chord.tones
  .map((x) => { let n = chord.root + x; while (n < low) n += 12; while (n >= low + 12) n -= 12; return n; })
  .sort((a, b) => a - b);

export function arrange(song) {
  const { notes, beats } = parseMelody(song.melody);
  const { chords } = parseChords(song.chords);
  const events = [];
  const gap = song.meter + (song.meter - ((beats - song.pickup) % song.meter)) % song.meter - song.pickup;
  const passLength = beats + Math.max(gap, 0);
  for (let pass = 0; pass < 2; pass++) {
    const off = pass * passLength;
    for (const n of notes) {
      const strong = (n.t - song.pickup) % song.meter === 0;
      events.push({ t: off + n.t, type: 'lead', midi: n.midi + 12, beats: n.beats, vel: strong ? 1 : 0.8 });
      if (pass) events.push({ t: off + n.t, type: 'warm', midi: n.midi, beats: n.beats, vel: 0.8 });
    }
    for (const c of chords) {
      const tones = voice(c, 55);
      events.push({ t: off + c.t, type: 'bass', midi: 36 + ((c.root + 12) % 12), beats: c.beats, vel: 1 });
      events.push({ t: off + c.t, type: 'pad', tones, beats: c.beats, vel: pass ? 1 : 0.55 });
      const step = song.bpm > 130 ? 1 : 0.5;
      for (let i = 0, b = 0; b < c.beats; b += step, i++) {
        const order = [0, 1, 2, 1];
        const midi = tones[order[i % 4] % tones.length] + (i % 8 > 3 ? 12 : 0);
        events.push({ t: off + c.t + b, type: 'harp', midi, beats: step, vel: i % 2 ? 0.55 : 0.8 });
      }
    }
    if (song.bells) {
      for (let b = 0; b < beats - song.pickup; b += 0.5) {
        events.push({ t: off + song.pickup + b, type: 'sleigh', vel: b % 1 ? 0.4 : 0.9 });
      }
    }
  }
  events.sort((a, b) => a.t - b.t);
  return { events, beats: passLength * 2 };
}

function impulse(ctx, seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const k = i / len;
      lp += ((Math.random() * 2 - 1) - lp) * (0.75 - 0.6 * k);
      d[i] = lp * (1 - k) ** 3.2;
    }
  }
  return buffer;
}

// iPhone 的静音开关会静掉 Web Audio，但不影响媒体播放。
// 新系统直接声明为媒体播放；旧系统循环播放一段无声音频，把页面切到媒体声道。
function silentLoop() {
  const rate = 8000, n = rate, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const text = (at, s) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); v.setUint32(4, 36 + n, true); text(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  text(36, 'data'); v.setUint32(40, n, true);
  new Uint8Array(buf, 44).fill(128);
  const a = document.createElement('audio');
  a.src = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  a.loop = true;
  a.setAttribute('playsinline', '');
  a.setAttribute('x-webkit-airplay', 'deny');
  return a;
}

export class Music {
  constructor(ctx) {
    this.ctx = ctx;
    this.index = 0;
    this.cues = [];
    this.playing = false;
    this.onSong = () => {};

    this.master = ctx.createGain();
    this.master.gain.value = 0.8;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.22;
    this.master.connect(limiter).connect(ctx.destination);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = impulse(ctx, 3.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    this.reverb.connect(wet).connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    this.onState = () => {};
    ctx.addEventListener('statechange', () => this.onState());

    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    else if (matchMedia('(pointer: coarse)').matches) this.channel = silentLoop();

    // 来电、切后台等会打断音频；回到页面或再次触摸时接着放
    // （播放按钮自己会处理，这里跳过，免得刚恢复又被它暂停）
    const wake = (e) => {
      if (!e?.target.closest?.('#play') && this.playing && ctx.state !== 'running') this.unlock();
    };
    for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, wake, true);
    const phone = matchMedia('(pointer: coarse)').matches;
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) wake();
      else if (phone && this.playing) { this.channel?.pause(); ctx.suspend().catch(() => {}); }
      this.tick();
    });
  }

  get audible() { return this.playing && this.ctx.state === 'running'; }

  // 必须在用户手势里同步调用；不等待结果，个别手机浏览器的 resume() 会一直不返回
  unlock() {
    this.channel?.play().catch(() => {});
    this.ctx.resume().catch(() => {});
  }

  start(index = 0) {
    this.playing = true;
    this.unlock();
    this.load(index, 0.15);
    this.timer = setInterval(() => this.tick(), 90);
  }

  load(index, delay) {
    const { ctx } = this;
    if (this.bus) {
      const old = this.bus;
      old.gain.cancelScheduledValues(ctx.currentTime);
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
      setTimeout(() => old.disconnect(), 1500);
    }
    this.cues.length = 0;
    this.index = (index + SONGS.length) % SONGS.length;
    this.song = SONGS[this.index];
    this.score = arrange(this.song);
    this.cursor = 0;
    this.origin = ctx.currentTime + delay;
    this.bus = ctx.createGain();
    this.bus.connect(this.master);
    this.bus.connect(this.reverb);
    this.onSong(this.song);
    this.tick();
  }

  next() { this.load(this.index + 1, 0.5); }

  setPlaying(on) {
    this.playing = on;
    if (on) this.unlock();
    else { this.channel?.pause(); this.ctx.suspend().catch(() => {}); }
  }

  tick() {
    if (!this.playing || !this.score) return;
    const { ctx, song, score } = this;
    const spb = 60 / song.bpm;
    // 后台标签页的定时器会降到每秒一次，提前多排一些音符
    const horizon = ctx.currentTime + (document.hidden ? 2.6 : 0.4);
    while (this.cursor < score.events.length) {
      const e = score.events[this.cursor];
      const at = this.origin + e.t * spb;
      if (at > horizon) return;
      this.cursor++;
      if (at < ctx.currentTime - 0.05) continue;
      this.play(e, Math.max(at, ctx.currentTime), spb);
    }
    if (this.origin + score.beats * spb < horizon) this.load(this.index + 1, 1.6);
  }

  play(e, at, spb) {
    if (e.type === 'lead') {
      this.bell(e.midi, at, 0.2 * e.vel);
      this.cues.push({ at, midi: e.midi - 12, vel: e.vel });
    } else if (e.type === 'warm') this.string([e.midi], at, e.beats * spb, 0.05 * e.vel, 2400, 0.05);
    else if (e.type === 'pad') this.string(e.tones, at, e.beats * spb, 0.03 * e.vel, 1000, 0.3);
    else if (e.type === 'harp') this.pluck(e.midi, at, 0.075 * e.vel);
    else if (e.type === 'bass') this.bass(e.midi, at, e.beats * spb);
    else if (e.type === 'sleigh') this.sleigh(at, 0.035 * e.vel);
  }

  // 返回已经响起、还没有被画面消费的旋律音
  drain() {
    const now = this.ctx.currentTime - (this.ctx.outputLatency || 0);
    const out = [];
    while (this.cues.length && this.cues[0].at <= now) out.push(this.cues.shift());
    return out;
  }

  tone(type, f, at, peak, attack, decay, dest) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay);
    o.connect(g).connect(dest);
    o.start(at);
    o.stop(at + attack + decay + 0.05);
  }

  bell(midi, at, vel) {
    const f = freq(midi);
    for (const [ratio, amp, decay] of [[1, 1, 1.9], [2, 0.32, 1.1], [3.01, 0.16, 0.5], [5.42, 0.07, 0.2]]) {
      if (f * ratio < 14000) this.tone('sine', f * ratio, at, vel * amp, 0.004, decay, this.bus);
    }
  }

  pluck(midi, at, vel) {
    this.tone('triangle', freq(midi), at, vel, 0.006, 0.9, this.bus);
    this.tone('sine', freq(midi) * 2, at, vel * 0.3, 0.004, 0.4, this.bus);
  }

  bass(midi, at, dur) {
    this.tone('sine', freq(midi), at, 0.16, 0.02, Math.min(dur * 1.1, 2.6), this.bus);
    this.tone('triangle', freq(midi + 12), at, 0.05, 0.02, Math.min(dur, 1.6), this.bus);
  }

  string(tones, at, dur, vel, cutoff, attack) {
    const { ctx } = this;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = ctx.createGain();
    const hold = Math.max(at + dur, at + attack);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(vel, at + attack);
    g.gain.setValueAtTime(vel, hold);
    g.gain.linearRampToValueAtTime(0, hold + 0.35);
    filter.connect(g).connect(this.bus);
    for (const m of tones) {
      for (const cents of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = freq(m);
        o.detune.value = cents;
        o.connect(filter);
        o.start(at);
        o.stop(hold + 0.4);
      }
    }
  }

  burst(at, dur, type, from, to, peak, dest) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(filter).connect(g).connect(dest);
    src.start(at, Math.random() * 0.8);
    src.stop(at + dur + 0.02);
  }

  sleigh(at, vel) { this.burst(at, 0.09, 'highpass', 7200, 6400, vel, this.bus); }

  firework() {
    if (!this.playing) return;
    const at = this.ctx.currentTime;
    this.burst(at, 0.9, 'lowpass', 420, 60, 0.32, this.master);
    for (let i = 0; i < 7; i++) this.burst(at + 0.35 + Math.random() * 0.9, 0.04, 'highpass', 3000, 2500, 0.02, this.reverb);
  }

  // 点亮树顶星时的一串上行琶音
  shimmer() {
    if (!this.playing) return;
    const at = this.ctx.currentTime;
    [72, 77, 81, 84, 89, 93, 96].forEach((m, i) => this.bell(m, at + i * 0.07, 0.07));
  }
}
