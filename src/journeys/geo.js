// Sphere maths, land shapes and the distance-to-coast field that lets the sea be engraved around the land.
import * as THREE from 'three';
import {LAKES} from './chart.js';
import {coastRings} from './sea.js';
import {canPaint} from '../maker/picture.js';
export const R=100,D2R=Math.PI/180;
export const dir=(lat,lon,v=new THREE.Vector3())=>{const a=lat*D2R,o=lon*D2R,c=Math.cos(a);return v.set(c*Math.cos(o),Math.sin(a),-c*Math.sin(o))};
export const latlon=v=>[Math.asin(Math.max(-1,Math.min(1,v.y)))/D2R,Math.atan2(-v.z,v.x)/D2R];
export const slerp=(a,b,t,o=new THREE.Vector3())=>{const w=a.angleTo(b);if(w<1e-6)return o.copy(a).lerp(b,t).normalize();const s=Math.sin(w),p=Math.sin((1-t)*w)/s,q=Math.sin(t*w)/s;return o.set(a.x*p+b.x*q,a.y*p+b.y*q,a.z*p+b.z*q).normalize()};
export const north=(n,o=new THREE.Vector3())=>o.set(-n.x*n.y,1-n.y*n.y,-n.z*n.y).normalize();
export const east=(n,o=new THREE.Vector3())=>o.set(n.z,0,-n.x).normalize();
// closed smooth curve through rough lake points
export const round=(p,closed,n=6)=>{const out=[],N=p.length,at=i=>closed?p[(i+N)%N]:p[Math.max(0,Math.min(N-1,i))];for(let i=0;i<(closed?N:N-1);i++){const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2);for(let k=0;k<n;k++){const t=k/n,f=j=>.5*((2*b[j])+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);out.push([f(0),f(1)])}}if(!closed)out.push(p[N-1]);return out};
export const lakes=LAKES.map(l=>round(l,true,5));
// one polygon to a ring; the Caspian is a hole, which the even-odd rule cuts out
export const landRings=()=>coastRings().map(r=>[r]);

// Runs inside a worker, so it must not touch anything outside itself.
function field(a,w,h,latTop,dy,wrap){
 const INF=1e12,out=new Uint16Array(w*h),pad=wrap?Math.min(128,w>>2):0,W=w+pad*2,n=Math.max(W,h),f=new Float64Array(n),d=new Float64Array(n),z=new Float64Array(n+1),v=new Int32Array(n);
 const one=(N,c)=>{let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let q=1;q<N;q++){let s;for(;;){const r=v[k];s=(f[q]-f[r]+c*c*(q*q-r*r))/(2*c*c*(q-r));if(s<=z[k]&&k>0)k--;else break}k++;v[k]=q;z[k]=s;z[k+1]=INF}k=0;for(let q=0;q<N;q++){while(z[k+1]<q)k++;const r=q-v[k];d[q]=c*c*r*r+f[v[k]]}};
 const fb=new Float32Array(1),ib=new Uint32Array(fb.buffer),half=x=>{fb[0]=x;const b=ib[0],s=b>>>16&0x8000,e=(b>>>23&255)-112,m=b&0x7fffff;return e<=0?(e<-10?s:s|((m|0x800000)>>(14-e))):e>30?s|0x7bff:s|e<<10|m>>13};
 const pass=inv=>{const g=new Float32Array(w*h);for(let x=0;x<w;x++){for(let y=0;y<h;y++){let c=a[y*w+x]/255;if(inv)c=1-c;f[y]=c<=0?1e9:c>=1?0:Math.max(0,.5-c)**2}one(h,1);for(let y=0;y<h;y++)g[y*w+x]=d[y]}
  for(let y=0;y<h;y++){const c=Math.max(.05,Math.cos((latTop-(y+.5)*dy)*Math.PI/180)),o=y*w;for(let x=0;x<W;x++)f[x]=g[o+(x-pad+w)%w];one(W,c);for(let x=0;x<w;x++)g[o+x]=Math.sqrt(d[x+pad])}return g};
 const sea=pass(false),land=pass(true);for(let i=0;i<w*h;i++)out[i]=half(Math.max(-30,Math.min(30,(sea[i]-land[i])*dy)));return out}

let worker=null,jobs=new Map(),seq=0;
function run(a,w,h,top,dy,wrap,sync){
 if(sync)return field(a,w,h,top,dy,wrap);
 return new Promise(res=>{const local=()=>res(field(a,w,h,top,dy,wrap));try{if(!worker){const u=URL.createObjectURL(new Blob(['const field='+field.toString()+';onmessage=e=>{const m=e.data,o=field(m.a,m.w,m.h,m.top,m.dy,m.wrap);postMessage({id:m.id,o},[o.buffer])}'],{type:'text/javascript'}));worker=new Worker(u);worker.onmessage=e=>{jobs.get(e.data.id)?.ok(e.data.o);jobs.delete(e.data.id)};worker.onerror=()=>{worker=null;for(const j of jobs.values())j.no();jobs.clear()}}
  const id=++seq;jobs.set(id,{ok:res,no:local});worker.postMessage({id,a,w,h,top,dy,wrap})}catch{local()}})}
