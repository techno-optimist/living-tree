// Limbs: living wood, with fine strands of light that run from the roots to the crown.
import * as THREE from 'three';
export const TIME_GLSL=`
vec3 timeColor(float y){
  vec3 c=mix(vec3(.62,.115,.014),vec3(1.,.36,.065),smoothstep(1540.,1740.,y));
  c=mix(c,vec3(1.,.66,.30),smoothstep(1740.,1862.,y));
  c=mix(c,vec3(1.,.78,.46),smoothstep(1862.,1886.,y));
  c=mix(c,vec3(.80,.90,.66),smoothstep(1888.,1922.,y));
  c=mix(c,vec3(.50,.84,.66),smoothstep(1922.,1962.,y));
  return mix(c,vec3(.40,.80,.74),smoothstep(1966.,2010.,y));
}
float fogK(float f){return .018+.5/(f+5.);}
// one slow heartbeat: it gathers in the root tips, meets at the foot of the trunk and opens out through the crown
float beatAt(vec3 p,float w){float s=length(p)*(p.y<0.?-1.:1.),d=w-s;return d<0.?exp(-d*d*.05):exp(-d*.085);}
vec3 sway(vec3 p,float t){float k=smoothstep(7.,42.,p.y)*.34;return vec3(sin(t*.52+p.x*.09+p.y*.05),sin(t*.41+p.z*.1)*.35,cos(t*.47+p.z*.08+p.y*.06))*k;}`;
// A broken number is caught here, before it can reach the glow. sn() is a normalize that survives a zero vector.
export const SAFE_GLSL=`
vec3 sn(vec3 v){return v*inversesqrt(max(dot(v,v),1e-9));}
vec4 safe(vec4 c,float top){if(any(equal(floatBitsToUint(c)&uvec4(0x7f800000u),uvec4(0x7f800000u))))return vec4(0.);return vec4(clamp(c.rgb,0.,top),clamp(c.a,0.,1.));}`;
export const swayJS=(p,t,out)=>{const u=Math.max(0,Math.min(1,(p.y-7)/35)),k=u*u*(3-2*u)*.34;return out.set(p.x+Math.sin(t*.52+p.x*.09+p.y*.05)*k,p.y+Math.sin(t*.41+p.z*.1)*.35*k,p.z+Math.cos(t*.47+p.z*.08+p.y*.06)*k)};

// A cubic B-spline that starts and ends exactly on its end points: curvature never jumps, so no limb has a kink.
class Flow extends THREE.Curve{constructor(p){super();this.p=p}
 getPoint(t,out=new THREE.Vector3()){const p=this.p,n=p.length-1,f=Math.max(0,Math.min(1,t))*n,i=Math.min(n-1,Math.floor(f)),u=f-i,v=1-u,g=(k,a)=>k<0?2*p[0][a]-p[1][a]:k>n?2*p[n][a]-p[n-1][a]:p[k][a];
  const a=v*v*v/6,b=(3*u*u*u-6*u*u+4)/6,c=(-3*u*u*u+3*u*u+3*u+1)/6,d=u*u*u/6,q=k=>a*g(i-1,k)+b*g(i,k)+c*g(i+1,k)+d*g(i+2,k);return out.set(q(0),q(1),q(2))}}
// The marriage thread bows out in front of the bark. Roots are relaxed so none of them coils.
const isBand=l=>l.kind==='pair'&&l.glow>1.4;
function runOf(l){if(isBand(l)){const A=l.pts[0],B=l.pts[l.pts.length-1],a0=Math.atan2(A[2],A[0]),a1=Math.atan2(B[2],B[0]),r0=Math.hypot(A[0],A[2]),r1=Math.hypot(B[0],B[2]);return Array.from({length:11},(_,i)=>{const t=i/10,u=Math.sin(t*Math.PI),a=a0+(a1-a0)*t,r=r0+(r1-r0)*t+Math.pow(u,.8)*1.9;return[Math.cos(a)*r,A[1]+(B[1]-A[1])*t-u*.35,Math.sin(a)*r]})}
 if(l.kind!=='root'||l.pts.length<4)return l.pts;let p=l.pts;for(let k=0;k<7;k++)p=p.map((q,i)=>i&&i<p.length-1?q.map((v,j)=>v*.5+(p[i-1][j]+p[i+1][j])*.25):q);return p}
export function curveOf(l){return new Flow(runOf(l))}

