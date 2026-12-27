// A photo to add: drawn again from scratch, so the place, the time and the camera hidden in the file do not come along. The file itself is never sent.
import {shrink} from '../maker/picture.js';
import {MOST, jpeg} from './rules.js';
const bytesOf = src => Uint8Array.from(atob(src.slice(src.indexOf(',') + 1)), c => c.charCodeAt(0));
/** Gives {blob, w, h}: a JPEG, at most 2000 on its longest side and under 2 MB. */
export async function ready(file) {
  for (const side of [MOST.side, 1600, 1200, 800]) {
    const {src} = await shrink(file, side), b = bytesOf(src), j = jpeg(b); if (!j || j.hidden) throw new Error('This browser could not make a clean copy of that photo. Please try another browser.');
    if (b.length < 2e6) return {blob: new Blob([b], {type: 'image/jpeg'}), w: j.w, h: j.h};
  } throw new Error('That photo is too large. Please choose another one.');
}
