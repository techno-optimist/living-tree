// Two calendars. Outside the engine every year is a real one. Inside, the drawing was tuned with the ground at 1869 and
// the newest leaves at 2026, so every family's years are fitted to those marks: these are drawn years.
import {TREE,PEOPLE,HOME,PARTNER,NOW,childrenOf} from '../data.js';
const GROUND=1869,TOP=2026,DEEPEST=1482,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const H=Math.min(TREE.heartYear,NOW),FIRST=Math.min(TREE.firstYear,H);
export const LAST=clamp(PEOPLE.reduce((m,p)=>Math.max(m,p.year),H),H,Math.max(H,NOW-1));   // the newest birth we draw at its own height
// below the ground one slope is enough, but nobody may be pressed flat against the bottom
const down=(()=>{if(FIRST>=H)return 2.4;const d=TREE.toDrawn(FIRST);return(GROUND-Math.max(d,DEEPEST))/(H-FIRST)})();
// above it, the children of the heart stand where the trunk opens, whatever century it is, and a young family stays a small
// tree instead of a tall pole. The years since the last birth are left for the leaves to fill in.
const K=[[H,GROUND]];{const up=(TREE.toDrawn(H+10)-GROUND)/10,kids=[...new Set([HOME,PARTNER].filter(Boolean).flatMap(childrenOf))].map(i=>PEOPLE.find(p=>p.id===i).year).filter(y=>y>H).sort((a,b)=>a-b),c=kids[kids.length>>1];
 const put=(y,d)=>{const k=K[K.length-1];if(y>k[0]&&d>k[1])K.push([y,d])};let slope=up>1.15?.85:up;
 if(c!==undefined&&c<=LAST){const d=clamp(GROUND+(c-H)*up,1886,up>1.15?1895:1904);put(c,d);slope=Math.min(slope,(TOP-.5-d)/Math.max(1,LAST-c))}
 const k=K[K.length-1];put(LAST,Math.min(TOP-.5,k[1]+(LAST-k[0])*Math.max(slope,.05)));put(NOW,TOP)}
const along=(x,i,j)=>{for(let n=1;n<K.length;n++)if(x<=K[n][i]){const a=K[n-1],b=K[n];return a[j]+(b[j]-a[j])*(x-a[i])/(b[i]-a[i])}return K[K.length-1][j]};
export const drawn=y=>!Number.isFinite(y)||y>=NOW?TOP:y<=H?Math.max(1480,GROUND-(H-y)*down):along(y,0,1);
export const real=d=>d>=TOP?NOW:d<=GROUND?H-(GROUND-d)/down:along(d,1,0);
export const bornAt=y=>Number.isFinite(y)?drawn(Math.min(y,LAST))>=TOP?GROUND:drawn(Math.min(y,LAST)):GROUND;   // where somebody born in this year stands
// a round year a little before the first of us, where the story of the years begins
export const START=(()=>{const s=NOW-FIRST,u=s>220?50:s>60?10:5,y=Math.floor((FIRST-1)/u)*u;return Math.max(900,Math.min(y,NOW-10))})();
export const tidyYears=(from,to,most)=>{const step=[1,2,5,10,20,50,100,200,500].find(s=>Math.floor(to/s)-Math.ceil(from/s)+1<=most)||1000,out=[];for(let y=Math.ceil(from/step)*step;y<=to;y+=step)out.push(y);return out};
