import {NOW} from './tree.js';
const m=new Map();
export const on=(t,f)=>{if(!m.has(t))m.set(t,new Set());m.get(t).add(f);return()=>m.get(t).delete(f)};
export const emit=(t,d)=>{for(const f of m.get(t)||[])try{f(d)}catch(e){console.error(t,e)}};
export const state={mode:'intro',selected:null,year:NOW,sound:false,reduced:typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches};
export const setMode=n=>{const from=state.mode;if(from===n)return;state.mode=n;document.documentElement.dataset.mode=n;emit('mode',{mode:n,from})};
export const select=id=>{state.selected=id;emit('select',id)};
