// The living tree. Callers speak in real years; everything drawn uses drawn years (see engine/time.js).
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import * as bus from './bus.js';
import {PEOPLE,BY_ID,NOW,parentsOf,childrenOf,spousesOf} from './data.js';
import {drawn,real,bornAt,START} from './engine/time.js';
import {buildLayout,SIZE,yOf,hash,rng} from './engine/layout.js';
import {limbGeometry,limbMaterial,curveOf,swayJS} from './engine/limbs.js';
import {makePeople,makeLeaves} from './engine/people.js';
import {makeWorld,makeEmbers} from './engine/world.js';
import {makeLabels} from './engine/labels.js';
import {makeFx} from './engine/fx.js';
const V3=THREE.Vector3,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,soft=t=>t*t*t*(t*(t*6-15)+10),wrap=a=>{a=(a+Math.PI)%(Math.PI*2);return a<0?a+Math.PI:a-Math.PI};
const FRONT=Math.PI/2,FOV=34,TAN=Math.tan(FOV*Math.PI/360);

export async function createEngine(host){
 const touch=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>1&&Math.min(screen.width,screen.height)<900;const small=Math.min(host.clientWidth||innerWidth,host.clientHeight||innerHeight)<600;
 const low0=touch&&small||(navigator.hardwareConcurrency||8)<4;const Q=low0?{low:true,segs:.85,sides:.85,hair:.5}:{low:false,segs:1,sides:1,hair:1};
 // a tall narrow screen gets a taller, slimmer tree
 const asp=(host.clientWidth||innerWidth)/(host.clientHeight||innerHeight);Q.spread=clamp(.62+(asp-.46)*.52,.62,1);
 const root=document.createElement('div');root.className='eng-root';host.append(root);
 let renderer;try{renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})}catch(e){root.remove();throw new Error('3D is not available on this device')}
 const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('role','application');canvas.setAttribute('aria-label','The living tree. Drag to turn, pinch or scroll to move closer, tap a light to meet a person. Arrow keys turn, plus and minus move closer or away.');root.append(canvas);renderer.setClearColor(0x04070a,1);renderer.toneMapping=THREE.NoToneMapping;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(FOV,1,.3,1400),reduced=()=>!!bus.state.reduced;

 // a very large family has more limbs, each drawn a little more simply, so it still turns smoothly
 if(PEOPLE.length>800){const k=clamp(Math.sqrt(800/PEOPLE.length),.36,1);Q.segs*=lerp(1,k,.7);Q.sides*=k}
 const L=buildLayout({spread:Q.spread}),N0=L.N,CAP=N0+160,LCAP=L.limbs.length+420;const pos=L.pos.map(p=>new V3(p[0],p[1],p[2]));const sizes=new Float32Array(CAP),bornYear=new Float32Array(CAP);
 const PW=32,PHt=Math.ceil(CAP/PW),LW=64,LH=Math.ceil(LCAP/LW);const pData=new Float32Array(PW*PHt*4),lData=new Float32Array(LW*LH*4);for(let i=0;i<PW*PHt;i++)pData.set([1,0,1,0],i*4);for(let i=0;i<LW*LH;i++)lData.set([1,1,0,0],i*4);
 const tex=(d,w,h)=>{const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t};const pTex=tex(pData,PW,PHt),lTex=tex(lData,LW,LH);
 const U={uTime:{value:0},uYear:{value:2026},uYearY:{value:50},uPx:{value:.001},uH:{value:900},uDpr:{value:1},uFocus:{value:140},uGrow:{value:0},uFlow:{value:.075},uHush:{value:0},uSel:{value:0},uRings:{value:1},uCalm:{value:1},uWave:{value:-999},uGround:{value:40},uLeaf:{value:new THREE.Vector2(14,0)},uCamDir:{value:new V3(0,0,1)},uPeople:{value:pTex},uPeopleSize:{value:new THREE.Vector2(PW,PHt)},uLimb:{value:lTex},uLimbSize:{value:new THREE.Vector2(LW,LH)}};
 // light from the trunk reaches less far into a small crown, and its leaves are green although its years are few
 U.uLeaf.value.set(lerp(4,14,clamp((SIZE.crown-.34)/.5,0,1)),lerp(1950,1880,clamp((SIZE.crown-.34)/.5,0,1)));
 const rand=rng(.4242);

 // ---- build
 const world=makeWorld(U,Q,rand);scene.add(world.group);const limbMat=limbMaterial(U,Q);const limbGeo=limbGeometry(L.limbs,Q);const limbMesh=new THREE.Mesh(limbGeo,limbMat);limbMesh.frustumCulled=false;limbMesh.renderOrder=2;scene.add(limbMesh);
 const people=makePeople(U,CAP);scene.add(people);
 const rankOf=(p,i)=>i===L.HA||i===L.HB?1:L.kind[i]==='crown'?.72:L.kind[i]==='core'?.7:L.kind[i]==='spouse'?.38:.16;
 const place=(i)=>{const p=PEOPLE[i],r=rankOf(p,i);sizes[i]=(i===L.HA||i===L.HB?.92:L.kind[i]==='crown'?.40+Math.min(.26,Math.sqrt(L.descN[i])*.045):L.kind[i]==='core'?.50:L.kind[i]==='spouse'?.32:.25)*(L.kind[i]!=='spouse'&&(p.spouses||[]).length&&i!==L.HA&&i!==L.HB?1.1:1);bornYear[i]=Math.min(bornAt(p.year),2022);people.set(i,pos[i],bornYear[i],sizes[i],r,hash(p.id+'s'),p.confidence==='low')};
 for(let i=0;i<N0;i++)place(i);
 const leafList=(i,n,s)=>{const out=[],r=rng(hash(PEOPLE[i].id+'leaf'));for(let k=0;k<n;k++){const a=r()*6.283,u=r()*2-1,q=Math.sqrt(1-u*u),d=.55+r()*1.15;const e=[r()-.5,r()-.5,r()-.5,r()-.5],l=Math.hypot(...e)||1;out.push({lp:[pos[i].x,pos[i].y,pos[i].z],p:[pos[i].x+Math.cos(a)*q*d*s,pos[i].y+u*d*s*.8,pos[i].z+Math.sin(a)*q*d*s],year:bornYear[i],size:(.21+.22*r())*s,i,seed:r(),rot:e.map(x=>x/l),up:.6+.4*u})}return out};
 // leaves sit along the fine twigs that belong to each person, brighter towards the top and outside of each cluster
 const leavesFor=()=>{const l=[];for(const id of L.spray){const b=L.limbs[id],i=b.a,own=b.free?b.pts[0]:null;if(Q.hair<1&&id%2)continue;const c=curveOf(b),r=rng(hash('lf'+id)),k=L.kind[i],n=k==='crown'||own?9:8,o=own?{x:own[0],y:own[1],z:own[2]}:pos[i],born=own?b.y0+20:bornYear[i],big=k==='crown'||own?1.12:k==='spouse'?1:.92;
   for(let j=0;j<n;j++){const t=.26+.76*(j+r())/n,p=c.getPoint(Math.min(1,t)),e=[r()-.5,r()-.5,r()-.5,r()-.5],q=Math.hypot(...e)||1,x=p.x+(r()-.5)*.62,y=p.y+(r()-.5)*.5,z=p.z+(r()-.5)*.62;const h=Math.hypot(x,z)||1,out=((x-o.x)*x/h+(z-o.z)*z/h)*.13;l.push({p:[x,y,z],lp:[o.x,o.y,o.z],year:born+t*9,size:(.22+.24*r())*big,i,seed:r(),rot:e.map(v=>v/q),up:clamp(.42+(y-o.y)*.20+out,0.05,1)})}}return l};
 const leaves=makeLeaves(U,leavesFor(),true,Q.low);scene.add(leaves);
 const rootLines=L.limbs.filter(l=>l.kind==='root'),embers=makeEmbers(U,(rootLines.length>3?rootLines:L.limbs.filter(l=>l.kind==='root'||l.kind==='trunk'&&!l.rf)).map(curveOf),Q,rand);scene.add(embers);const fx=makeFx(U,Q);scene.add(fx.group);

 // ---- light and lens
 const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:Q.low?2:4});const composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.44,.66,.70);
 // one broken pixel must never be spread across the whole picture by the glow
 bloom.materialHighPassFilter.fragmentShader=bloom.materialHighPassFilter.fragmentShader.replace('float v = luminance','uvec4 bad=floatBitsToUint(texel)&uvec4(0x7f800000u);if(any(equal(bad,uvec4(0x7f800000u))))texel=vec4(0.);texel=min(texel,vec4(24.));float v = luminance');bloom.highPassUniforms.smoothWidth.value=.45;composer.addPass(bloom);
 const last=new ShaderPass({uniforms:{tDiffuse:{value:null},uT:{value:0},uFade:{value:1}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 vU;uniform sampler2D tDiffuse;uniform float uT,uFade;
  float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
  vec3 tone(vec3 x){float m=max(x.r,max(x.g,x.b));float t=m<.55?m:.55+.45*(1.-exp(-(m-.55)/.45*.62));vec3 c=x*(t/max(m,1e-4));return mix(c,vec3(t),smoothstep(.9,5.,m)*.55);}
  void main(){vec3 c=texture2D(tDiffuse,vU).rgb;vec2 q=vU-.5;c*=1.-smoothstep(.10,.92,dot(q,q)*2.)*.52;float mx=max(c.r,max(c.g,c.b));c=tone(max(c,0.)*(mx/(mx+.0045))*1.18);c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy*.00137+fract(uT*1.7))+h(gl_FragCoord.xy*.00171+.37+fract(uT*2.3))-1.)/255.;gl_FragColor=vec4(c*uFade,1.);}`});composer.addPass(last);

 // ---- size
 const view={w:1,h:1,inR:0,inB:0,inT:0};let level=Q.low?'low':'high',adapt=1,labels=null;const G=renderer.getContext(),MOST=Math.min(G.getParameter(G.MAX_RENDERBUFFER_SIZE),G.getParameter(G.MAX_TEXTURE_SIZE)); // the largest picture this device can draw
 function resize(){const w=Math.max(1,host.clientWidth||innerWidth),h=Math.max(1,host.clientHeight||innerHeight);view.w=w;view.h=h;const dpr=Math.min(Math.min(devicePixelRatio||1,level==='low'?1.5:2)*adapt,MOST/w,MOST/h);renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);composer.setPixelRatio(dpr);composer.setSize(w,h);const bs=level==='low'?.4:.5;bloom.setSize(w*dpr*bs,h*dpr*bs);camera.aspect=w/h;U.uDpr.value=dpr;U.uH.value=h*dpr;U.uPx.value=2*TAN/(h*Math.max(1,Math.min(dpr,1.5)));labels?.poke()}
 function setQuality(q){level=q==='low'?'low':'high';world.group.snowfall.geometry.setDrawRange(0,level==='low'?420:Infinity);const s=level==='low'?2:4;for(const r of[composer.renderTarget1,composer.renderTarget2])if(r.samples!==s){r.samples=s;r.dispose()}resize()}

 // ---- who is lit
 const pT=new Float32Array(CAP).fill(1),pB=new Float32Array(CAP),lT=new Float32Array(LCAP).fill(1);let nP=N0,nL=L.limbs.length,hi=null,ends=null,path=null,hush=0,hover=-1,sel=-1,settling=2;
 const limbIn=(l,set)=>{if(l.fam)return l.fam.some(c=>set.has(c))&&l.ps.some(p=>set.has(p));if(l.kind==='hair')return false;if(l.a>=0&&l.b>=0)return set.has(l.b)&&(set.has(l.a)||(l.ps||[]).some(p=>set.has(p))||(l.kind==='trunk'&&(set.has(L.HA)||set.has(L.HB))));return false};
 function setTargets(set,dimP,dimL){for(let i=0;i<nP;i++)pT[i]=!set||set.has(i)?1:dimP;for(let i=0;i<nL;i++){const l=L.limbs[i];lT[i]=!set||limbIn(l,set)?1:l.kind==='strand'||l.kind==='trunk'?Math.min(1,dimL*1.7):dimL}settling=2.5}
 const showKin=()=>{if(hi)return;if(sel<0){setTargets(null);return}const id=PEOPLE[sel].id,s=new Set([sel,...[...parentsOf(id),...spousesOf(id),...childrenOf(id)].map(I)]);setTargets(s,.30,.17)};
 function easeStates(dt){if(settling<=0)return;settling-=dt;const f=1-Math.exp(-dt*3.6);for(let i=0;i<nP;i++){const o=i*4;pData[o]+=(pT[i]-pData[o])*f;pB[i]*=Math.exp(-dt*1.5);pData[o+1]=pB[i]+(i===sel?.9:i===hover?.8:0)}for(let i=0;i<nL;i++)lData[i*4]+=(lT[i]-lData[i*4])*f;pTex.needsUpdate=lTex.needsUpdate=true}

 // ---- camera
 let ringK=0,lastShot=null,focus=null,running=true,raf=0,time=0,prev=0,slow=0,dead=false;
 const cam={t:new V3(0,2,0),th:FRONT,ph:.06,d:150,r:0,b:0,tp:0},goal={t:new V3(0,2,0),th:FRONT,ph:.06,d:150,r:0,b:0,tp:0};let flight=null,orbitOn=true,idle=0,orbitK=0,interactive=true,override=null,swing=0;
 const insets=()=>{const m=bus.state.mode;if(override&&override.mode===m)return override;const ph=view.w<700,s=bus.state.selected!=null&&BY_ID.has(bus.state.selected);if(m==='explore')return ph?{top:66,bottom:s?view.h*.54:178,right:0}:{top:78,bottom:112,right:s?clamp(view.w*.3,360,500):0};if(m==='film')return{top:view.h*.05,bottom:view.h*.2,right:0};return{top:0,bottom:0,right:0}};
 const settleInsets=()=>{const n=insets();goal.r=n.right||0;goal.b=n.bottom||0;goal.tp=n.top||0};
 const dirOf=(th,ph)=>new V3(Math.cos(ph)*Math.cos(th),Math.sin(ph),Math.cos(ph)*Math.sin(th));
 const basis=(th,ph)=>{const f=dirOf(th,ph),r=new V3(Math.sin(th),0,-Math.cos(th));return{f,r,u:new V3().crossVectors(f,r).normalize()}};
 function fit(pts,th,ph,ins,pad=1.12,extra=0){const{f,r,u}=basis(th,ph);const aw=Math.max(120,view.w-(ins.right||0)),ah=Math.max(120,view.h-(ins.top||0)-(ins.bottom||0));const tx=TAN*aw/view.h/pad,ty=TAN*ah/view.h/pad;const q=pts.map(p=>[p.dot(r),p.dot(u),p.dot(f)]);const mm=k=>(Math.min(...q.map(a=>a[k]))+Math.max(...q.map(a=>a[k])))/2;
  let cx=mm(0),cy=mm(1),d=0;const cz=mm(2);for(let it=0;it<4;it++){d=0;for(const[x,y,z]of q)d=Math.max(d,(Math.abs(x-cx)+extra)/tx+z-cz,(Math.abs(y-cy)+extra)/ty+z-cz);let lx=1e9,hx=-1e9,ly=1e9,hy=-1e9;for(const[x,y,z]of q){const k=d/Math.max(.5,d-(z-cz));lx=Math.min(lx,(x-cx)*k);hx=Math.max(hx,(x-cx)*k);ly=Math.min(ly,(y-cy)*k);hy=Math.max(hy,(y-cy)*k)}cx+=(lx+hx)/2;cy+=(ly+hy)/2}
  return{t:new V3().addScaledVector(r,cx).addScaledVector(u,cy).addScaledVector(f,cz),d}}
 const applyCam=()=>{const c=cam;camera.position.copy(c.t).addScaledVector(dirOf(c.th,c.ph),c.d);camera.lookAt(c.t);const ox=c.r/2,oy=(c.b-c.tp)/2;if(Math.abs(ox)+Math.abs(oy)>.3)camera.setViewOffset(view.w,view.h,ox,oy,view.w,view.h);else if(camera.view?.enabled)camera.clearViewOffset();camera.updateProjectionMatrix();camera.updateMatrixWorld();U.uFocus.value=c.d+5;const dx=camera.position.x,dz=camera.position.z,l=Math.hypot(dx,dz)||1;U.uCamDir.value.set(dx/l,0,dz/l);U.uGround.value=clamp(c.d*.2,8,30);U.uRings.value=clamp((c.d-38)/45,0,1)*(1-.8*hush);view.inR=c.r;view.inB=c.b;view.inT=c.tp};
 const setBoth=o=>{for(const c of[cam,goal]){c.t.copy(o.t);for(const k of['th','ph','d','r','b','tp'])c[k]=o[k]}};
 // Calm mode, for the film. Nothing may move faster than an eye can rest on. When the next view is too far away to drift to, the picture dissolves into it.
 let frozen=false,easy=false,cutNext=false,cutTimer=0,veil=null;const still={r:0,b:0,tp:0};
 function cover(){if(dead)return;const v=document.createElement('div'),c=document.createElement('canvas');v.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden';c.width=canvas.width;c.height=canvas.height;c.style.cssText='position:absolute;inset:0;width:100%;height:100%';composer.render(0);const g=c.getContext('2d');g.drawImage(canvas,0,0);if(veil){g.globalAlpha=+getComputedStyle(veil.el).opacity||0;g.drawImage(veil.c,0,0,c.width,c.height);clearTimeout(veil.timer);veil.el.remove()}v.append(c);const names=root.querySelector('.eng-layer');if(names)v.append(names.cloneNode(true));root.append(v);veil={el:v,c,timer:0}}
 function uncover(s=2.4){const v=veil;if(!v)return;v.el.style.transition='opacity '+s+'s cubic-bezier(.45,0,.55,1)';void v.el.offsetWidth;v.el.style.opacity=0;clearTimeout(v.timer);v.timer=setTimeout(()=>{v.el.remove();v.c.width=v.c.height=1;if(veil===v)veil=null},s*1000+120)}
 function dissolve(){if(!easy||reduced()||!running)return;cover();cutNext=true;clearTimeout(cutTimer);cutTimer=setTimeout(()=>{if(cutNext){cutNext=false;uncover()}},2600)}
 function calmFly(to,duration){const slide=Math.hypot(to.r-cam.r,(to.b-to.tp)-(cam.b-cam.tp))/2/view.h,need=1.6*Math.max((Math.abs(to.th-cam.th)+Math.abs(to.ph-cam.ph))/.075,Math.abs(Math.log(to.d/cam.d))/.13,cam.t.distanceTo(to.t)/(2*TAN*Math.min(cam.d,to.d))/.09);
  let T=Math.max(duration,need,3.5);if(cutNext||duration<10&&need>12){if(!cutNext)cover();cutNext=false;clearTimeout(cutTimer);const s={...to,t:to.t.clone(),d:to.d*1.10,th:to.th-.04};setBoth(s);Object.assign(still,{r:to.r,b:to.b,tp:to.tp});applyCam();uncover();T=Math.max(18,duration)}
  const from={t:cam.t.clone(),th:cam.th,ph:cam.ph,d:cam.d};goal.r=to.r;goal.b=to.b;goal.tp=to.tp;return new Promise(res=>{flight={calm:true,t:0,T,from,to,mid:from.t.clone().lerp(to.t,.5),bump:0,lift:0,done:res}})}
 let flights=0;function fly(to,duration=2.2){flights++;const ins=insets();to={r:ins.right||0,b:ins.bottom||0,tp:ins.top||0,...to};if(flight){const f=flight;flight=null;f.done(false)}to.th=cam.th+wrap(to.th-cam.th);idle=0;swing=0;
  if(duration<=.02||!running){setBoth(to);applyCam();return Promise.resolve(true)}
  if(reduced()){const v=last.uniforms.uFade;return new Promise(res=>{flight={reduced:true,t:0,to,v,sw:false,done:ok=>{v.value=1;res(ok)}}})}
  if(easy)return calmFly(to,duration);
  duration=Math.max(duration,Math.min(4.6,.62*Math.max((Math.abs(to.th-cam.th)+Math.abs(to.ph-cam.ph))/.16,Math.abs(Math.log(to.d/cam.d))/.3,cam.t.distanceTo(to.t)/(2*TAN*Math.min(cam.d,to.d))/.3)));
  const from={t:cam.t.clone(),th:cam.th,ph:cam.ph,d:cam.d,r:cam.r,b:cam.b,tp:cam.tp};const move=from.t.distanceTo(to.t),far=move/Math.max(8,Math.min(from.d,to.d)),bump=clamp(far*.18,0,.6)*Math.min(from.d,to.d)*.9;
  const mid=from.t.clone().lerp(to.t,.5),h=Math.hypot(mid.x,mid.z)||1;const out=Math.min(14,move*.22);mid.x+=mid.x/h*out;mid.z+=mid.z/h*out;const lift=clamp(move*.004,0,.16)*(to.t.y>from.t.y?-1:1);
  return new Promise(res=>{flight={t:0,T:duration,from,to,mid,bump,lift,done:res}})}
 function stepFlight(dt){const f=flight;f.t+=dt;if(f.reduced){f.v.value=f.t<.35?1-f.t/.35:Math.min(1,(f.t-.35)/.5);if(!f.sw&&f.t>=.35){f.sw=true;setBoth(f.to)}if(f.t>=.85){flight=null;f.done(true)}return}
  const u=Math.min(1,f.t/f.T),e=f.calm?.5-.5*Math.cos(Math.PI*u):soft(u),a=f.from,b=f.to,s=Math.sin(Math.PI*e),q=1-e;cam.t.set(0,0,0).addScaledVector(a.t,q*q).addScaledVector(f.mid,2*q*e).addScaledVector(b.t,e*e);cam.th=lerp(a.th,b.th,e);cam.ph=lerp(a.ph,b.ph,e)+s*f.lift;cam.d=Math.exp(lerp(Math.log(a.d),Math.log(b.d),e))+f.bump*s;if(!f.calm)for(const k of['r','b','tp'])cam[k]=lerp(a[k],b[k],e);goal.t.copy(cam.t);for(const k of f.calm?['th','ph','d']:['th','ph','d','r','b','tp'])goal[k]=cam[k];if(u>=1){flight=null;f.done(true)}}
 const cancelFlight=()=>{if(flight){const f=flight;flight=null;f.done(false)}};

 const I=id=>L.idx.get(id)??-1,posn=i=>pos[i];
 function bestAngle(main,list,ins){const P=pos[main];const base=Math.hypot(P.x,P.z)<7&&P.y<14?FRONT:Math.atan2(P.z,P.x);let best=null;for(const dp of[.02,.2,-.14])for(const da of[0,.35,-.35,.7,-.7]){const th=base+da,ph=dp+(P.y<0?-.02:.03);const f=fit(list,th,ph,ins,1.2,1.1);const{f:dir,r,u}=basis(th,ph);const C=f.t.clone().addScaledVector(dir,Math.max(f.d,10));let s=-Math.abs(da)*2.2-Math.abs(dp)*3-f.d*.09;const q=list.map(p=>[p.dot(r),p.dot(u)]);for(let i=0;i<q.length;i++)for(let j=0;j<i;j++){const d=Math.hypot(q[i][0]-q[j][0],q[i][1]-q[j][1]);if(d<2)s-=(2-d)*1.1}
   // someone else's light standing right in front, or the trunk in the way, spoils the picture
   for(let i=0;i<nP;i++){const o=pos[i];if(o.distanceToSquared(P)>900)continue;const w=o.clone().sub(C),z=-w.dot(dir),D=f.d;if(z>0&&z<D*.45&&Math.hypot(w.dot(r),w.dot(u))<z*.34)s-=.45*(1-z/(D*.45))+.1}
   if(P.y>-2&&P.y<14)for(let k=0;k<1;k+=.1)if(Math.hypot(lerp(P.x,C.x,k),lerp(P.z,C.z,k))<2.6)s-=2;
   if(!best||s>best.s)best={s,th,ph,...f}}return best}
 function flyTo(id,{duration=2.2,close=false}={}){const i=I(id);if(i<0)return Promise.resolve(false);focus=new Set([i]);const ins=insets(),P=pos[i];const rel=[...new Set([...parentsOf(id),...spousesOf(id),...childrenOf(id)])].map(I).filter(k=>k>=0&&k!==i&&alive(k)).sort((a,b)=>pos[a].distanceTo(P)-pos[b].distanceTo(P));const lim=close?5:view.w<700?11:15;const near=rel.filter(k=>pos[k].distanceTo(P)<lim).slice(0,close?2:9);
  const slim=view.w<700;if((i===L.HA||i===L.HB)&&!close){lastShot=null;const dd=slim?50:27,up=.17*Math.max(200,view.h-(ins.top||0)-(ins.bottom||0))*2*TAN*dd/view.h;return fly({t:new V3(P.x*(slim?.45:.62),P.y+up,P.z*.5),th:FRONT+(i===L.HA?.14:-.14),ph:.05,d:dd},duration)}
  const b=bestAngle(i,[P,...near.map(posn)],ins);const dMin=close?9:slim?19:18,d=clamp(b.d,dMin,close?17:44);b.t.lerp(P,close?.55:near.length?(slim?.72:.3):0);lastShot=null;return fly({t:b.t,th:b.th,ph:b.ph,d},duration)}
 function frame(ids,{duration=2.4,apart=false}={}){const l=(ids||[]).map(I).filter(k=>k>=0).map(posn);if(!l.length)return Promise.resolve(false);if(l.length===1)return flyTo(ids.find(q=>I(q)>=0),{duration});focus=new Set(ids.slice(0,14).map(I));if(easy)l.push(...l.map(p=>p.clone().add(new V3(0,apart?1.6:2.8,0))));/* room for the portraits */const ins=insets(),c=l.reduce((s,p)=>s.add(p),new V3()).multiplyScalar(1/l.length);const base=Math.hypot(c.x,c.z)<5?FRONT:Math.atan2(c.z,c.x);let best=null;for(const da of apart?[0,.3,-.3,.6,-.6,.9,-.9,1.2,-1.2,1.5,-1.5]:[0,.4,-.4,.8,-.8,1.2,-1.2]){const th=base+da,ph=.05,f=fit(l,th,ph,ins,path?1.14:1.24,1.6);let s=-f.d*.1-Math.abs(da)*(apart?.5:1.2)-Math.abs(wrap(th-cam.th))*(easy?0:.25);if(apart)s+=2.4*Math.min(8,Math.abs((l[1].x-l[0].x)*Math.sin(th)-(l[1].z-l[0].z)*Math.cos(th)));if(!best||s>best.s)best={s,th,ph,...f}}lastShot=null;const d=Math.max(best.d,apart?9:15);let ph=best.ph;if(easy&&best.t.y<-2)ph=clamp(Math.asin(clamp((7-best.t.y)/d,-1,1)),.05,.42);return fly({t:best.t,th:best.th,ph,d},duration)}
 const ring3=(r,y)=>[0,1,2,3,4,5,6,7].map(k=>new V3(Math.cos(k*.785)*r,y,Math.sin(k*.785)*r));
 function shot(name,{duration=2.6,stay=false}={}){lastShot=name;focus=null;const ins=insets(),ph=view.w<view.h,k=Q.spread;let pts,th=FRONT,el=.05,pad=1.02;
  // a full tree fills these numbers. A small one is looked at from nearer by
  const X=L.extent,up=clamp(X.up/48,.26,1.25),down=clamp(X.down/38,.32,1),top=clamp(X.top+3,20,56),low=clamp(X.low-5,-47,-13);if(name==='roots'){pts=[...ring3((ph?26:34)*k*down,low*.55),...ring3((ph?16:20)*k*down,low+1),new V3(0,2.5,0)];th=FRONT-.3;el=.015}else if(name==='trunk'){pts=[...ring3(ph?9:12,-5),...ring3(ph?9:12,20)];el=.05}else if(name==='crown'){pts=[...ring3((ph?28:44)*k*up,Math.min(ph?20:15,top*.45)),...ring3((ph?24:30)*k*up,top-6),new V3(0,top+2,0)];th=FRONT+.3;el=.03}
  else{pts=[...ring3((ph?49:47)*k*up,Math.min(22,top*.7)),...ring3(38*k*down,low*.55),new V3(0,top+(ph?4:0),0),new V3(0,low-(ph?2:0),0)];if(Math.abs(wrap(cam.th-FRONT))<.6)th=cam.th}
  if(stay)th=cam.th;let f=fit(pts,th,el,ins,pad);
  // a tree that is nearly all roots would pull the eye under the snow: look from a little higher instead
  if(name!=='roots'&&f.t.y+Math.sin(el)*f.d<5){el=clamp((5-f.t.y)/f.d,el,.22);f=fit(pts,th,el,ins,pad)}return fly({t:f.t,th,ph:el,d:f.d},duration)}

 // ---- hands
 const ptr=new Map();let moved=0,pinch=0,downAt=0,vel=0;const limits=()=>{goal.d=clamp(goal.d,6,255);goal.ph=clamp(goal.ph,-.62,1.2);goal.t.y=clamp(goal.t.y,-47,58);const r=Math.hypot(goal.t.x,goal.t.z);if(r>50){goal.t.x*=50/r;goal.t.z*=50/r}};
 const shove=(dx,dy,k)=>{const e=camera.matrixWorld.elements;goal.t.x+=(e[0]*dx-e[4]*dy)*k;goal.t.y+=(e[1]*dx-e[5]*dy)*k;goal.t.z+=(e[2]*dx-e[6]*dy)*k};const pan=(dx,dy)=>shove(-dx,-dy,2*TAN*goal.d/view.h);
 const zoomAt=(f,x,y)=>{const d0=goal.d;goal.d=clamp(goal.d*f,6,255);shove(x-(view.w-view.inR)/2,y-(view.h-view.inB+view.inT)/2,2*TAN*(d0-goal.d)/view.h*.9);if(f>1)goal.t.lerp(new V3(0,2,0),clamp((goal.d-80)/110,0,1)*.16);limits()};
 const local=e=>{const r=canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 const wake=()=>{lastShot=null;idle=0;swing=0;cancelFlight()};
 function pick(x,y,t){const h=labels.hit(x,y);if(h>=0)return h;let best=-1,bs=1e9;for(let i=0;i<nP;i++){if(!alive(i))continue;const br=pData[i*4];if(br<.09)continue;const s=labels.project(i,U.uTime.value);if(!s.on)continue;const R=sizes[i]*s.k,reach=Math.max(t?34:15,Math.min(R*1.5,70)+(t?16:6)),d=Math.hypot(s.x-x,s.y-y);if(d>reach)continue;const v=d-R*.6-rankOf(PEOPLE[i],i)*9+s.d*.035+(1-br)*30;if(v<bs){bs=v;best=i}}return best}
 const off=[],on=(t,n,f,o)=>{t.addEventListener(n,f,o);off.push(()=>t.removeEventListener(n,f,o))};
 on(canvas,'pointerdown',e=>{if(!interactive)return;try{canvas.setPointerCapture(e.pointerId)}catch{}ptr.set(e.pointerId,local(e));if(ptr.size===1){moved=0;downAt=performance.now()}else moved=99;pinch=0;vel=0});
 on(canvas,'pointermove',e=>{if(!interactive)return;const p=local(e),o=ptr.get(e.pointerId);if(!o){if(e.pointerType==='mouse'){const h=pick(p[0],p[1],false);if(h!==hover){hover=h;settling=Math.max(settling,1);labels.poke();canvas.classList.toggle('eng-hot',h>=0)}}return}
  const dx=p[0]-o[0],dy=p[1]-o[1];ptr.set(e.pointerId,p);moved+=Math.abs(dx)+Math.abs(dy);if(moved<(e.pointerType==='mouse'?4:9))return;wake();canvas.classList.add('eng-drag');
  if(ptr.size===1){if(e.buttons&2||e.shiftKey)pan(dx,dy);else{goal.th+=dx*.0052;goal.ph+=dy*.0036;vel=dx*.0052}}else{const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),cx=(a[0]+b[0])/2,cy=(a[1]+b[1])/2;if(pinch){zoomAt(clamp(pinch.d/d,.8,1.25),cx,cy);pan(cx-pinch.x,cy-pinch.y)}pinch={d,x:cx,y:cy}}limits()});
 const upF=e=>{if(!ptr.has(e.pointerId))return;const p=ptr.get(e.pointerId);ptr.delete(e.pointerId);pinch=0;canvas.classList.remove('eng-drag');if(!interactive||e.type==='pointercancel')return;if(ptr.size===0){if(moved<(e.pointerType==='mouse'?5:12)&&performance.now()-downAt<900&&e.button!==2){const i=pick(p[0],p[1],e.pointerType!=='mouse');idle=0;if(i>=0){pB[i]=2;settling=2;fx.ping(swayJS(pos[i],U.uTime.value,new V3()),[1,.85,.6],sizes[i]*5);bus.select(PEOPLE[i].id)}}else if(!reduced()&&e.pointerType!=='mouse')goal.th+=vel*7}};
 on(canvas,'pointerup',upF);on(canvas,'pointercancel',upF);on(canvas,'pointerleave',()=>{if(hover>=0){hover=-1;settling=1;canvas.classList.remove('eng-hot')}});on(canvas,'contextmenu',e=>e.preventDefault());
 on(canvas,'wheel',e=>{e.preventDefault();if(!interactive)return;wake();const p=local(e);zoomAt(Math.exp(clamp(e.deltaY*(e.deltaMode===1?18:1),-120,120)*(e.ctrlKey?.009:.0016)),p[0],p[1])},{passive:false});
 on(canvas,'keydown',e=>{if(!interactive)return;const k=e.key,c=[(view.w-view.inR)/2,(view.h-view.inB+view.inT)/2];let ok=true;if(k==='ArrowLeft')goal.th+=.14;else if(k==='ArrowRight')goal.th-=.14;else if(k==='ArrowUp')goal.t.y+=goal.d*.06;else if(k==='ArrowDown')goal.t.y-=goal.d*.06;else if(k==='+'||k==='=')zoomAt(.86,...c);else if(k==='-'||k==='_')zoomAt(1.16,...c);else ok=false;if(ok){e.preventDefault();wake();limits()}});

 // ---- time
 let growth=null;const setU=y=>{U.uYear.value=y;U.uYearY.value=yOf(y);world.setSweep(clamp(y,1500,2026));settling=Math.max(settling,.6)};const alive=i=>bornYear[i]<=U.uYear.value+.4&&pData[i*4+2]>.05;
 function endGrowth(ok){if(growth){const g=growth;growth=null;if(ok)setU(g.to);g.done(ok)}}
 const inside=y=>drawn(clamp(+y||NOW,START,NOW));function growTo(y,seconds=6){endGrowth(false);y=inside(y);if(seconds<=.02||!running){setU(y);return Promise.resolve(true)}return new Promise(done=>{growth={from:U.uYear.value,to:y,t:0,T:seconds,done}})}
 function setYear(y,{animate=false}={}){y=inside(y);if(animate&&!reduced()){growTo(y,clamp(Math.abs(y-U.uYear.value)/90,.7,2.6))}else{endGrowth(false);setU(y)}}

 // ---- showing the way
 let run=null;const linkPts=(a,b)=>{let ch=L.links.get(a+'>'+b),rev=false;if(!ch){ch=L.links.get(b+'>'+a);rev=true}const A=pos[a],B=pos[b];let pts=[];if(ch&&ch.length){for(const[id]of ch){let q=curveOf(L.limbs[id]).getSpacedPoints(30);if(L.limbs[id].kind==='trunk')q=q.filter(p=>p.y>2.2);pts.push(...q)}if(pts.length>1)rev=pts[0].distanceTo(A)>pts[pts.length-1].distanceTo(A);const s=rev?B:A;if(pts[0].distanceTo(s)>.8)pts.unshift(...new THREE.CatmullRomCurve3([s.clone(),s.clone().lerp(pts[0],.5).add(new V3(0,-.4,0)),pts[0].clone()]).getPoints(8));if(rev)pts.reverse()}
   else{const m=A.clone().lerp(B,.5);m.y+=A.distanceTo(B)*.16;pts=new THREE.CatmullRomCurve3([A.clone(),m,B.clone()]).getPoints(20)}return pts};
 function stopRun(){if(run){const r=run.res;run=null;r?.(false)}fx.set(0,null,0,0,0);path=null}
 function highlight(ids,{path:isPath=false,follow=true,onStep,deep=false}={}){stopRun();ends=null;const list=(ids||[]).map(I).filter(i=>i>=0);if(!list.length){hi=null;showKin();labels.poke();return Promise.resolve(true)}
  hi=new Set(list);if(!isPath||list.length<2){setTargets(hi,deep?.015:.34,deep?.02:.26);labels.poke();return Promise.resolve(true)}
  ends=new Set([list[0],list[list.length-1]]);path=list;setTargets(hi,.06,.13);const pts=[],stops=[0];let len=0;for(let k=1;k<list.length;k++){for(const p of linkPts(list[k-1],list[k])){const q=pts[pts.length-1];if(q){const d=q.distanceTo(p);if(d<.02)continue;len+=d}pts.push(p)}stops.push(len)}
  const road=fx.setRoad(pts);fx.PU.uHead.value=0;fx.PU.uPulse.value=-99;fx.PU.uRoad.value=0;for(const i of list)pT[i]=.3;pT[list[0]]=1;labels.poke();
  return new Promise(res=>{const seen=flights,me=run={road,stops,list,t:-1.1,T:clamp(1.4+.62*(list.length-1),2.4,10),k:0,res,onStep,loop:0};if(follow)queueMicrotask(()=>{if(run===me&&flights===seen)frame(ids,{duration:2.4})})})}
 const tmp=new V3();function stepRun(dt){const PU=fx.PU;if(!run){if(PU.uRoad.value>.004)PU.uRoad.value*=Math.exp(-dt*5);else if(PU.uRoad.value>0){PU.uRoad.value=0;fx.clearRoad()}return}PU.uRoad.value+=(1-PU.uRoad.value)*(1-Math.exp(-dt*4));const r=run,len=r.road.len;r.t+=dt;if(reduced()&&r.t<r.T)r.t=r.T;
  const reach=s=>{while(r.k<r.stops.length&&s>=r.stops[r.k]-.05){const i=r.list[r.k],end=r.k===r.stops.length-1;pT[i]=1;pB[i]=end?3.4:2.4;settling=3;if(end||!easy)fx.ping(pos[i],[1,.82,.5],end?7:3.6);if(!reduced())fx.spark(pos[i],end?50:14,end?5:2.4);labels.poke();try{r.onStep?.(PEOPLE[i].id,r.k)}catch(e){console.error(e)}r.k++}};
  if(r.t<0)return;if(r.t<r.T){const u=r.t/r.T,e=u<.5?lerp(u,2*u*u,.55):lerp(u,1-2*(1-u)*(1-u),.55),s=e*len;PU.uHead.value=s;fx.at(r.road,s,tmp);fx.set(0,tmp,2.1,0,1.15,[1,.74,.38],30);fx.spark(tmp,2,.9);reach(s)}
  else{PU.uHead.value=len+60;reach(len+1);if(r.res){r.res(true);r.res=null;fx.set(0,null,0,0,0)}if(!reduced()){r.loop+=dt;const C=clamp(len/16,2.6,6),c=r.loop%(C+2.2);if(r.loop>1.2&&c<C){const s=c/C*len;PU.uPulse.value=s;fx.at(r.road,s,tmp);fx.set(0,tmp,1.1,0,.55,[1,.74,.38],15)}else{PU.uPulse.value=r.loop>1.2?PU.uPulse.value+dt*22:-99;fx.set(0,null,0,0,0)}}}}

 // ---- someone new
 let star=null,fresh=-1;const addMeshes=[];
 function addPerson(p,{fly:go=true}={}){if(!p||!p.id)return Promise.resolve(false);if(L.idx.has(p.id))return Promise.resolve(true);const at=PEOPLE.findIndex(q=>q.id===p.id);if(at<nP||at>=CAP)return Promise.resolve(false);while(nP<at)addPerson(PEOPLE[nP],{fly:false});
  if(star)star.finish();const i=nP++;fresh=i;L.idx.set(p.id,i);const par=(p.parents||[]).map(I).filter(k=>k>=0&&k!==i),sp=(p.spouses||[]).map(s=>I(s.id)).filter(k=>k>=0&&k!==i),sib=par.length?childrenOf(PEOPLE[par[0]].id).map(I).filter(k=>k>=0&&k!==i):[];L.kind[i]=par.length||!sp.length?'crown':'spouse';L.descN[i]=1;
  if(L.HA<0){L.HA=i;L.kind[i]='core'}
  // a child of the heart takes one of the free boughs, someone who marries a lone heart stands beside them
  const lead=par[0]??sp[0]??(L.HA===i?-1:L.HA),A=lead<0?new V3(...L.seats[0]):pos[lead],yr=Math.min(drawn(p.year||NOW),2022),r=rng(hash(p.id)),h=Math.hypot(A.x,A.z)||1;let want=A.clone();if(par.length){if(sib.length)want=sib.reduce((s,k)=>s.add(pos[k]),new V3()).multiplyScalar(1/sib.length);else want.add(new V3(A.x/h*2.6,3.2,A.z/h*2.6));want.y=clamp(yOf(yr)-1,A.y+1.8,A.y+4.4)}
  const core=q=>q===L.HA||q===L.mate||L.heart.includes(q),bough=par.some(core)?L.open.shift():null,seat=lead<0?L.seats[0]:!par.length&&sp[0]===L.HA&&L.HB<0&&!L.taken?L.seats[1]:null;if(seat===L.seats[1]){L.taken=true;L.mate=i}
  // no free bough left: beside the brothers and sisters, up where the trunk opens
  if(par.some(core)&&!bough){const up=sib.map(k=>pos[k]).filter(q=>q.y>8);want=up.length?up[Math.floor(r()*up.length)].clone().add(new V3(0,1.5,0)):new V3((r()-.5)*14,17,(r()-.5)*14)}
  let best=bough||seat?{c:new V3(...(bough?.p||seat))}:null;if(!best)for(let k=0;k<420;k++){const a=r()*6.283,d=1.7+r()*(par.length?4.5:1.6),c=new V3(want.x+Math.cos(a)*d,want.y+(r()-.5)*(par.length?4:1.6),want.z+Math.sin(a)*d);if(c.y<1.5&&A.y>0)continue;let near=9;for(let j=0;j<i;j++)near=Math.min(near,pos[j].distanceTo(c));const s=Math.min(near,2.5)*4-c.distanceTo(want)-c.distanceTo(A)*.25+Math.hypot(c.x,c.z)*.06;if(!best||s>best.s)best={s,c}}
  pos[i]=best.c;pData.set([1,0,0,0],i*4);pT[i]=1;sizes[i]=.52;bornYear[i]=Math.min(yr,Math.floor(U.uYear.value));people.set(i,pos[i],bornYear[i],.52,.8,hash(p.id+'s'),false);
  const mk=[];const limb=(a,b,kind)=>{if(nL>=LCAP)return;const pair=kind==='pair',s=pos[a],e=pos[b],d=s.distanceTo(e),m=s.clone().lerp(e,.5);m.y+=pair?-Math.min(1.3,d*.2):d*.12;if(!pair){m.x+=(e.z-s.z+d*.4)*.16;m.z-=(e.x-s.x-d*.4)*.16}const id=nL++,y=bornYear[i]-1;L.limbs[id]={pts:[s.toArray(),m.toArray(),e.toArray()],r0:pair?.05:.13,r1:pair?.05:.07,y0:Math.min(y,bornYear[a]),y1:y,a,b,ps:pair?undefined:[a],kind,tone:2,segs:18,sides:6,glow:1.1};lT[id]=1;lData.set([1,0,0,0],id*4);L.links.set(a+'>'+b,[[id,1]]);mk.push(id)};
  if(bough)for(const q of par)if(core(q))L.links.set(q+'>'+i,[[bough.id,1]]);
  par.forEach((q,j)=>{if(L.links.has(q+'>'+i))return;if(j&&core(q)&&core(par[0]))L.links.set(q+'>'+i,L.links.get(par[0]+'>'+i)||[]);else limb(q,i,'twig')});sp.forEach(q=>limb(q,i,'pair'));if(mk.length){const m=new THREE.Mesh(limbGeometry(mk.map(k=>L.limbs[k]),{segs:1,sides:1,hair:1},mk[0]),limbMat);m.frustumCulled=false;m.renderOrder=2;scene.add(m);addMeshes.push(m)}
  const lv=makeLeaves(U,leafList(i,18,1.15));scene.add(lv);addMeshes.push(lv);pTex.needsUpdate=lTex.needsUpdate=true;
  if(go){const rel=[pos[i],...par.map(posn),...sp.map(posn),...sib.slice(0,5).map(posn)].filter(q=>q.distanceTo(pos[i])<18);const b=bestAngle(i,rel,insets());b.t.lerp(pos[i],.35);fly({t:b.t,th:b.th,ph:b.ph+.03,d:clamp(b.d,17,46)},2.2)}
  return new Promise(res=>{const land=()=>{pB[i]=4;settling=3.5;fx.ping(pos[i],[.75,1,.85],8);fx.ping(pos[i],[1,.85,.55],4.5);if(!reduced())fx.spark(pos[i],110,6.5);for(const k of[...par,...sp])pB[k]=1.8;labels.poke()};star={i,mk,t:reduced()?3.2:-1,T:3.1,land,landed:false,finish(){pData[i*4+2]=1;mk.forEach(k=>lData[k*4+1]=1);pTex.needsUpdate=lTex.needsUpdate=true;fx.set(1,null,0,0,0);star=null;res(true)}}})}
 // Taken back: the light, its limbs and its name go out, or come on again. Nobody else moves
 function hide(id,gone=true){const i=I(id);if(i<0)return;if(star?.i===i)star.finish();if(gone&&fresh===i)fresh=-1;pData[i*4+2]=gone?0:1;for(let k=0;k<nL;k++){const l=L.limbs[k],own=l.fam?l.fam.includes(i)&&l.fam.every(c=>PEOPLE[c].gone||c===i):l.b===i||l.a===i&&!(l.b>=0);if(own)lData[k*4+1]=gone?0:1}pTex.needsUpdate=lTex.needsUpdate=true;settling=2;labels.poke()}
 function stepStar(dt){const s=star;if(!s)return;s.t+=dt;if(s.t<0)return;const u=Math.min(1,s.t/s.T),e=u*u*(1.6-.6*u),g=clamp((s.t-s.T+1.25)/1.3,0,1);for(const k of s.mk)lData[k*4+1]=soft(g)*1.001;lTex.needsUpdate=true;
  if(u<1){const P=pos[s.i],M=camera.matrixWorld.elements,D=cam.d,from=new V3(P.x-M[0]*D*.4,P.y+D*.27,P.z-M[2]*D*.4),c=from.clone().lerp(P,.55);c.y+=D*.06;const p=from.multiplyScalar((1-e)*(1-e)).addScaledVector(c,2*(1-e)*e).addScaledVector(P,e*e);fx.set(1,p,1.7+e,0,.35+.9*Math.min(1,u*3),[.78,.95,.86],28);fx.spark(p,3,1);return}
  if(!s.landed){s.landed=true;s.land();fx.set(1,null,0,0,0)}const v=clamp((s.t-s.T)/.7,0,1);pData[s.i*4+2]=v<1?1-Math.pow(1-v,3)*Math.cos(v*5):1;pTex.needsUpdate=true;if(v>=1&&s.t>s.T+1)s.finish()}

 // ---- names
 labels=makeLabels(root,{camD:()=>cam.d,L,pos,camera,V3,view,years:world.years,idx:I,count:()=>nP,alive,bright:i=>pData[i*4],size:i=>sizes[i]*1.05,year:()=>U.uYear.value,time:()=>U.uTime.value,state:()=>({sel,hover,fresh,focus,hi,path,ends,rings:U.uRings.value})});
 off.push(bus.on('select',id=>{sel=id==null?-1:I(id);ringK=0;if(id!=null)fresh=-1;if(sel>=0&&alive(sel)){pB[sel]=Math.max(pB[sel],1.6);if(!reduced())fx.spark(pos[sel],18,1.7)}settling=2;showKin();labels.poke();if(id==null)settleInsets()}));off.push(bus.on('mode',()=>setTimeout(()=>{if(flight||dead)return;const s=lastShot;if(s&&running)shot(s,{duration:1.6});else settleInsets()},0)));
 if(bus.state.selected)sel=I(bus.state.selected);

 // ---- heartbeat
 function tick(now){raf=0;if(!running||dead)return;raf=requestAnimationFrame(tick);const raw=(now-prev)/1000;prev=now;const dt=clamp(raw,.001,.06);
  if(raw<.2){slow=raw>.028?slow+raw:Math.max(0,slow-raw*2);if(slow>2.6&&time>4){slow=0;if(adapt===1){adapt=.75;resize()}else if(level==='high'&&!Q.low){adapt=1;setQuality('low');adapt=.99}else if(adapt>.75){adapt=.72;resize()}}}
  time+=dt;U.uTime.value=reduced()?time*.35:time;U.uCalm.value=reduced()?.5:1;U.uWave.value=reduced()?-999:-64+(time+7)%19*10.5;bloom.strength=lerp(.24,.44,clamp((cam.d-18)/90,0,1));
  if(growth&&!frozen){const g=growth;g.t+=raw<.25?raw:dt;const u=Math.min(1,g.t/g.T);setU(lerp(g.from,g.to,u<.5?lerp(u,2*u*u,.5):lerp(u,1-2*(1-u)*(1-u),.5)));if(u>=1)endGrowth(true)}
  U.uGrow.value+=((growth?1:0)-U.uGrow.value)*(1-Math.exp(-dt*(growth?3:1.1)));
  const h=path?1:hi?.55:0;hush+=(h-hush)*(1-Math.exp(-dt*2.4));U.uHush.value=hush;U.uSel.value+=((sel>=0||hi?1:0)-U.uSel.value)*(1-Math.exp(-dt*3));
  if(frozen);else if(flight)stepFlight(dt);else{idle+=dt;const k=1-Math.exp(-dt*7);
   const want=orbitOn&&!reduced()&&!ptr.size&&idle>4?1:0;orbitK+=(want-orbitK)*(1-Math.exp(-dt*(want?.7:5)));if(orbitK>.001){if(cam.d>62&&sel<0&&!path)goal.th+=dt*(easy?.014:.026)*orbitK;else{const o=Math.sin(swing*.16)*.13;swing+=dt*orbitK;goal.th+=Math.sin(swing*.16)*.13-o}}
   cam.t.lerp(goal.t,k);for(const q of['th','ph','d'])cam[q]+=(goal[q]-cam[q])*k;if(!easy){const k2=1-Math.exp(-dt*3);for(const q of['r','b','tp'])cam[q]+=(goal[q]-cam[q])*k2}}
  if(easy){const k=1-Math.exp(-dt*.62);for(const q of['r','b','tp']){still[q]+=(goal[q]-still[q])*k;cam[q]+=(still[q]-cam[q])*k}}
  if(!frozen)stepRun(dt);stepStar(dt);fx.update(dt);
  if(sel>=0&&alive(sel)){swayJS(pos[sel],U.uTime.value,tmp);ringK+=(1-ringK)*(1-Math.exp(-dt*3.2));fx.set(2,tmp,Math.min(sizes[sel]*.86,30*2*TAN*camera.position.distanceTo(tmp)/view.h)*(2.6-1.6*ringK),2,.85*ringK,[1,.77,.42],19)}else{ringK=0;fx.set(2,null,0,2,0)}
  easeStates(dt);applyCam();labels.update(U.uTime.value,dt);last.uniforms.uT.value=time%10;composer.render(dt)}
 const start=()=>{if(!raf&&running&&!dead){prev=performance.now();raf=requestAnimationFrame(tick)}};
 // a window that changes shape gets the same view, fitted again. The hands of a visitor, the film and a small change of height are left alone
 let refit=0,fw=0,fh=0;const ro=new ResizeObserver(()=>{resize();if(!fw){fw=view.w;fh=view.h}clearTimeout(refit);refit=setTimeout(()=>{if(dead||!running||view.w===fw&&Math.abs(view.h-fh)<90)return;fw=view.w;fh=view.h;if(lastShot&&!easy)shot(lastShot,{duration:.9,stay:true})},140)});ro.observe(host);off.push(()=>{ro.disconnect();clearTimeout(refit)});
 on(canvas,'webglcontextlost',e=>e.preventDefault());on(canvas,'webglcontextrestored',()=>{resize();start()});
 resize();setU(drawn(NOW));await shot('overview',{duration:0});renderer.compile(scene,camera);start();

 return{flyTo,frame,shot,dissolve,freeze(v){frozen=!!v},setCalm(v){easy=!!v;if(easy)Object.assign(still,{r:cam.r,b:cam.b,tp:cam.tp});else{cutNext=false;clearTimeout(cutTimer);uncover(.8)}},setYear,growTo,getYear:()=>real(U.uYear.value),highlight,addPerson,hide,
  setOrbit(v){orbitOn=!!v;idle=v?3:0},setInteractive(v){interactive=!!v;canvas.style.pointerEvents=v?'':'none';canvas.tabIndex=v?0:-1;ptr.clear();if(!v)hover=-1},setLabels:m=>labels.setMode(m),
  screenPos(id){const i=I(id);if(i<0)return{x:0,y:0,visible:false};const s=labels.project(i,U.uTime.value);return{x:s.x,y:s.y,visible:s.on&&alive(i)}},
  setInsets(o){override=o?{...o,mode:bus.state.mode}:null;settleInsets();if(flight?.to&&!flight.calm){const n=insets();flight.to.r=n.right||0;flight.to.b=n.bottom||0;flight.to.tp=n.top||0}},setQuality,
  pause(){if(!running)return;running=false;cancelAnimationFrame(raf);raf=0;if(flight){const f=flight;flight=null;setBoth(f.to);f.done(true)}endGrowth(true)},resume(){if(running||dead)return;running=true;resize();start()},
  dispose(){dead=true;running=false;cancelAnimationFrame(raf);off.forEach(f=>f());cancelFlight();endGrowth(false);stopRun();fx.dispose();world.dispose();labels.dispose();[limbGeo,limbMat,people.geometry,people.material,leaves.geometry,leaves.material,embers.geometry,embers.material,pTex,lTex].forEach(o=>o.dispose());addMeshes.forEach(m=>{m.geometry.dispose();if(m.material!==limbMat)m.material.dispose()});composer.renderTarget1.dispose();composer.renderTarget2.dispose();bloom.dispose();last.dispose?.();renderer.dispose();root.remove()},
  _debug:{L,pos,scene,cam,goal,U,labels,renderer,bloom,pick:(x,y,t)=>PEOPLE[pick(x,y,t)]?.id,quality:()=>level+' '+adapt}}}
