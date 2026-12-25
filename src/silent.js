// An iPhone in silent mode mutes the sounds a page makes itself, but not a page that is playing a recording, like a video.
// navigator.audioSession can ask for that, but it is ignored inside another site's frame unless the frame may use the microphone.
// So on an iPhone or iPad a silent recording plays along while the sound is on.
export const isApplePhone = (nav = globalThis.navigator) => !!nav && (/iP(hone|ad|od)/.test(nav.userAgent || '') || (/Mac/.test(nav.platform || '') && nav.maxTouchPoints > 1));

// two seconds of silence: 8 bit, one channel, 8000 samples a second
export function silentWav(samples = 16000) {
  const b = new Uint8Array(44 + samples).fill(128), v = new DataView(b.buffer), text = (at, t) => { for (let i = 0; i < t.length; i++) b[at + i] = t.charCodeAt(i); };
  text(0, 'RIFF'); v.setUint32(4, 36 + samples, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); text(36, 'data'); v.setUint32(40, samples, true);
  return b;
}

// returns a switch: true plays the silence, false stops it. The first true has to come from a touch. On other devices it does nothing.
export function createHum() {
  if (!isApplePhone() || typeof document === 'undefined') return () => {};
  let s = ''; for (const c of silentWav()) s += String.fromCharCode(c);
  const a = document.createElement('audio'); a.loop = true; a.preload = 'auto'; a.setAttribute('playsinline', ''); a.setAttribute('x-webkit-airplay', 'deny'); a.disableRemotePlayback = true; a.src = 'data:audio/wav;base64,' + btoa(s);
  return v => { if (!v) a.pause(); else if (a.paused) a.play()?.catch?.(() => {}); };
}
