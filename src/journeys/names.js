// Place names floating over the globe. They fade behind the edge of the world and never sit on each other.
import * as THREE from 'three';
export function createNames(box){
 const pool=new Map(),v=new THREE.Vector3(),SPOT=[[0,-1],[0,1],[1,0],[-1,0]];
 return{draw(want,camera,w,h,avoid,dt,still){
  const now=new Set(),taken=[...avoid],k=1-Math.exp(-dt*5);
  for(const l of want){now.add(l.key);let e=pool.get(l.key);if(!e){const el=document.createElement('span');el.className='jr-n jr-'+l.kind;el.textContent=l.text;el.style.opacity=0;box.append(el);e={el,a:0,spot:l.spot??0,x:null};e.w=el.offsetWidth;e.h=el.offsetHeight;pool.set(l.key,e)}
   if(e.kind!==l.kind){e.kind=l.kind;e.el.className='jr-n jr-'+l.kind;e.w=e.el.offsetWidth;e.h=e.el.offsetHeight}
   const vis=(l.n.dot(camera.position)/100-1)*100;let t=vis>.004*100*Math.min(1,camera.position.length()/100-1)?(l.a??1):0;v.copy(l.n).multiplyScalar(100).project(camera);const px=(v.x+1)*w/2,py=(1-v.y)*h/2;if(v.z>1||px<-40||py<-40||px>w+40||py>h+40)t=0;
   if(t>0){let ok=false;const gap=l.gap??14,far=l.side??gap;for(let i=0;i<4&&!ok;i++){const s=((l.home?l.spot??0:e.spot)+i)%4,[dx,dy]=SPOT[s],cx=dy?Math.max(e.w/2+14,Math.min(w-e.w/2-14,px)):px+dx*(e.w/2+far),cy=py+dy*(e.h/2+gap),b=[cx-e.w/2-5,cy-e.h/2-2,cx+e.w/2+5,cy+e.h/2+2];if(b[0]<8||b[2]>w-8||b[1]<8||b[3]>h-8)continue;if(taken.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))continue;ok=true;if(e.spot!==s&&e.a>.05){t=0;if(e.a<.12){e.spot=s;e.x=null}}else e.spot=s;taken.push(b)}if(!ok)t=0}
   const[dx,dy]=SPOT[e.spot],gap=l.gap??14,far=l.side??gap;e.px=(dy?Math.max(e.w/2+14,Math.min(w-e.w/2-14,px)):px+dx*(e.w/2+far))-e.w/2;e.py=py+dy*(e.h/2+gap)-e.h/2;e.t=t}
  for(const[key,e]of pool){if(!now.has(key))e.t=0;e.a+=(e.t-e.a)*(e.t<e.a?1-Math.exp(-dt*14):k);if(e.a<.01&&!now.has(key)){e.el.remove();pool.delete(key);continue}e.el.style.opacity=e.a<.02?0:e.a.toFixed(3);if(e.a>=.02){const x=Math.round(e.px),y=Math.round(e.py),q=still&&e.sx!=null&&Math.abs(e.px-e.sx)<1.2&&Math.abs(e.py-e.sy)<1.2;if(!q||e.sx==null){e.sx=still?x:e.px;e.sy=still?y:e.py}e.el.style.transform='translate('+e.sx.toFixed(1)+'px,'+e.sy.toFixed(1)+'px)'}}},
 clear(){for(const e of pool.values())e.el.remove();pool.clear()}}}
