let sound: AudioContext | undefined;

/** 音は、人が押したときにだけ使えるようになる。あとで鳴らせるよう、何か押されるたびに呼んでおく */
export function readyToChime() {
  try {
    sound ??= new AudioContext();
    sound.resume().catch(() => {});
  } catch {
    // 音が出せない端末でも、画面は変わる
  }
}

/** 相手が動いたことを、音と、できる端末では振動で知らせる */
export function chime() {
  navigator.vibrate?.([200, 100, 200]);
  if (sound?.state !== 'running') return;
  for (const [after, pitch] of [
    [0, 660],
    [0.18, 880],
  ] as const) {
    const at = sound.currentTime + after;
    const tone = new OscillatorNode(sound, { frequency: pitch });
    const volume = new GainNode(sound, { gain: 0 });
    volume.gain.setValueAtTime(0.3, at);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
    tone.connect(volume).connect(sound.destination);
    tone.start(at);
    tone.stop(at + 0.5);
  }
}
