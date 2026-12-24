// Turns a list of places into a smooth path over the globe, with timing and camera distance along it.
import * as THREE from 'three';
import {R,dir,slerp} from './geo.js';
import {GLYPHS} from './glyphs.js';
export const SEA=new Set(['ship','steamer']);
export const glyphOf=j=>GLYPHS.includes(j.mode)?j.mode:'ship';
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// smooth curve through keys that never overshoots (Fritsch and Carlson)
export function curve(xs,ys,flat){const n=xs.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((ys[i+1]-ys[i])/Math.max(1e-9,xs[i+1]-xs[i]));m[0]=flat?0:d[0];m[n-1]=flat?0:d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:3*(xs[i+1]-xs[i-1])/((2*(xs[i+1]-xs[i])+(xs[i]-xs[i-1]))/d[i-1]+((xs[i+1]-xs[i])+2*(xs[i]-xs[i-1]))/d[i]);
 return x=>{if(x<=xs[0])return ys[0];if(x>=xs[n-1])return ys[n-1];let i=0;while(x>xs[i+1])i++;const h=xs[i+1]-xs[i],t=(x-xs[i])/h,a=t*t,b=a*t;return(2*b-3*a+1)*ys[i]+(b-2*a+t)*h*m[i]+(3*a-2*b)*ys[i+1]+(b-a)*h*m[i+1]}}
export function buildRoute(j,places){
 // two points on the same spot are one point: a road with no length has no direction
 const ctl=[];let kind=glyphOf(j);j.path.forEach((k,i)=>{const p=places[k],c={v:dir(p.lat,p.lon),key:k,name:p.name,via:!!p.via,stop:!p.via},o=ctl.at(-1),m=j.by?.[i];if(GLYPHS.includes(m))kind=m;c.kind=kind;if(o&&o.v.angleTo(c.v)<2e-5&&(c.via||o.via)){if(c.stop)ctl[ctl.length-1]=c;else o.kind=kind;return}ctl.push(c)});
 let s=0;const at=[0];for(let i=1;i<ctl.length;i++)at.push(s+=ctl[i].v.angleTo(ctl[i-1].v)*R);const total=s;ctl.forEach((c,i)=>c.s=at[i]);
 const raw=(x,o)=>{x=clamp(x,0,total);let i=0;while(i<ctl.length-2&&x>at[i+1])i++;return slerp(ctl[i].v,ctl[i+1].v,(x-at[i])/Math.max(1e-9,at[i+1]-at[i]),o)};
 // round off each bend, but still touch every named stop
 const tmp=new THREE.Vector3(),width=x=>{let i=0;while(i<ctl.length-2&&x>at[i+1])i++;let h=1e9;for(const c of ctl)if(c.stop)h=Math.min(h,Math.abs(c.s-x));const near=x-at[i]<at[i+1]-x?i:i+1;const a=near?at[near]-at[near-1]:1e9,b=near<ctl.length-1?at[near+1]-at[near]:1e9;return Math.min(h*.8,Math.min(a,b)*.42)};
 const pos=[],ss=[];const push=x=>{const h=width(x),v=new THREE.Vector3();if(h<1e-5)raw(x,v);else{for(let k=-6;k<=6;k++){const w=Math.exp(-k*k/14);v.addScaledVector(raw(x+h*k/6,tmp),w)}v.normalize()}pos.push(v);ss.push(x)};
 for(let i=0;i<ctl.length-1;i++){const l=at[i+1]-at[i],n=Math.round(clamp(l/.16,14,110));for(let k=0;k<n;k++)push(at[i]+l*k/n)}push(total);
 // true arc length of the rounded path
 const S=[0];for(let i=1;i<pos.length;i++)S.push(S[i-1]+pos[i].angleTo(pos[i-1])*R);const len=S[S.length-1],toArc=x=>{let a=0,b=ss.length-1;while(b-a>1){const m=a+b>>1;ss[m]<=x?a=m:b=m}return S[a]+(S[b]-S[a])*clamp((x-ss[a])/Math.max(1e-9,ss[b]-ss[a]),0,1)};
 for(const c of ctl)c.s=toArc(c.s);
 const at2=(x,o=new THREE.Vector3())=>{x=clamp(x,0,len);let a=0,b=S.length-1;while(b-a>1){const m=a+b>>1;S[m]<=x?a=m:b=m}return o.copy(pos[a]).lerp(pos[b],(x-S[a])/Math.max(1e-9,S[b]-S[a])).normalize()};
 // legs between named stops: long seas pass quicker for their length, short hops stay readable
 const stops=ctl.filter(c=>c.stop),legs=[];for(let i=1;i<stops.length;i++)legs.push(Math.max(1e-3,stops[i].s-stops[i-1].s));
 const floor=len*.012,w=legs.map(l=>Math.pow(Math.max(l,floor),.5)),W=w.reduce((a,b)=>a+b,0);let c=0;const T=[0,...w.map(x=>(c+=x)/W)];
 const sOf=curve(T,stops.map(p=>p.s),true);T.forEach((t,i)=>stops[i].t=t);
 // never closer than the shores and the places are true
 const lo=clamp(len*.06,3,4.2),hi=clamp(len*.42,4.5,27),kx=[],ky=[];stops.forEach((p,i)=>{const near=Math.min(legs[i-1]??1e9,legs[i]??1e9);kx.push(p.s);const end=i===0||i===stops.length-1;ky.push(Math.log(clamp(Math.min(near*.75,hi*(end?.40:.72)),lo,hi)));if(legs[i]){kx.push(p.s+legs[i]/2);ky.push(Math.log(clamp(legs[i]*.62,lo,hi)))}});
 const dl=curve(kx,ky,false);
 const mid=new THREE.Vector3();for(const p of pos)mid.add(p);mid.normalize();const a=pos[0].angleTo(pos[pos.length-1]);if(a<2.4&&a>.002){const m=pos[0].clone().add(pos[pos.length-1]).normalize();mid.add(m).normalize()}let rad=0;for(const p of pos)rad=Math.max(rad,p.angleTo(mid));
 // what carries them, point by point: j.by says from which point on the path each one starts
 const legsBy=ctl.map(c=>c.kind);
 const glyphAt=x=>{let i=0;while(i<ctl.length-2&&x>ctl[i+1].s)i++;return legsBy[i]};
 const wet=[];for(let i=0;i<ctl.length-1;i++)if(SEA.has(legsBy[i])){const w=wet.at(-1);if(w&&w[1]>=ctl[i].s-1e-6)w[1]=ctl[i+1].s;else if(wet.length<4)wet.push([ctl[i].s,ctl[i+1].s])}
 const seas=[];for(const p of ctl)if(p.via&&p.name&&p.name!==seas.at(-1)?.name)seas.push(p);
 return{j,pos,S,len,stops,seas,at:at2,wet,sOf,distAt:x=>Math.exp(dl(x)),mid,rad,glyphAt,base:clamp(6.5+legs.length*.75+Math.min(5,len*.06)+Math.min(8,len*.016),8,25)}}