const V=THREE.Vector3,ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
// Work out one limb: its line, frame and thickness. Where it grows on from another limb (j.main) it takes over that limb's
// last ring exactly (place, direction, thickness, grain, colour), so light and bark run through the joint.
function shape(l0,i,q,h,ends,j){const l=ends.r1?{...l0,r1:ends.r1}:ends.stalk?{...l0,r0:.05,r1:.035,glow:.8,y1:l0.y0+9}:l0,P=j&&j.from,main=!!(j&&j.main);const big=Math.max(l.r0,l.r1,l.rm||0),hair=l.kind==='hair',band=isBand(l);const segs=band?40:l.rf?64:Math.max(4,Math.round(l.segs*q.segs*(hair&&l.segs>12?1.7:1)*(hair||l.kind==='trunk'||l.kind==='pair'?1:1.2)));
 let sides=hair?3:l.kind==='pair'?Math.min(l.sides,6):Math.max(5,Math.round((l.rf?l.sides:l.kind==='trunk'?20:Math.min(20,5.5+big*22))*q.sides));if(main&&P.r[P.segs]>.2)sides=P.sides;
 const c=curveOf(l),pts=[];for(let s=0;s<=segs;s++)pts.push(c.getPoint(s/segs));
 const len=()=>{const d=[0];for(let s=1;s<=segs;s++)d.push(d[s-1]+pts[s].distanceTo(pts[s-1]));return d};let run=len(),total=run[segs]||1e-4;
 if(main){const reach=Math.min(total*.5,2.2+P.r[P.segs]*2),d=P.pts[P.segs].clone().sub(pts[0]),turn=P.T[P.segs].clone().sub(pts[1].clone().sub(pts[0]).normalize());for(let s=0;s<=segs;s++){const k=run[s]/reach;pts[s].addScaledVector(d,1-ease(k*.6)).addScaledVector(turn,run[s]*Math.exp(-k*k*3))}}
 const radius=()=>run.map((u,s)=>{const t=s/segs;let r;if(l.rf)r=l.rf(t);else if(l.rm)r=t<.36?l.r0+(l.rm-l.r0)*Math.sin(t/.36*Math.PI/2):l.rm+(l.r1-l.rm)*Math.pow((t-.36)/.64,1.25);else if(band)r=l.r0*(.45+.35*Math.sin(t*Math.PI));else if(hair)r=(l.r0+(l.r1-l.r0)*t)*.62;else{r=l.r0+(l.r1-l.r0)*ease(t);r*=1+.07*Math.sin(t*9+h*30)*Math.sin(t*Math.PI);
   // a limb with nothing before it, or nobody after it, narrows down into that person's light
   if(ends.first)r*=.24+.76*ease(u/Math.min(5,total*.6))}if(ends.last&&!hair)r*=ends.last+(1-ends.last)*ease((total-u)/Math.min(4,total*.5));
   if(P&&!hair)r+=(P.r[P.segs]*(main?1:.6)-l.r0)*(1-ease(u/Math.min(6,total*.55)))*(main||P.r[P.segs]*.6<l.r0?1:0);return Math.max(r,.001)});
 let r=radius();
 // a bend tighter than the limb is thick would fold the bark over itself: ease it open
 if(!hair&&!band&&!l.rf)for(let k=0;k<24;k++){let hit=false;const o=pts.map(p=>p.clone());for(let s=main?2:1;s<segs;s++){const a=o[s].clone().sub(o[s-1]),b=o[s+1].clone().sub(o[s]),la=a.length(),lb=b.length(),turn=Math.acos(Math.max(-1,Math.min(1,a.dot(b)/(la*lb||1))));if(turn*r[s]*1.6>(la+lb)*.5){hit=true;pts[s].copy(o[s-1]).add(o[s+1]).multiplyScalar(.25).addScaledVector(o[s],.5)}}if(!hit)break}
 run=len();total=run[segs]||1e-4;r=radius();
 const T=[],n=[];for(let s=0;s<=segs;s++){const t=new V().subVectors(pts[Math.min(segs,s+1)],pts[Math.max(0,s-1)]);if(t.lengthSq()<1e-10)t.copy(s?T[s-1]:new V(0,1,0));t.normalize();if(main&&!s)t.copy(P.T[P.segs]);T.push(t);const v=s?n[s-1].clone():P?P.n[P.segs].clone():Math.abs(t.y)>.9?new V(1,0,0):new V(0,1,0);v.addScaledVector(t,-v.dot(t));if(v.lengthSq()<1e-6){v.set(Math.abs(t.x)>.7?0:1,0,Math.abs(t.x)>.7?1:0);v.addScaledVector(t,-v.dot(t))}n.push(v.normalize())}
 // the trunk waits for the heart of the tree: nothing of it stands about in the years before
 let y0=l.y0,yg=l.yg,y1=l.y1;if(yg){y0=l.rf?1870:1863;yg=l.rf?1872:1869}else if(hair&&l.pts[0][1]>0)y1=Math.min(y1,y0+8);if(main&&Math.abs(P.y1-y0)<4)y0=Math.min(P.y1,y1);
 let ty=s=>y0+(y1-y0)*s/segs;if(yg){let g=0;while(g<segs&&pts[g].y<0)g++;ty=s=>s<g?y0+(yg-y0)*(s/g):yg+(y1-yg)*((s-g)/(segs-g||1))}
 return{l,i,h:P?P.h:h,segs,sides,pts,run,total,r,T,n,ty,y1,hair,band,main,ends,from:P,tone:P?P.tone:l.tone===1?1:0,L0:P?P.L0+P.total-(main?0:pts[0].distanceTo(P.pts[P.segs])):0}}
