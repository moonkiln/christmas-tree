import { arrange } from '../synth.js';

// 《友谊地久天长》：守夜时用轻柔版循环，零点用带钟声的隆重版
const TUNE = {
  meter: 4, pickup: 1,
  melody: 'C4:1 F4:1.5 F4:.5 F4:1 A4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 F4:.5 A4:1 C5:1 D5:3 D5:1 ' +
    'C5:1.5 A4:.5 A4:1 F4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 D4:.5 D4:1 C4:1 F4:3 ' +
    'D5:1 C5:1.5 A4:.5 A4:1 F4:1 G4:1.5 F4:.5 G4:1 D5:1 C5:1.5 A4:.5 A4:1 C5:1 D5:3 D5:1 ' +
    'C5:1.5 A4:.5 A4:1 F4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 D4:.5 D4:1 C4:1 F4:3',
  chords: '-:1 F:4 C7:4 F:4 Bb:4 F:4 C7:4 Bb:2 C7:2 F:4 F:4 C7:4 F:4 Bb:4 F:4 C7:4 Bb:2 C7:2 F:3',
};

export const SONGS = [
  { ...TUNE, file: 'vigil', bpm: 66, lead: 0.3, bells: false, mix: { lead: 0.5, warm: 0.7, pad: 0.9, harp: 0.8, bass: 0.7 } },
  { ...TUNE, file: 'midnight', bpm: 96, lead: 2.6, bells: true, toll: true, mix: { warm: 1.5, pad: 1.4 } },
];

export const secondsOf = (song) => song.lead + (arrange(song).beats * 60) / song.bpm + 2;

function toll(synth, at, vel) {
  // 大钟的泛音不成整数倍，低音拖得最长
  for (const [ratio, amp, decay] of [[0.5, 0.8, 7], [1, 1, 5.5], [1.19, 0.6, 4], [1.5, 0.4, 3], [2, 0.5, 2.6], [2.74, 0.25, 1.6], [4.1, 0.12, 0.8]]) {
    synth.tone('sine', 174.6 * ratio, at, vel * amp, 0.006, decay, synth.bus);
  }
}

export function perform(synth, song) {
  const spb = 60 / song.bpm;
  for (const e of arrange(song).events) synth.play({ ...e, vel: e.vel * (song.mix[e.type] ?? 1) }, song.lead + e.t * spb, spb);
  if (song.toll) for (let i = 0; i < 12; i++) toll(synth, 0.02 + i * 4 * spb, i ? 0.13 : 0.3);
}
