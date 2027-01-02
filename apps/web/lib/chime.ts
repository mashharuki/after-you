let sound: HTMLAudioElement | undefined;

/**
 * 音は、人が押したときに読み込んだものだけが、あとから鳴らせる。何か押されるたびに呼んでおく。
 * Web Audio は使わない。iPhone の Safari で、動いていると答えるのに無音のことがある（WebKit 276687）
 */
export function readyToChime() {
  if (sound) return;
  // 聴いている音楽を止めず、短いお知らせとして鳴らす
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) audioSession.type = 'transient';
  sound = new Audio('/chime.wav');
  sound.load();
}

/** 相手が動いたことを、音と、できる端末では振動で知らせる */
export function chime() {
  navigator.vibrate?.([200, 100, 200]);
  if (!sound) return;
  sound.currentTime = 0;
  sound.play().catch(() => {}); // 音が出せない端末でも、画面は変わる
}

/** 待つ前に、聞こえるかを確かめる */
export function tryChime() {
  readyToChime();
  chime();
}