function emit(o,out){const{l,i,h,segs,sides,pts,run,total,r,T,n,ty,hair,ends,from}=o,b=new V(),base=out.p.length/3;let rows=0;
 // bits: 1 the warm side of the family, 2 begins at a person, 4 ends at a person, 8 fine growth, 16 the trunk
 const flags=o.tone+(l.a>=0&&l.kind!=='twig'&&l.kind!=='trunk'?2:0)+(l.b>=0?4:0)+(hair||l.kind==='pair'?8:0)+(l.kind==='trunk'?16:0);
 const ring=(s,tip)=>{const ct=Math.cos(tip),st=Math.sin(tip),t=T[s],m=n[s],glow=from?from.l.glow+(l.glow-from.l.glow)*ease(run[s]/5):l.glow;b.crossVectors(t,m);for(let k=0;k<=sides;k++){const a=k/sides*Math.PI*2,cs=Math.cos(a)*ct,sn=Math.sin(a)*ct;out.p.push(pts[s].x,pts[s].y,pts[s].z);out.n.push(m.x*cs+b.x*sn+t.x*st,m.y*cs+b.y*sn+t.y*st,m.z*cs+b.z*sn+t.z*st);out.a.push(r[s],ty(s),i,s/segs);out.b.push(glow,flags,h,a);out.c.push(o.L0+run[s]+r[s]*st,total-run[s],ends.gate,run[s]);out.t.push(t.x,t.y,t.z);out.j.push(from?from.i:i)}rows++};
 for(let s=0;s<=segs;s++){if(!hair&&!s&&!o.main)for(const a of[-1.5,-1.1,-.75,-.38])ring(s,a);ring(s,0);if(!hair&&s===segs)for(const a of[.38,.75,1.1,1.5])ring(s,a)}
 for(let s=0;s<rows-1;s++)for(let k=0;k<sides;k++){const a=base+s*(sides+1)+k,b2=a+1,c2=a+sides+1,d=c2+1;out.i.push(a,b2,c2,b2,d,c2)}}