export const stopWorker=()=>{worker?.terminate();worker=null;jobs.clear()};
// The same shapes, counted row by row, for a browser that does not let a page read a picture back
function fill(w,h,rings){const a=new Uint8Array(w*h),rows=Array.from({length:h},()=>[]),px=x=>Math.max(0,Math.min(w,Math.round(x)));for(const r of rings)for(let i=0;i<r.length;i++){const[ax,ay]=r[i],[bx,by]=r[(i+1)%r.length],end=Math.min(h,Math.ceil(Math.max(ay,by)-.5));for(let y=Math.max(0,Math.ceil(Math.min(ay,by)-.5));y<end;y++)rows[y].push(ax+(y+.5-ay)*(bx-ax)/(by-ay))}
 rows.forEach((X,y)=>{X.sort((p,q)=>p-q);for(let i=0;i+1<X.length;i+=2)a.fill(255,y*w+px(X[i]),y*w+px(X[i+1]))});return a}
function raster(w,h,[x0,y0,x1,y1],polys){
 if(!canPaint()){const to=([x,y])=>[(x-x0)*w/(x1-x0),(y1-y)*h/(y1-y0)],turns=x1-x0===360?[0,-360,360]:[0],land=fill(w,h,polys.flatMap(p=>p.flatMap(r=>turns.map(k=>r.map(([x,y])=>to([x+k,y])))))),wet=fill(w,h,lakes.map(l=>l.map(([la,lo])=>to([lo,la]))));return land.map((v,i)=>wet[i]?0:v)}
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true}),sx=w/(x1-x0),sy=h/(y1-y0);const ring=(r,ll)=>{for(let i=0;i<r.length;i++){const X=((ll?r[i][1]:r[i][0])-x0)*sx,Y=(y1-(ll?r[i][0]:r[i][1]))*sy;i?g.lineTo(X,Y):g.moveTo(X,Y)}g.closePath()};
 g.fillStyle='#fff';g.beginPath();for(const p of polys)for(const r of p){ring(r);if(x1-x0===360&&r.some(q=>Math.abs(q[0])>180.01)){ring(r.map(q=>[q[0]-360,q[1]]));ring(r.map(q=>[q[0]+360,q[1]]))}}g.fill('evenodd');g.globalCompositeOperation='destination-out';g.beginPath();for(const l of lakes)ring(l,true);g.fill();
 const d=g.getImageData(0,0,w,h).data,a=new Uint8Array(w*h);for(let i=0;i<a.length;i++){const v=d[i*4+3];a[i]=v<16?0:v>239?255:v}/* a browser's noise is not a coast */c.width=c.height=1;return a}
export function sdfTexture(d,w,h,wrap){const t=new THREE.DataTexture(d,w,h,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=wrap?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.unpackAlignment=1;t.generateMipmaps=false;t.needsUpdate=true;return t}
export function worldField(polys,w,sync){const h=w/2,b=[-180,-90,180,90],a=raster(w,h,b,polys);const r=run(a,w,h,90,180/h,true,sync);return sync?sdfTexture(r,w,h,true):r.then(d=>sdfTexture(d,w,h,true))}
const frames=new Map(),frameOf=p=>{let f=frames.get(p);if(!f){f=[1e9,1e9,-1e9,-1e9];for(const q of p[0]){f[0]=Math.min(f[0],q[0]);f[1]=Math.min(f[1],q[1]);f[2]=Math.max(f[2],q[0]);f[3]=Math.max(f[3],q[1])}frames.set(p,f)}return f};
// a finer field for one part of the world, drawn when the eye comes close to it
export function regionField(polys,box,ppd){const[x0,y0,x1,y1]=box,w=Math.round((x1-x0)*ppd),h=Math.round((y1-y0)*ppd),near=[];for(const p of polys){const f=frameOf(p);if(f[3]<y0||f[1]>y1)continue;for(const k of[0,-360,360])if(f[0]+k<x1&&f[2]+k>x0)near.push(k?p.map(r=>r.map(q=>[q[0]+k,q[1]])):p)}return run(raster(w,h,box,near),w,h,y1,1/ppd,false,false).then(d=>sdfTexture(d,w,h,false))}
// every coast edge as pairs of points. Lite skips the smallest steps.
export function coastEdges(polys,lite){const seg=[],cut=x=>Math.abs(Math.abs(x)-180)<.03;const add=(a,b)=>{if(cut(a[0])&&cut(b[0]))return;seg.push(a[1],a[0],b[1],b[0])};
 for(const p of polys)for(const r of p){let last=r[0];for(let i=1;i<r.length;i++){if(r[i][1]<-84)continue;if(lite&&i<r.length-1&&Math.hypot(r[i][0]-last[0],r[i][1]-last[1])<.035)continue;add(last,r[i]);last=r[i]}}
 for(const l of lakes)for(let i=0;i<l.length;i++)seg.push(...l[i],...l[(i+1)%l.length]);return seg}
