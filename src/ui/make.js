// The way to "Make your family's tree". If that part cannot open, say so and carry on.
import {h, btn} from './dom.js';
let busy = false;
export async function openMaker(app) {
  if (busy) return; busy = true;
  try { const m = await import('../maker.js'); await m.openMaker(app); }
  catch (e) { console.error(e); const el = h('div', {class: 'ui-oops', role: 'alert'}, h('span', null, 'That page could not open here. Please try another browser.'), btn('Close', () => el.remove(), {class: 'ui-line'})); (document.querySelector('.ui') || document.body).append(el); }
  finally { busy = false; }
}