export function limbGeometry(limbs,q,start=0){const o={p:[],n:[],a:[],b:[],c:[],t:[],j:[],i:[]};const into=new Map(),from=new Set(),fam=new Map(),stems=new Map(),next=new Map(),live=!start;const push=(m,k,i)=>{const v=m.get(k);v?v.push(i):m.set(k,[i])};
 limbs.forEach((l,i)=>{if(l.kind==='hair'||l.kind==='pair')return;if(l.b>=0)push(into,l.b,i);if(l.kind==='root'||l.kind==='stem'){next.set(l.a,Math.max(next.get(l.a)||0,l.r0));for(const p of l.ps||[l.a])from.add(p)}if(l.kind==='stem'){fam.set(l.ps.join(),l.y0);if(l.b<0)push(stems,l.ps.join()+'/'+l.a,i)}});
 // which limb does each one grow on from, and which of its followers carries the grain straight on
 const prev=new Array(limbs.length).fill(-1),best=new Map(),dirAt=(p,end)=>{const n=p.length,a=end?p[n-2]:p[0],b=end?p[n-1]:p[1];return new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()},gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 if(live)limbs.forEach((l,i)=>{let c=null;if(l.kind==='root'||l.kind==='stem')c=into.get(l.a);else if(l.kind==='twig')c=(stems.get((l.ps||[]).join()+'/'+l.a)||[]).filter(k=>limbs[k].fam.includes(l.b));if(!c||!c.length)return;c=c.filter(k=>k!==i&&gap(limbs[k].pts[limbs[k].pts.length-1],l.pts[0])<1.3);if(!c.length)return;const k=c.reduce((a,b)=>limbs[b].r0>limbs[a].r0?b:a);
  prev[i]=k;const d=dirAt(runOf(limbs[k]),1).dot(dirAt(runOf(l),0));if(d>-.1&&!(best.has(k)&&limbs[best.get(k)].r0>=l.r0))best.set(k,i)});
 const done=new Array(limbs.length),busy=new Set();const make=i=>{if(done[i])return done[i];busy.add(i);const l=limbs[i],k=prev[i],grow=live&&(l.kind==='root'||l.kind==='stem'||l.kind==='twig'||l.kind==='trunk'),P=k>=0&&!busy.has(k)?make(k):null;
  const lone=l.b>=0&&!from.has(l.b),side=l.b>=0&&!best.has(i);let r1=grow&&l.b>=0&&(l.kind==='root'||l.kind==='twig')&&next.has(l.b)?(l.kind==='root'?next.get(l.b):Math.min(Math.max(l.r1,next.get(l.b)*.96),l.r0*1.3)):0;if(r1&&side)r1*=.8;
  busy.delete(i);return done[i]=shape(l,start+i,q,((i*.618034)%1),{first:grow&&(l.kind==='root'||l.kind==='stem')&&!into.has(l.a),last:grow&&lone?(l.kind==='root'?.3:.42):0,r1,stalk:live&&l.kind==='pair'&&l.r0<.01&&(l.pts[0][1]>0&&!into.has(l.a)||l.pts[l.pts.length-1][1]>0&&!into.has(l.b)),gate:l.kind==='twig'?fam.get(l.ps.join())??l.y0:l.kind==='trunk'?(l.rf?9999:1863):l.y0},P?{from:P,main:best.get(k)===i}:null)};
 const near=[];limbs.forEach((l,i)=>{if(q.hair<1&&l.kind==='hair'&&(i%2))return;const s=make(i);emit(s,o);if(l.kind==='root'||l.kind==='stem'||l.kind==='twig')near.push({i:start+i,r:Math.max(l.r0,l.r1),up:l.kind!=='root'&&s.pts[s.segs].y>3,max:l.kind==='root'||s.pts[s.segs].y<3?1:.7,p:Array.from({length:14},(_,k)=>s.pts[Math.round(k/13*s.segs)])});if(l.kind==='hair')done[i]=null});
 const g=new THREE.BufferGeometry();for(const[n,k,s]of [['position','p',3],['aN','n',3],['aA','a',4],['aB','b',4],['aC','c',4],['aT','t',3],['aJ','j',1]])g.setAttribute(n,new THREE.Float32BufferAttribute(o[k],s));g.setIndex(o.p.length/3>65535?new THREE.Uint32BufferAttribute(o.i,1):new THREE.Uint16BufferAttribute(o.i,1));g.userData.near=near;return g}

// A limb that would hang right in front of the lens steps back as a whole, slowly, so it is never cut in two.
// How far it has stepped back lives in the fourth channel of the limb texture.
const eye=new THREE.Vector3();
function stepBack(U){const last=new WeakMap();return(renderer,scene,camera,geometry)=>{const near=geometry.userData.near;if(!near||!near.length)return;const now=performance.now(),dt=Math.min(.1,(now-(last.get(geometry)||now))/1000);last.set(geometry,now);const tex=U.uLimb.value,d=tex.image.data,F=Math.max(U.uFocus.value-5,1),on=1-ease((F-35)/35),sel=U.uSel.value,m=camera.projectionMatrix.elements,f=1-Math.exp(-dt*2.2);let hit=false;
 for(const l of near){const o=l.i*4;let k=0;if(on>0)for(const p of l.p){eye.copy(p).applyMatrix4(camera.matrixWorldInverse);const z=-eye.z;if(z<-1||z>F*.8)continue;const w=Math.max(z,.5),x=Math.abs(eye.x*m[0]/w-m[8]),y=Math.abs(eye.y*m[5]/w-m[9]),side=1-ease((Math.max(x,y)-1.05)/.4);if(side<=0)continue;const un=sel*(1-ease((d[o]-.3)/.6)),lo=(l.up?.05:.14)+.26*un,hi=(l.up?.24:.42)+.34*un;k=Math.max(k,side*(1-ease((z/F-lo)/(hi-lo))))}
  k*=on*l.max;if(sel>.5&&d[o]>.6)k=Math.min(k,.45);const v=d[o+3]+(k-d[o+3])*f;if(Math.abs(v-d[o+3])>.0015){d[o+3]=v;hit=true}}
 if(hit)tex.needsUpdate=true}}

