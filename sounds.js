// Soft tones made on the device; no audio files.
const TONES = {
  tap: [[520, 0, 0.05]],
  nav: [[440, 0, 0.06], [660, 0.04, 0.07]],
  save: [[523, 0, 0.12], [659, 0.08, 0.12], [784, 0.16, 0.22]],
  delete: [[330, 0, 0.1], [220, 0.08, 0.16]],
  welcome: [[392, 0, 0.3], [523, 0.12, 0.3], [659, 0.24, 0.3], [784, 0.36, 0.5]],
};
let audio;
export let muted = false;
export const setSound = on => { muted = !on; };

export function play(kind) {
  if (muted || !TONES[kind]) return;
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (!Context) return;
  audio ??= new Context();
  if (audio.state !== 'running') audio.resume();
  for (const [frequency, after, length] of TONES[kind]) {
    const at = audio.currentTime + after, tone = audio.createOscillator(), level = audio.createGain();
    tone.type = 'sine';
    tone.frequency.value = frequency;
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(0.07, at + 0.012);
    level.gain.exponentialRampToValueAtTime(0.0001, at + length);
    tone.connect(level).connect(audio.destination);
    tone.start(at);
    tone.stop(at + length + 0.02);
  }
}
