// The journeys: a night globe engraved like an old sea chart, where each trip draws its own wake.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {JOURNEYS as DATA} from './journeys/auto.js';
import {BY_ID,NOW,yr} from './data.js';
import {countryOf} from './journeys/places.js';
import * as bus from './bus.js';
import {R,dir,latlon,slerp,north,east,stopWorker} from './journeys/geo.js';
import {buildRoute} from './journeys/routes.js';
import {GLYPHS,MOVES} from './journeys/glyphs.js';
import {makeGlobe} from './journeys/globe.js';
import {createPanel,CSS} from './journeys/panel.js';
import {createNames} from './journeys/names.js';
const V3=THREE.Vector3,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,soft=t=>t*t*t*(t*(t*6-15)+10),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},turn=a=>Math.atan2(Math.sin(a),Math.cos(a)),RAD=Math.PI/180;
const SEAS=[['Atlantic Ocean',36,-41],['Pacific Ocean',12,-150],['Indian Ocean',-18,78]];

export async function createJourneys(host){
 const small=()=>view.w<=760,low3=()=>view.h<=520&&view.w>view.h/* a phone on its side */,touch=matchMedia('(pointer: coarse)').matches,low=touch&&Math.min(screen.width,screen.height)<900||(navigator.hardwareConcurrency||8)<4,reduced=()=>!!bus.state.reduced;
 const style=document.createElement('style');style.textContent=CSS;document.head.append(style);
 const root=document.createElement('div');root.className='jr-root';host.append(root);
 let renderer;try{renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false,stencil:false,depth:false})}catch(e){root.remove();style.remove();throw new Error('3D is not available on this device')}
 const canvas=renderer.domElement;canvas.className='jr-gl';canvas.tabIndex=0;canvas.setAttribute('role','application');canvas.setAttribute('aria-label','A globe of our family journeys. Drag to spin, pinch or scroll to move closer. Arrow keys turn, plus and minus move closer or away.');root.append(canvas);renderer.setClearColor(0x04070a,1);renderer.toneMapping=THREE.NoToneMapping;
 const namesBox=document.createElement('div');namesBox.className='jr-names';namesBox.setAttribute('aria-hidden','true');root.append(namesBox);const names=createNames(namesBox);
 const births=DATA.births.filter(b=>{const p=BY_ID.get(b.id);return p&&!p.living&&!p.added&&!p.loved}).map(b=>({...b,year:+yr(BY_ID.get(b.id).birth)||BY_ID.get(b.id).year||NOW}));
 const groups=new Map();for(const b of births){const k=b.lat+','+b.lon;if(!groups.has(k))groups.set(k,{key:'b'+k,n:dir(b.lat,b.lon),name:String(b.name||b.place||'').replace(/\s*\(.*?\)/g,'').split(',')[0].trim()||'Here',people:[],sure:b.certain!==false,said:b.said});const g=groups.get(k);g.people.push(b.id);if(g.said!==b.said)g.said=''}
 for(const g of groups.values())g.name=(g.said||g.name).split(',')[0];const spots=[...groups.values()].sort((a,b)=>b.people.length-a.people.length);for(const g of spots)g.people.sort((a,b)=>BY_ID.get(a).year-BY_ID.get(b).year);
 // the names of the countries that matter most to this family, and the great seas
 const lands=new Map();for(const b of births)if(b.country)lands.set(b.country,(lands.get(b.country)||0)+1);
 const LANDS=[...[...lands].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([c])=>countryOf(c)).filter(Boolean).map(c=>[c.name,c.lat,c.lon]),...SEAS.map(s=>[...s,'sea'])];
 // the side of the world to show first: where most of the lights and roads are
 const heartOf=()=>{const w=[...spots.map(g=>[g.n,Math.sqrt(g.people.length)]),...trips.flatMap(t=>[t.r.pos[0],t.r.pos.at(-1)].map(n=>[n,1.5]))],s=new V3();for(const[n,k]of w)s.addScaledVector(n,k);if(!w.length)return{lat:24,lon:-30,wide:90};if(s.length()<.15*w.reduce((a,b)=>a+b[1],0))s.copy(w.slice().sort((a,b)=>b[1]-a[1])[0][0]);const[lat,lon]=latlon(s.normalize());let far=0,all=0;for(const[n,k]of w){far+=Math.abs(turn((latlon(n)[1]-lon)*RAD))/RAD*k;all+=k}return{lat:clamp(lat*.8,-32,38),lon,wide:clamp(far/all*.9,10,48)}};
 const gl=renderer.getContext(),MOST=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),gl.getParameter(gl.MAX_TEXTURE_SIZE)); // the largest picture this device can draw
 const G=makeGlobe(low,births,MOST<4096),U=G.U,camera=new THREE.PerspectiveCamera(34,1,.01,3000);
 const trips=DATA.journeys.map(j=>{const r=buildRoute(j,DATA.places);return{j,r,g:G.route(r),a:0}}),byId=new Map(trips.map(t=>[t.j.id,t])),view0=heartOf();U.uYear.value=NOW;

 const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:low?2:4,depthBuffer:false});const composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(G.scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),low?.30:.36,.50,.66);composer.addPass(bloom);
 const last=new ShaderPass({uniforms:{tDiffuse:{value:null},uT:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 vU;uniform sampler2D tDiffuse;uniform float uT;float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
  vec3 tone(vec3 x){float m=max(x.r,max(x.g,x.b));float t=m<.55?m:.55+.45*(1.-exp(-(m-.55)/.45*.62));vec3 c=x*(t/max(m,1e-4));return mix(c,vec3(t),smoothstep(.9,5.,m)*.55);}
  void main(){vec3 c=texture2D(tDiffuse,vU).rgb;vec2 q=vU-.5;float v=dot(q,q);c*=1.-smoothstep(.06,.56,v)*.58;c=tone(clamp(c,0.,60.)*1.15);c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(vU*917.+fract(uT))-.5)/190.;gl_FragColor=vec4(c,1.);}`});composer.addPass(last);

 // ---- size
 const view={w:1,h:1,k:1};let adapt=1;
 function resize(){const w=Math.max(1,host.clientWidth||innerWidth),h=Math.max(1,host.clientHeight||innerHeight);view.w=w;view.h=h;view.k=clamp(h/900,.72,1.9)*(w<=760?.86:1);const d=Math.min(Math.min(devicePixelRatio||1,low?1.5:2)*adapt,MOST/w,MOST/h);renderer.setPixelRatio(d);renderer.setSize(w,h,false);composer.setPixelRatio(d);composer.setSize(w,h);const b=low?.36:.5;bloom.setSize(w*d*b,h*d*b);camera.fov=w<h?46:34;camera.aspect=w/h;U.uDpr.value=d*Math.max(1,Math.min(1.6,h/1000));U.uRes.value.set(w*d,h*d)}
 const ro=new ResizeObserver(()=>{if(live){resize();if(phase==='choose'&&!drag.on)goal.d=Math.min(goal.d,home())}});ro.observe(host);

 // ---- camera: a point on the globe, how far away, how tilted, which way it looks
 const half=()=>Math.min(camera.fov/2*RAD,Math.atan(Math.tan(camera.fov/2*RAD)*view.w/view.h));
 const home=()=>{const room=ambient||!small()?.80:.92;return R/Math.sin(half()*room)-R};
 const cam={n:dir(view0.lat,view0.lon),d:900,tilt:0,b:0,x:0,y:0},goal={n:dir(view0.lat,view0.lon),d:300,tilt:0,b:0},own={b:0,t:0,z:0},spin={x:0,y:0};let flight=null;
 const N=new V3(),E=new V3(),F=new V3(),Rt=new V3(),P=new V3(),t1=new V3(),t2=new V3(),t3=new V3();
 const freeTilt=d=>lerp(50*RAD,0,sm(Math.log(5),Math.log(150),Math.log(d)));
 function aim(){const n=cam.n,b=cam.b+own.b,t=clamp(cam.tilt+own.t,0,76*RAD),d=clamp(cam.d*Math.exp(own.z),2.6,1400);north(n,N);east(n,E);F.copy(N).multiplyScalar(Math.cos(b)).addScaledVector(E,Math.sin(b));P.copy(n).multiplyScalar(R);camera.position.copy(P).addScaledVector(n,d*Math.cos(t)).addScaledVector(F,-d*Math.sin(t));camera.up.copy(F).multiplyScalar(Math.cos(t)).addScaledVector(n,Math.sin(t));camera.lookAt(P);camera.setViewOffset(view.w,view.h,cam.x,cam.y,view.w,view.h);camera.updateMatrixWorld();
  const c=camera.position,alt=Math.max(.02,c.length()-R);U.uCam.value.copy(c);U.uAlt.value=alt;U.uDist.value=d;U.uWide.value=sm(20,90,d);U.uNear.value=1-sm(7,26,d);G.sky.material.uniforms.uInv.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).invert();
  Rt.copy(F).cross(n).normalize();const lowK=1-sm(4,70,d);U.uLight.value.copy(n).multiplyScalar(.42).addScaledVector(Rt,.85*(1-lowK*.6)).addScaledVector(F,.18+lowK*1.1).normalize();return d}
 // where the page needs the globe to sit, so words never cover it
 function shift(){if(ambient)return[0,view.h*.075];const s=small();if(phase==='choose')return s&&low3()?[view.w*.22,0]:s?[0,view.h*.215]:[clamp(view.w*.28,390,500)*.44,0];if(s&&!low3())return[0,Math.min(view.h*.27,(panelH||300)*.46)];if(low3())return[-view.w*.23,view.h*.02];return phase==='sail'||phase==='fly'?[-view.w*.10,view.h*.01]:[-view.w*.19,view.h*.03]}
 const ahead=(r,s,o)=>r.at(clamp(s,0,r.len),o);
 function follow(r,s,o={n:new V3()}){const d=r.distAt(s)*(small()?1.9:1.6);ahead(r,s+d*.07,o.n);ahead(r,s-d*.10,t1);ahead(r,s+d*.30,t2);t3.copy(t2).sub(t1);north(o.n,N);east(o.n,E);const th=Math.atan2(t3.dot(E),t3.dot(N));o.b=16*RAD*Math.sin(th);o.d=d;o.tilt=lerp(52,46,sm(6,27,d))*RAD;return o}
 function frame(r){const big=sm(.12,.8,r.rad),d=Math.sin(Math.min(r.rad,1.5))*R/Math.tan(half()*(small()?.72:.60))+R*(1-Math.cos(Math.min(r.rad,1.5)))*.6;return{n:r.mid.clone(),d:clamp(d,4.5,home()),tilt:lerp(34,6,big)*RAD,b:0}}
 function fly(to,dur){const a={n:cam.n.clone(),d:cam.d*Math.exp(own.z),tilt:cam.tilt,b:turn(cam.b+own.b)};own.b=own.t=own.z=0;spin.x=spin.y=0;const arc=a.n.angleTo(to.n)*R,top=Math.max(a.d,to.d),hump=Math.max(0,Math.log(Math.min(home(),Math.max(top,arc*1.05))/top));return new Promise(ok=>{flight?.ok(false);flight={a,to,hump,t:0,dur:Math.max(.01,dur),ok}})}

 // ---- state
 let live=false,ambient=false,phase='choose',cur=null,run=null,paused=false,auto=false,raf=0,prev=0,time=0,idle=0,yearNow=NOW,yearTo=NOW,peek=null,panelH=0,gone=0,face=1,faceTo=1,slow=0,frames=0,wantCraft=0,craftA=0,lamp=0,moving=0,wait=null;
 const panel=createPanel(root,DATA,{pick:id=>play(id),all:()=>{if(!trips.length)return;auto=true;go(trips[0].j.id,{all:true})},toggle,step:n=>{if(!trips.length)return;const i=trips.indexOf(cur)+n;const a=auto;go(trips[(i+trips.length)%trips.length].j.id,{all:a})},list:choose,back:()=>bus.setMode('explore'),peek:id=>{peek=id?byId.get(id):null;idle=0;if(peek&&phase==='choose'&&!reduced()&&!flight){const f=frame(peek.r);goal.n.copy(f.n);goal.d=clamp(f.d*1.7,16,home())}else if(!peek&&phase==='choose'&&!flight)goal.d=Math.max(goal.d,home())},person:id=>{bus.setMode('explore');bus.select(id)},place:key=>{const g=spots.find(s=>s.key===key);if(g)land(g)}},low,spots);
 const land=g=>{panel.card(g);flight?.ok(false);flight=null;if(phase!=='choose')return;idle=0;const to={n:g.n.clone(),d:small()?40:30,tilt:freeTilt(30),b:0};if(reduced())jump(to);else{fly(to,1.9);goal.n.copy(g.n);goal.d=to.d;goal.tilt=to.tilt;goal.b=0}};
 const visible=v=>{canvas.style.opacity=v?1:0};
 const settle=ok=>{const r=run;if(!r)return;run=null;r.ok(ok)};
 function choose(){settle(false);auto=false;cur=null;phase='choose';paused=false;yearTo=NOW;peek=null;panel.mode('choose');spin.x=spin.y=0;const to={n:dir(view0.lat,view0.lon),d:home(),tilt:0,b:0};if(reduced())jump(to);else{fly(to,2.6).then(()=>{});Object.assign(goal,{d:to.d,tilt:0,b:0});goal.n.copy(to.n)}idle=0}
 function jump(to){flight?.ok(false);flight=null;visible(false);setTimeout(()=>{own.b=own.t=own.z=0;cam.n.copy(to.n);cam.d=to.d;cam.tilt=to.tilt;cam.b=to.b;goal.n.copy(to.n);goal.d=to.d;goal.tilt=to.tilt;goal.b=to.b;visible(true)},live&&time>.5?380:0)}
 function toggle(){if(phase==='done')return go(cur.j.id);paused=!paused;panel.state(paused?'paused':'on')}
 const nap=(s)=>new Promise(ok=>{wait={t:s,ok}});
 // One whole voyage. Resolves true at the end, false if something else took over.
 function go(id,{all=false,seconds}={}){
  const T=byId.get(id);if(!T){console.warn('no journey called',id);return Promise.resolve(false)}
  if(!live)start(bus.state.mode==='film');settle(false);if(!all)auto=false;wait=null;flight?.ok(false);flight=null;
  cur=T;paused=false;peek=null;const token=run={};token.p=new Promise(ok=>token.ok=ok);token.id=id;token.at=performance.now();const r=T.r,i=trips.indexOf(T);
  if(yearNow>T.j.year+120&&phase==='choose')yearNow=Math.max(T.j.year-60,900);yearTo=T.j.year;
  if(!ambient){panel.mode('play');panel.fill(T.j,i,trips.length);panel.state('on');panelH=panel.height()}
  const whole=seconds??(ambient?16:0),up=clamp(1.7+cam.n.angleTo(r.pos[0])*1.1+Math.abs(Math.log(cam.d/r.distAt(0)))*.22,3.2,6),down=4.6,rest=ambient?1:1.4;let dur=whole?Math.max(5,whole-up-down-rest):r.base*1.5;
  T.g.u.uHead.value=0;T.g.marks.uDone.value=0;T.t=0;T.done=false;wantCraft=0;craftA=0;
  (async()=>{const still=()=>run===token&&live;
   if(ambient&&!reduced()){// in the film the map holds still and drifts a little closer, while the trip draws itself
    const f=frame(r),a={n:f.n.clone(),d:f.d*1.22,tilt:f.tilt,b:0};flight?.ok(false);flight=null;own.b=own.t=own.z=0;cam.n.copy(a.n);cam.d=a.d;cam.tilt=a.tilt;cam.b=0;goal.n.copy(f.n);goal.d=f.d;goal.tilt=f.tilt;goal.b=0;T.fixed=true;T.dur=Math.max(7,whole*.72);wantCraft=1;fly({...f,d:f.d*1.04},whole+6);phase='rest';await nap(2.2);if(!still())return;phase='sail';await new Promise(ok=>T.end=ok);if(!still())return;T.done=true;phase='rest';await nap(Math.max(1,whole-T.dur-2.2));if(!still())return;settle(true);return}
   if(reduced()){phase='rest';jump(frame(r));await nap(.5);if(!still())return;T.fixed=true;phase='sail';T.dur=Math.max(4,dur*.6)}
   else{phase='fly';T.fixed=false;T.dur=dur;const f0=follow(r,0);aim2.n.copy(f0.n);aim2.d=f0.d;aim2.tilt=f0.tilt;aim2.b=f0.b;await fly(f0,up);if(!still())return;phase='sail'}
   wantCraft=1;await new Promise(ok=>T.end=ok);if(!still())return;
   T.done=true;phase='rest';if(!ambient&&bus.state.sound)try{window.__app?.sound?.chime?.(BY_ID.get(T.j.who[0])?.gen??0)}catch{}
   if(!reduced()){await fly(frame(r),down);if(!still())return}
   {const f=frame(r);goal.n.copy(cam.n);goal.d=f.d;goal.tilt=f.tilt;goal.b=0}
   phase='done';if(!auto)panel.state('done');await nap(rest);if(!still())return;settle(true);
   if(auto&&!ambient){const n=trips[i+1];if(n){await nap(1.6);if(live&&cur===T&&auto&&phase==='done')go(n.j.id,{all:true})}else{auto=false;panel.state('done')}}
  })();
  return token.p}
 // show(id) followed at once by play(id) means the same voyage, not two
 function play(id,o){if(run&&run.id===id&&performance.now()-run.at<600)return run.p;return go(id,o)}

 // ---- drawing
 const want=[],o2={n:new V3()},aim2={n:new V3(),d:1,tilt:0,b:0};let shed=0,rolled=0,lit=null;
 const fit=kind=>{const c=G.craft,m=MOVES[kind]||{};c.uWh.value.forEach((v,i)=>v.set(...(m.wheels?.[i]||[0,0,0])));c.uLeg.value.forEach((v,i)=>v.set(...(m.legs?.[i]||[0,0,0,0])));c.uRod.value=m.rod?1:0};
 function tick(now){if(!live)return;raf=requestAnimationFrame(tick);const real=clamp((now-prev)/1000||.016,.001,.25)/* a slow start can hand us a time from before we began */,dt=Math.min(.05,real);prev=now;time+=dt;U.uT.value=time%3600;
  frames++;if(frames>30){slow=lerp(slow,real,.06);if(slow>.024&&adapt>.56&&frames>90){adapt*=.82;frames=0;slow=.016;resize()}}
  if(!paused&&wait){wait.t-=dt;if(wait.t<=0){const w=wait;wait=null;w.ok()}}
  // the voyage
  moving=lerp(moving,phase==='sail'&&!paused?1:0,1-Math.exp(-dt*3));
  if(phase==='sail'&&cur){if(!paused)cur.t=Math.min(1,cur.t+dt/cur.dur);const s=cur.r.sOf(cur.t);cur.g.u.uHead.value=s;if(!cur.fixed){follow(cur.r,s,o2);{const k=1-Math.exp(-dt*2.4),q=1-Math.exp(-dt*7);aim2.n.lerp(o2.n,q).normalize();aim2.d=Math.exp(lerp(Math.log(aim2.d),Math.log(o2.d),k));aim2.tilt=lerp(aim2.tilt,o2.tilt,k);aim2.b+=turn(o2.b-aim2.b)*k}goal.d=aim2.d;goal.tilt=aim2.tilt;goal.b=aim2.b;{cam.n.lerp(aim2.n,1-Math.exp(-dt*7)).normalize();const lag=cam.n.angleTo(o2.n)*R,most=cam.d*.10;if(lag>most)cam.n.lerp(o2.n,1-most/lag).normalize()}cam.d=Math.exp(lerp(Math.log(cam.d),Math.log(goal.d),1-Math.exp(-dt*2.6)));cam.tilt=lerp(cam.tilt,goal.tilt,1-Math.exp(-dt*1.6));cam.b+=turn(goal.b-cam.b)*(1-Math.exp(-dt*1.7))}if(cur.t>=1&&cur.end){const e=cur.end;cur.end=null;e()}}
  // a flight between two views
  if(flight&&!paused){const f=flight;f.t=Math.min(1,f.t+dt/f.dur);const k=soft(f.t),hp=4*k*(1-k);slerp(f.a.n,f.to.n,k,cam.n);cam.d=Math.exp(lerp(Math.log(f.a.d),Math.log(f.to.d),k)+f.hump*hp);cam.tilt=lerp(f.a.tilt,f.to.tilt,k)*(1-Math.min(.7,f.hump*.6)*hp);cam.b=f.a.b+turn(f.to.b-f.a.b)*k;if(f.t>.62&&phase==='fly')wantCraft=1;if(f.t>=1){flight=null;f.ok(true)}}
  else if(!flight&&(phase==='choose'||phase==='done')){idle+=drag.on||peek||panel.cardOpen()?0:dt;
   if(!drag.on){const v=Math.exp(-dt*2.6);spin.x*=v;spin.y*=v;if(Math.abs(spin.x)+Math.abs(spin.y)>1e-5)nudge(spin.x*dt,spin.y*dt)}
   if(phase==='choose'&&idle>5&&!reduced()){const c=sm(5,10,idle),[la,lo]=latlon(goal.n);const g=view0.lon+view0.wide*Math.sin(time*.07);dir(lerp(la,view0.lat,c*dt*.3),lo+clamp(turn((g-lo)*RAD)/RAD,-6,6)*c*dt*.5,goal.n);goal.d=lerp(goal.d,home(),c*dt*.4)}
   const k=1-Math.exp(-dt*(peek?1.9:7));cam.n.lerp(goal.n,k).normalize();cam.d=Math.exp(lerp(Math.log(cam.d),Math.log(goal.d),1-Math.exp(-dt*(peek?1.7:5))));const tt=phase==='choose'?freeTilt(goal.d):Math.max(goal.tilt*.999,freeTilt(goal.d)*.9);cam.tilt=lerp(cam.tilt,Math.min(tt,freeTilt(goal.d)+34*RAD),1-Math.exp(-dt*2));cam.b=turn(cam.b)*Math.exp(-dt*1.5)}
  if(!drag.on&&(phase==='sail'||phase==='fly'||phase==='rest')){drag.rest=(drag.rest||0)+dt;if(drag.rest>1.4){const e=Math.exp(-dt*1.1);own.b*=e;own.t*=e;own.z*=e}}
  const[sx,sy]=shift(),sk=1-Math.exp(-dt*(time<.3?99:1.7));cam.x=lerp(cam.x,sx,sk);cam.y=lerp(cam.y,sy,sk);
  const d=aim(),px=2*Math.tan(camera.fov/2*RAD)*d/view.h;
  // finer shores where the eye is, and where it is going
  if(frames%10===0){if(d<30)G.look(cam.n);if(flight&&flight.to.d<30)G.look(flight.to.n);else if(phase==='sail'&&d<30)G.look(goal.n)}
  // years
  yearNow=Math.abs(yearTo-yearNow)<.4?yearTo:lerp(yearNow,yearTo,1-Math.exp(-dt*(phase==='choose'?1.6:2.3)));U.uYear.value=yearNow+(phase==='choose'?2:0);if(!ambient&&cur)panel.year(yearNow);
  // wakes
  const dash=Math.pow(2,Math.round(Math.log2(px*17))),many=phase==='choose';
  for(const t of trips){const a=many?(peek?(t===peek?1.35:.13):.5):t===cur?1.2:(cur&&(phase==='done'||phase==='rest')&&trips.indexOf(t)<trips.indexOf(cur)?.18:0);t.a=lerp(t.a,a,1-Math.exp(-dt*(t===cur?9:3)));if(t===cur&&phase==='fly')t.a=1.2;const on=t.a>.004;t.g.show(on,peek===t||t===cur);if(!on)continue;const u=t.g.u;u.uA.value=t.a;u.uDashL.value=dash;u.uFresh.value=Math.max(px*230,.02);u.uV.value=d*.34;u.uFoam.value=1-sm(34,80,d);if(t===cur){let f=0;for(const p of t.r.stops)if(p.s<=u.uHead.value-1e-4)f=p.s;u.uFrom.value=f}if(t!==cur)u.uHead.value=t.r.len;u.uLive.value=t===cur&&!many?lerp(u.uLive.value,phase==='sail'?1:0,1-Math.exp(-dt*2)):0;u.uRun.value=lerp(u.uRun.value,many?(peek===t?1:.55):t===cur&&t.done?1:0,1-Math.exp(-dt*2));t.g.marks.uFlat.value=Math.max(.3,Math.cos(cam.tilt+own.t));t.g.marks.uDone.value=lerp(t.g.marks.uDone.value,t===cur&&t.done?1:0,1-Math.exp(-dt*1.6))}
  // close in, the land away from the road goes dark. The light changes roads only while it is out.
  {const F=U.uFocus,want=cur&&!many&&lit===cur?1:0;if(cur&&!many&&lit!==cur&&(ambient&&!lit||F.value<.01||d>26)){lit=cur;F.value=ambient?1:0}else F.value+=(want-F.value)*(1-Math.exp(-dt*(want?2:4)));
   if(lit&&!many){const r=lit.r,h=r.at&&lit.g.u.uHead.value,a=clamp(h-d*2,0,r.len),b=clamp(h+d*2,0,r.len);U.uRt.value.forEach((v,i)=>r.at(lerp(a,b,i/6),v))}}
  // the traveller
  if(cur&&!many){const s=cur.g.u.uHead.value,c=G.craft;ahead(cur.r,s,U.uShip.value);ahead(cur.r,s+d*.05,t2);ahead(cur.r,s-d*.05,t1);t3.copy(t2).sub(t1).normalize();Rt.setFromMatrixColumn(camera.matrixWorld,0);const q=t3.dot(Rt);if(Math.abs(q)>.14)faceTo=q>0?1:-1;if(craftA<.02)face=faceTo;face+=(faceTo-face)*(1-Math.exp(-dt*8));const kind=cur.r.glyphAt(s),gi=GLYPHS.indexOf(kind);if(c.uG.value!==gi){if(craftA<.05||cur.swap>1){c.uG.value=gi;fit(kind);cur.swap=0}else cur.swap=(cur.swap||0)+dt*5}else cur.swap=0;
   const wave=kind.startsWith('ste')||kind==='ship',fly2=kind==='plane',m=moving,w=time;c.uRock.value=wave?(Math.sin(w*1.25)*.045+Math.sin(w*.71)*.025)*(.4+.6*m):kind==='train'?0:fly2?Math.sin(w*.8)*.03:kind==='wagon'?Math.sin(w*4.1)*Math.sin(w*1.7)*.022*m:Math.sin(w*8)*.02*m;c.uBob.value=fly2?.16+Math.sin(w*.9)*.018:wave?Math.sin(w*1.7)*.012-(kind==='steamboat'?.03:.055):kind==='train'?Math.sin(w*21)*.003*m:Math.abs(Math.sin(w*(kind==='wagon'?4:7.5)))*.016*m;c.uFace.value=face;c.uFlat.value=Math.cos(cam.tilt+own.t);rolled+=dt*m*(kind==='train'?210:kind==='car'?190:kind==='steamboat'?95:kind==='wagon'?70:0);c.uRoll.value=rolled;c.uGait.value+=dt*m*(kind==='horse'||kind==='cattle'?5.2:kind==='walk'?4.4:3.6);c.uStep.value=reduced()?0:m*(kind==='walk'?7:kind==='wagon'||kind==='cattle'?11:kind==='horse'?16:0);   if(phase==='sail'&&!paused&&!reduced()&&craftA>.3){shed+=dt*(low?9:20)*m;t2.copy(U.uShip.value).cross(t3).normalize();while(shed>1){shed--;G.spark.emit(U.uShip.value,t2,t3,px/R)}}c.uSmoke.value=(kind==='train'||kind.startsWith('ste'))?.25+.75*m:0;
   const sz=(cur.fixed?(ambient?104:96):phase==='done'||phase==='rest'?84:ambient?150:134)*view.k*(small()?.86:1);c.uSize.value=lerp(c.uSize.value,sz,1-Math.exp(-dt*1.6))}
  craftA=lerp(craftA,many?0:wantCraft,1-Math.exp(-dt*3));G.craft.uA.value=craftA*(1-Math.min(1,cur?.swap||0));lamp=lerp(lamp,many||phase==='fly'&&!wantCraft?0:phase==='done'||phase==='rest'?.55:1,1-Math.exp(-dt*1.4));U.uLamp.value=lamp;U.uLampR.value=clamp(d*.0027,.0004,.17);
  G.birth.uB.value=many?1:.85;G.birth.uSpread.value=6.5;G.birth.uK.value=lerp(1,.42,sm(20,200,d));G.rivers.material.uniforms.uA.value=.80*(1-sm(60,260,d))+.10;G.coast.material.uniforms.uA.value=lerp(.62,.15,sm(25,240,d));G.spark.step(paused?0:dt);if(!ambient){panel.rose(-(cam.b+own.b),many?0:1);if(cur)panel.along(cur.g.u.uHead.value/cur.r.len)}
  label(d);last.uniforms.uT.value=time;composer.render(dt)}

 const many=()=>phase==='choose';const scr=n=>{t3.copy(n).multiplyScalar(R).project(camera);return[(t3.x+1)*view.w/2,(1-t3.y)*view.h/2,n.dot(camera.position)>R*1.0005]};
 let since=0;function label(d){want.length=0;let avoid=null;const dt=.016;
  if(ambient&&host.style.opacity==='0'); // the film is taking the map away: its words go first
  else if(phase==='choose'){if(d>75)for(const[t,la,lo,k]of LANDS)want.push({key:'l'+t,text:t,kind:k||'land',n:LN[t],a:sm(75,120,d)*(k?.62:.95),gap:k?0:10,spot:0})}
  else if(cur){const r=cur.r,s=cur.g.u.uHead.value,L=r.stops.length-1,sail=phase==='sail'||phase==='fly';const c=scr(U.uShip.value),z=G.craft.uSize.value;if(craftA>.2)avoid=[c[0]-z*.66,c[1]-z*.86,c[0]+z*.66,c[1]+z*.10];
   const order=r.stops.map((p,i)=>i).sort((a,b)=>sail&&!cur.fixed?Math.abs(r.stops[a].s-s)-Math.abs(r.stops[b].s-s):((b===L)-(a===L))||((b===0)-(a===0))||a-b);
   for(const i of order){const p=r.stops[i];let a=1;if(sail){const u=(p.s-s)/d;a=u>0?1-sm(.75,1.15,u):1-sm(1.3,2.0,-u);if(phase==='fly')a=i===0?sm(.55,.9,flight?.t??1):0}if(!sail&&small()&&i&&i!==L)a=0;if(cur.fixed&&!cur.done&&i&&i!==L){let last=0;r.stops.forEach((q,k)=>{if(q.s<=s+1e-4)last=k});a=i===last?1:0}else if(cur.fixed)a=1;/* a held map names only the two ends and where they are now */if(a>.01)want.push({key:'p'+p.key,text:i===0||i===L||ambient?p.name:p.name.split(',')[0],side:Math.abs(p.s-s)<d*.02&&craftA>.2?z*.66+12:18,kind:i===0||i===L?'end':'place',n:p.v,a,gap:18,spot:1,home:phase==='done'})}
   if(phase==='sail'&&!cur.fixed)for(const p of r.seas){const a=1-sm(.35,.85,Math.abs(p.s-s)/d);if(a>.01)want.push({key:'s'+p.name,text:p.name,kind:'sea',n:p.v,a:a*.85,gap:34,spot:1})}}
  if(!ambient&&(phase==='choose'||phase==='done')&&d<75){let n=0;const max=small()?7:16;for(const g of spots){if(n>=max)break;if(!g.sure||cur&&cur.r.stops.some(p=>p.v.angleTo(g.n)<.002))continue;const c=scr(g.n);if(!c[2]||c[0]<0||c[1]<0||c[0]>view.w||c[1]>view.h)continue;n++;want.push({key:g.key,text:g.name,kind:'small',n:g.n,a:1-sm(48,75,d),gap:16,spot:2})}}
  const no=avoid?[avoid]:[];if(ambient)no.push([0,0,view.w*.46,view.h*.155],[0,view.h*.79,view.w,view.h]);else{no.push([0,0,small()?214:232,76]);if(!many())no.push([view.w-(small()?92:142),0,view.w,small()?92:142])}if(phase==='choose'&&!small())no.push([0,view.h-86,520,view.h]);if(phase==='choose'){if(small())no.push(low3()?[view.w*.5,0,view.w,view.h]:[0,view.h*.5,view.w,view.h]);else no.push([view.w-clamp(view.w*.28,390,500)+20,0,view.w,view.h])}if(panel.cardOpen())no.push([20,view.h*(small()?.45:.33),small()?view.w:490,view.h]);else if(cur&&!ambient&&!many())no.push(low3()?[0,0,view.w*.54,view.h]:small()?[0,view.h-panelH,view.w,view.h]:[0,view.h-panelH,Math.min(700,view.w*.5),view.h]);names.draw(want,camera,view.w,view.h,no,dt,phase==='done'||phase==='choose'&&idle<5)}
 const LN=Object.fromEntries(LANDS.map(([t,a,o])=>[t,dir(a,o)]));

 // ---- hands on the globe
 const drag={on:false,rest:9,pts:new Map(),moved:0,gap:0,last:0};
 const free=()=>phase==='choose'||phase==='done';
 function nudge(dx,dy){const n=goal.n;north(n,N);east(n,E);const b=cam.b,cx=Math.cos(b),sx=Math.sin(b);t1.copy(n).addScaledVector(E,dx*cx+dy*sx).addScaledVector(N,-dx*sx+dy*cx).normalize();const[la,lo]=latlon(t1);dir(clamp(la,-78,82),lo,n)}
 function release(){if(phase==='rest'||phase==='done'){ // take over from the easing camera
   if(flight){goal.n.copy(cam.n);goal.d=cam.d;goal.tilt=cam.tilt}}}
 function zoomBy(k){idle=0;drag.rest=0;if(free()&&!flight){goal.d=clamp(goal.d*Math.exp(k),5,home()*1.25)}else own.z=clamp(own.z+k,-1.1,1.6)}
 const perPx=()=>2*Math.tan(camera.fov/2*RAD)*Math.max(cam.d,.5)/view.h/R;
 canvas.addEventListener('pointerdown',e=>{if(!live||ambient)return;try{canvas.setPointerCapture(e.pointerId)}catch{}drag.pts.set(e.pointerId,[e.clientX,e.clientY]);if(drag.pts.size===1){drag.moved=0;drag.x0=e.clientX;drag.y0=e.clientY}drag.on=true;drag.rest=0;idle=0;spin.x=spin.y=0;drag.last=performance.now();if(phase==='choose'&&flight){goal.n.copy(cam.n);goal.d=cam.d;flight.ok(false);flight=null}release();canvas.classList.add('jr-hold');if(drag.pts.size===2){const[a,b]=[...drag.pts.values()];drag.gap=Math.hypot(a[0]-b[0],a[1]-b[1])}});
 canvas.addEventListener('pointermove',e=>{const p=drag.pts.get(e.pointerId);if(!p){if(live&&!ambient&&free()&&e.pointerType==='mouse')canvas.classList.toggle('jr-hot',!!pick(e.clientX,e.clientY));return}const n=drag.pts.size,dx=(e.clientX-p[0])/n,dy=(e.clientY-p[1])/n;p[0]=e.clientX;p[1]=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);if(n===2){const[a,b]=[...drag.pts.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(drag.gap>10&&g>10)zoomBy(Math.log(drag.gap/g));drag.gap=g}
  if(free()&&!flight){const k=perPx(),now=performance.now(),t=Math.max(.008,(now-drag.last)/1000);drag.last=now;const vx=-dx*k,vy=dy*k/Math.max(.45,Math.cos(cam.tilt));nudge(vx,vy);spin.x=lerp(spin.x,clamp(vx/t,-2,2),.4);spin.y=lerp(spin.y,clamp(vy/t,-2,2),.4)}else{own.b=turn(own.b+dx*.0052);own.t=clamp(own.t-dy*.0036,-1.1,.35)}});
 const up=e=>{if(!drag.pts.delete(e.pointerId))return;if(!drag.pts.size){drag.on=false;drag.rest=0;canvas.classList.remove('jr-hold');if(performance.now()-drag.last>90)spin.x=spin.y=0;if(e.type==='pointerup'&&drag.moved<9&&free()){const g=pick(e.clientX,e.clientY);panel.card(g);if(g){goal.n.copy(g.n);goal.d=Math.min(goal.d,small()?34:24)}}}};
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('wheel',e=>{if(!live||ambient)return;e.preventDefault();zoomBy(clamp(e.deltaY*(e.deltaMode===1?16:1),-160,160)*(e.ctrlKey?.008:.0022))},{passive:false});
 function pick(x,y){const b=canvas.getBoundingClientRect();x-=b.left;y-=b.top;let best=null,m=touch?34:26;for(const g of spots){const c=scr(g.n);if(!c[2])continue;const q=Math.hypot(c[0]-x,c[1]-y)-Math.min(8,g.people.length*.4);if(q<m){m=q;best=g}}return best}
 canvas.addEventListener('keydown',e=>{if(ambient)return;const k=e.key,s=.09*clamp(cam.d/200,.02,1.4);const mv={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,s],ArrowDown:[0,-s]}[k];if(mv){idle=0;free()&&!flight?nudge(...mv):own.b=turn(own.b-Math.sign(mv[0])*.12);drag.rest=0}else if(k==='+'||k==='=')zoomBy(-.22);else if(k==='-'||k==='_')zoomBy(.22);else if(k===' '&&cur)toggle();else return;e.preventDefault()});
 const onKey=e=>{if(!live||ambient||bus.state.mode!=='journeys'||e.key!=='Escape')return;if(panel.cardOpen()){panel.card(null);e.preventDefault();e.stopImmediatePropagation()}else{e.preventDefault();bus.setMode('explore')}};addEventListener('keydown',onKey,true);

 // ---- on and off
 function start(amb){ambient=!!amb;root.classList.toggle('jr-amb',ambient);clearTimeout(gone);if(!live){live=true;prev=performance.now();frames=0;slow=.016;phase='choose';cur=null;time=0;face=1;host.style.visibility='visible';resize();const d=home();cam.n.copy(dir(view0.lat*.7,view0.lon+34));cam.d=d*(reduced()?1:1.7);cam.tilt=cam.b=0;own.b=own.t=own.z=0;goal.n.copy(dir(view0.lat,view0.lon));goal.d=d;yearNow=yearTo=NOW;const s=shift();cam.x=s[0];cam.y=s[1];visible(true);raf=requestAnimationFrame(tick)}else resize();void root.offsetWidth;root.classList.add('jr-on');panel.fixBack();setTimeout(()=>live&&panel.fixBack(),60)}
 function show(id,{ambient:amb=false,seconds}={}){start(amb);if(id&&byId.has(id))play(id,{seconds});else{settle(false);cur=null;auto=false;phase='choose';yearTo=NOW;panel.mode('choose')}return Promise.resolve()}
 function hide(){auto=false;settle(false);wait=null;flight=null;if(!live)return;live=false;cancelAnimationFrame(raf);drag.pts.clear();drag.on=false;root.classList.remove('jr-on');panel.card(null);clearTimeout(gone);gone=setTimeout(()=>{if(!live){host.style.visibility='hidden';names.clear()}},950)}
 const offMode=bus.on('mode',({mode})=>{if(live&&mode!=='journeys'&&mode!=='film')hide()});
 try{renderer.compile(G.scene,camera)}catch{}
 return{show,hide,play,ready:G.detail,pause(){paused=true;if(cur)panel.state('paused')},resume(){paused=false;if(cur)panel.state('on')},ids:trips.map(t=>t.j.id),
  dispose(){hide();clearTimeout(gone);offMode();ro.disconnect();removeEventListener('keydown',onKey,true);stopWorker();G.dispose();bloom.dispose();composer.dispose();rt.dispose();renderer.dispose();root.remove();style.remove()},
  get _dbg(){return{proj:scr,phase,cam,goal,cur:cur?.j.id,t:cur?.t,live,trips,view,adapt,own,U}}}}