export function limbMaterial(U,q={}){const mat=new THREE.ShaderMaterial({uniforms:U,defines:q.low?{LOW:1}:{},transparent:true,depthWrite:true,vertexShader:TIME_GLSL+`
 attribute vec3 aN,aT;attribute vec4 aA,aB,aC;attribute float aJ;uniform float uDpr,uYear,uTime,uPx,uFocus,uSel,uWave;uniform sampler2D uLimb;uniform vec2 uLimbSize;
 varying vec3 vN,vV,vP,vTg;varying vec4 vS,vB;varying vec3 vC;varying float vY,vT,vR,vW,vD,vGh,vBeat;
 vec4 at(float i){i+=.5;return texture2D(uLimb,vec2(mod(i,uLimbSize.x)/uLimbSize.x,(floor(i/uLimbSize.x)+.5)/uLimbSize.y));}
 void main(){vS=at(aA.z);vec4 S0=at(aJ);vS.rba=mix(S0.rba,vS.rba,smoothstep(0.,5.,aC.w));float trunk=step(15.5,aB.y),hair=step(7.5,mod(aB.y,16.));
  float age=uYear-aA.y;float live=smoothstep(0.,9.+5.*trunk,age+.6+smoothstep(1990.,2026.,uYear)*4.*step(0.,age));live=mix(live,sqrt(live),.35+.65*hair)*step(aA.w,vS.g+.001);live*=.42+.58*smoothstep(0.,34.,age+smoothstep(1990.,2026.,uYear)*34.);
  // the way ahead: where a limb has not grown yet, a single hair of light shows where it is going
  vGh=(1.-smoothstep(-1.,1.5,age))*exp(min(age,0.)*.055)*(1.-hair)*step(fract(aB.z*7.),.42)*step(aC.z,uYear)*step(.999,vS.g)*smoothstep(2026.,2019.,uYear);
  vec3 p=position+sway(position,uTime);vec4 mv=viewMatrix*vec4(p,1.);float d=max(-mv.z,.05);
  // fine growth right in front of the lens thins out where it stands; a whole limb steps back as one (vS.a)
  float draw=mix(1.,smoothstep(.16,.60,d/max(uFocus-5.,1.)),1.-smoothstep(40.,75.,uFocus));draw=mix(.10+.45*trunk,1.,draw);draw=mix(1.-.65*vS.a,draw,max(hair,trunk));
  float r=aA.x*(1.+vS.b*.35)*draw*live,m=max(r,uPx*d*.7)*step(.01,live);vW=max(clamp(r/max(m,1e-5),.14,1.)*step(.01,live),vGh*.5);
  m=max(m,uPx*d*.75*step(.01,vGh));p+=aN*m;vP=p;mv=viewMatrix*vec4(p,1.);vN=aN;vTg=aT;vV=cameraPosition-p;vY=aA.y;vT=m/(uPx*d)*min(1.,uDpr/clamp(uDpr,1.,1.5))*.82;vR=max(aA.x,.01);vB=aB;vC=aC.xyw;vD=d;vBeat=beatAt(position,uWave);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:TIME_GLSL+SAFE_GLSL+`
 uniform float uTime,uYear,uFocus,uGrow,uFlow,uSel,uHush;varying vec3 vN,vV,vP,vTg;varying vec4 vS,vB;varying vec3 vC;varying float vY,vT,vR,vW,vD,vGh,vBeat;
 float h1(float x){return fract(sin(x*127.1)*43758.5453);}
 // light in the fibres: lines that run the length of the limb and drift, but can never turn back on themselves
 vec2 fib(float a,float K,float L,float fs){float u=a*K/6.2831853,i=floor(u),id=h1(mod(i+.5,K)+K*3.7+floor(vB.z*97.)),x=abs(u-i-.5-(fract(id*7.3)-.5)*.5)*6.2831853*vR/K,w=mix(.007,.022,fract(id*13.7))*clamp(vR,.35,1.3),ww=max(w,fs*.55);
  float b=(.10+.90*smoothstep(.50,.90,id))*(.30+.70*smoothstep(.2,.9,.5+.5*sin(L*(.17+.13*id)+id*57.)));
  return vec2((1.-smoothstep(ww*.35,ww+fs*.9,x))*min(1.,w*1.6/ww+.25),exp(-x/(w*5.+fs)))*b;}
 float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 vec4 nd(vec3 x){vec3 i=floor(x),w=fract(x),u=w*w*w*(w*(w*6.-15.)+10.),du=30.*w*w*(w*(w-2.)+1.);
  float a=h3(i),b=h3(i+vec3(1,0,0)),c=h3(i+vec3(0,1,0)),d=h3(i+vec3(1,1,0)),e=h3(i+vec3(0,0,1)),f=h3(i+vec3(1,0,1)),g=h3(i+vec3(0,1,1)),h=h3(i+vec3(1,1,1));
  float k1=b-a,k2=c-a,k3=e-a,k4=a-b-c+d,k5=a-c-e+g,k6=a-b-e+f,k7=-a+b+c-d+e-f-g+h;
  return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,du*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));}
 void main(){if(vW<.01)discard;vec3 N=sn(vN),V=sn(vV),c=timeColor(vY);float trunk=step(15.5,vB.y),fine8=step(7.5,mod(vB.y,16.)),band=fine8*step(1.4,vB.x),fl=mod(vB.y,8.),toB=step(3.5,fl);fl=mod(fl,4.);float fromA=step(1.5,fl),tone=mod(fl,2.);
  float ghost=vGh;if(vY>uYear+.6&&ghost<.02)discard;
  c=mix(c,c*vec3(1.02,.80,.68)+vec3(.03,.0,.015),tone*.7);
  float nv=clamp(abs(dot(N,V)),0.,1.),fp=vR/max(vT,.01);
  float thick=max(smoothstep(.12,.34,vR)*smoothstep(2.,5.,vT),smoothstep(4.,11.,vT))*(1.-fine8*.6)*(1.-band);
  // light travels along the limb, always towards the living
  float seed=vB.z*911.,ph=fract(vC.x*.021-uTime*uFlow*(.55+.9*vB.z)+vB.z*7.3);float comet=pow(ph,10.)*smoothstep(1.,.93,ph);
  float beat=vBeat*(1.-.8*uHush);
  vec3 deep=pow(c,vec3(1.75));
  vec3 thin=mix(deep,c,.45)*(.10+.30*nv)*(1.+comet*3.2+beat*1.5);
  vec3 col=thin;
  if(thick>.01){
   float an=vB.w+vC.x*(vB.z>.5?.09:-.08);vec2 e=vec2(cos(an),sin(an)),et=vec2(-e.y,e.x);vec3 T=sn(vTg),B=cross(T,N);
   float R=2.1+min(vR,1.4)*2.3,L=vC.x;
   // k0: how fine the grain is here. Detail fades out before it gets smaller than a pixel.
   // wood: long matte fibres and cracks
   float k0=R/vR,ng=1./max(nv,.16),det=smoothstep(.46,.16,fp*ng*k0*1.9);float H=.5;vec2 g=vec2(0.);if(det>.004){vec4 a=nd(vec3(e*R*1.9,L*.24)+seed);H=a.x;g=vec2(dot(a.yz,et)*R*1.9/vR,a.w*.24)*.6;}
   #ifndef LOW
   float fd=smoothstep(.70,.25,fp*ng*k0*5.6);if(fd>.004){vec4 b=nd(vec3(e*R*5.6,L*.85)+seed+17.);H=mix(H,.55*H+.45*b.x,fd);g+=vec2(dot(b.yz,et)*R*5.6/vR,b.w*.85)*.20*fd;}
   #endif
   vec3 Nb=sn(N-(B*g.x+T*g.y)*min(vR,.55)*.27*det);
   float crack=mix(.8,smoothstep(.24,.70,H),det),nb=clamp(dot(Nb,V),0.,1.);
   // strands of light: a few bright, most barely there. From further away there are fewer and broader ones, so they never turn to dots
   float wn=nd(vec3(e*1.25,L*.15)+seed+41.).x,aw=an+(wn-.5)*.42,fs=fp*ng;float n0=log2(max(6.2831853*vR/max(.50,fp*9.),2.)),k1=floor(exp2(floor(n0))+.5);vec2 fb=mix(fib(aw,k1,L,fs),fib(aw,k1*2.,L,fs),smoothstep(.15,.85,fract(n0)));
   float heart0=trunk*step(vB.x,1.);float strand=fb.x*(1.-heart0),seep=fb.y*(1.-heart0),far=wn,fine=1.;
   float run=pow(.5+.5*sin(L*.30-uTime*.62+far*mix(6.,17.,fine)+seed),4.);run=mix(max(run,.30),run,fine);
   float power=.13+.72*run+comet*1.4+beat*1.2;
   // light on the wood: the warm heart, the winter sky, the moon behind, and each person's own light
   vec3 Q=vec3(0.,mix(-3.,9.,smoothstep(-6.,5.,vP.y)),0.)-vP;float hd=max(length(Q),.01);float heart=max(0.,dot(Nb,Q/hd)*.75+.25)/(1.+hd*hd/260.);float up=smoothstep(-1.,4.,vP.y);float sky=(Nb.y*.5+.5)*up;
   float edge=pow(1.-nb,3.2);float moon=max(0.,dot(Nb,vec3(-.52,.62,-.58))*.65+.35)*up;
   float own=toB*exp(-max(vC.y,0.)*.85)+fromA*exp(-max(vC.z,0.)*.85);
   vec3 bark=mix(vec3(.150,.062,.026),mix(vec3(.170,.112,.066),vec3(.088,.112,.098),smoothstep(1890.,1965.,vY)),smoothstep(1700.,1880.,vY))*(.22+.95*crack);
   float key=max(0.,dot(Nb,sn(V+vec3(-V.z*-.55,.75,V.x*-.55))));
   vec3 wood=bark*(.20+.60*key*key+heart*vec3(1.35,.86,.46)+sky*vec3(.26,.42,.46)+c*own*1.5+c*beat*.35)+(c*.16+vec3(.10,.17,.18)*up)*edge*(.18+.75*moon)*(.35+.65*crack);
   vec3 light=mix(c,vec3(1.,.96,.86),.06+.28*comet+.10*run)*strand*power*(.10+.90*smoothstep(.05,.6,nb))*.98+deep*seep*power*.20*(.4+.6*nb);
   // seen between the strands, the heart of the trunk is lit from within
   float inner=smoothstep(1.3,2.0,vR)*smoothstep(-.5,2.,vP.y);col=mix(thin,wood+light+deep*inner*(.20+.12*nb+beat*.3),thick);}
  if(band>.5)col=mix(c,vec3(1.,.93,.78),.55)*(.55+.55*nv)*(1.+comet*.6+beat*.4)/vB.x;
  col*=vB.x;
  float tipAge=max(uYear-vY,0.),front=(exp(-tipAge*.13)*.55+exp(-tipAge*.5)*.9)*uGrow;col+=mix(c,vec3(1.,.93,.78),.35)*front;
  col+=mix(c,vec3(1.,.93,.78),.5)*vS.b*(.42+.5*comet)*(.4+.6*nv);
  col=mix(col,c*(.55+.6*uGrow),clamp(ghost*3.,0.,1.));
  float lit=vS.r,un=uSel*(1.-smoothstep(.3,.9,lit))*(1.-smoothstep(60.,110.,uFocus));float fog=exp(-max(0.,vD-uFocus)*fogK(uFocus)*(1.+un*1.2));float own8=fine8,rel=vD/max(uFocus-5.,1.);float fg=1.-un*.93*max(own8,trunk*(1.-smoothstep(-9.,-3.,vP.y)))*(1.-smoothstep(.40,.84,rel));float near=smoothstep(1.2,4.5,vD)*mix(1.,smoothstep(.10,.45,rel),own8*.92*(1.-smoothstep(40.,75.,uFocus)));
  col=mix(mix(vec3(.010,.0055,.003),vec3(.006,.012,.014),smoothstep(-3.,3.,vP.y)),col*mix(1.,lit,.5),fog);
  gl_FragColor=safe(vec4(col,vW*smoothstep(.10,.55,near*fg)*(1.-vS.a)*mix(.10,1.,max(trunk,smoothstep(.06,.30,lit)))),6.);if(gl_FragColor.a<.015)discard;}`});mat.onBeforeRender=stepBack(U);return mat}
