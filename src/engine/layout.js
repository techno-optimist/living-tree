// Pure layout: where every person stands and how every limb runs. No DOM, no 3D library.
// Years in here are drawn years (see time.js), never real ones.
import {PEOPLE,HOME,PARTNER,childrenOf,parentsOf,spousesOf} from '../data.js';
import {bornAt} from './time.js';

export const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>13;h=Math.imul(h,1274126177);h^=h>>>16;return(h>>>0)/4294967296};
export const rng=seed=>{let a=Math.floor(seed*4294967295)>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const TAU=Math.PI*2, F=Math.PI/2;                                // F is the front of the tree

// ---- how big this family's tree is drawn: girth of the trunk, reach of the crown and of the roots. 1 is a big old family.
export const SIZE={trunk:1,crown:1,root:1};

// ---- time to height. The ground is 1869. Smooth curves through a few marks.
const smooth=K=>{const n=K.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((K[i+1][1]-K[i][1])/(K[i+1][0]-K[i][0]));m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
 return x=>{if(x<=K[0][0])return K[0][1];if(x>=K[n-1][0])return K[n-1][1];let i=0;while(x>K[i+1][0])i++;const h=K[i+1][0]-K[i][0],t=(x-K[i][0])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*K[i][1]+(t3-2*t2+t)*h*m[i]+(-2*t3+3*t2)*K[i+1][1]+(t3-t2)*h*m[i+1]}};
export const yOf=smooth([[1480,-48],[1550,-43],[1600,-38],[1650,-32.5],[1700,-27],[1750,-21.5],[1800,-14.5],[1840,-7],[1869,0],[1888,15.5],[1900,20.5],[1915,26],[1940,36],[1965,44.5],[1990,48.5],[2026,52]]);
// Each year is a surface, like a growth ring: at the trunk it sits at yOf, out at the rim it lifts (old boughs) or bows down (young canopy).
const rim=smooth([[1480,-48],[1800,-14.5],[1840,-6.8],[1856,-2.2],[1869,7.5],[1880,10.5],[1890,13],[1900,15.5],[1915,19],[1940,25],[1965,30],[1990,35],[2026,39]]);
export const surf=(year,r)=>{const a=yOf(year),d=rim(year)-a,k=clamp(r/50,0,1.12);return a+d*(d>0&&a>-7?ss(1,25,r):k*k*(1.55-.55*k))};
const reach=smooth([[-48,.40],[-40,.62],[-30,.92],[-21,1],[-12,.80],[-5,.52],[0,.4]]);   // how wide the roots run at each depth
export const ringR=(year,spread=1)=>{const y=yOf(year);return(y<0?(reach(y)*50+3)*SIZE.root:(lerp(30,56,ss(0,20,y))-ss(38,56,y)*14)*lerp(SIZE.root,SIZE.crown,ss(0,8,y)))*spread};
export const trunkR=y=>SIZE.trunk*(y<0?6-y*.6:3.15+2.85*Math.exp(-y/2.6)+.6*ss(9,17,y));
export const axis=y=>{const k=ss(-1,9,y);return[(Math.sin(y*.19-.5)+.35)*1.05*k,Math.sin(y*.14+1)*.6*k]};

const P=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const sub3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=v=>Math.hypot(v[0],v[1],v[2]),unit=v=>{const l=len(v)||1;return[v[0]/l,v[1]/l,v[2]/l]},addS=(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
const dist=(a,b)=>len(sub3(a,b));
const ang=p=>Math.atan2(p[2],p[0]), rad=p=>Math.hypot(p[0],p[2]);
const wrap=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a};
const uniq=l=>[...new Set(l)];
// a limb thickens with the family it carries, but past a point the largest ones only a little
const thick=n=>n<150?Math.sqrt(n):12.247*Math.pow(n/150,.2);

// Nobody can be their own ancestor. Where the records say so, one link of the loop is left out of the drawing.
function noLoops(par){const N=par.length,seen=new Uint8Array(N);for(let s=0;s<N;s++){if(seen[s])continue;const st=[[s,0]];seen[s]=1;while(st.length){const t=st[st.length-1],l=par[t[0]];if(t[1]>=l.length){seen[t[0]]=2;st.pop();continue}const q=l[t[1]];if(seen[q]===1)l.splice(t[1],1);else{t[1]++;if(!seen[q]){seen[q]=1;st.push([q,0])}}}}}

const curvePt=(p,t)=>{const f=clamp(t,0,1)*(p.length-1),i=Math.min(p.length-2,Math.floor(f));return mix(p[i],p[i+1],f-i)};
// how far the drawing goes, so the first view can hold it
const extent=(pos,open,kind,X)=>{const o={up:0,top:0,down:0,low:0};const see=(p,m)=>{const r=rad(p)/X+m;if(p[1]>0){o.up=Math.max(o.up,r);o.top=Math.max(o.top,p[1]+m)}else{o.down=Math.max(o.down,r);o.low=Math.min(o.low,p[1]-m*.7)}};pos.forEach(p=>see(p,3));open.forEach(q=>see(q.p,4));return o};

export function buildLayout({spread:X=1}={}){
 const N=PEOPLE.length,idx=new Map(PEOPLE.map((p,i)=>[p.id,i]));
 const pos=new Array(N).fill(null),level=new Int16Array(N).fill(-1),kind=new Array(N);        // kind: core | crown | side | spouse
 const h=PEOPLE.map(p=>hash(p.id)),h2=PEOPLE.map(p=>hash(p.id+'~')),Y=PEOPLE.map(p=>bornAt(p.year));
 const HA=idx.get(HOME)??-1,HB=idx.get(PARTNER)??-1,heart=[HA,HB].filter(i=>i>=0);        // either may be missing: -1 is nobody
 const parI=PEOPLE.map(p=>uniq(parentsOf(p.id).map(i=>idx.get(i)))),spI=PEOPLE.map((p,i)=>uniq(spousesOf(p.id).map(q=>idx.get(q))).filter(q=>q!==i));noLoops(parI);
 const kidsI=PEOPLE.map((p,i)=>childrenOf(p.id).map(q=>idx.get(q)).filter(q=>parI[q].includes(i)));
 const guess=i=>PEOPLE[i].yearIsGuess?(h[i]-.5)*4:(h[i]-.5)*.9;

 // Share a patch of ground [a0,a1,r0,r1] between several families, always cutting the longer way. Neighbours stay neighbours, nothing crosses.
 const split=(list,w,g,put)=>{if(!list.length)return;if(list.length===1){put(list[0],g);return}
  const total=list.reduce((s,i)=>s+w(i),0);let acc=0,k=0,bd=1e9;for(let j=0,s=0;j<list.length-1;j++){s+=w(list[j]);const d=Math.abs(s-total/2);if(d<bd){bd=d;k=j+1;acc=s}}
  const f=acc/total,[a0,a1,r0,r1]=g,arc=(a1-a0)*(r0+r1)/2;if(arc>=(r1-r0)*.9){const m=lerp(a0,a1,f);split(list.slice(0,k),w,[a0,m,r0,r1],put);split(list.slice(k),w,[m,a1,r0,r1],put)}
  else{const m=Math.sqrt(lerp(r0*r0,r1*r1,f));split(list.slice(0,k),w,[a0,a1,r0,m],put);split(list.slice(k),w,[a0,a1,m,r1],put)}};
 const centre=g=>{const r=Math.sqrt((g[2]*g[2]+g[3]*g[3])/2),a=(g[0]+g[1])/2;return P(a,r,0)};
 const jig=(i,p,s)=>[p[0]+(h[i]-.5)*s,p[1],p[2]+(h2[i]-.5)*s];

 // ---- direct ancestors: the roots
 const anc=new Map();const ancN=(i,seen=new Set())=>{if(seen.has(i))return 0;seen.add(i);let n=1;for(const q of parI[i])n+=ancN(q,seen);return n};
 PEOPLE.forEach((p,i)=>{if(p.gen<=0)anc.set(i,ancN(i))});
 // how many stand below and above, and so how large to draw it all
 const reachOf=(from,next)=>{const s=new Set(),todo=[...from];while(todo.length)for(const q of next[todo.pop()])if(!s.has(q)){s.add(q);todo.push(q)}return s.size};
 const nAnc=heart.map(i=>reachOf([i],parI)),nDesc=reachOf(heart,kidsI),rootS=n=>clamp((15+4.6*Math.sqrt(n))/50,.38,1),many=clamp(N/260,0,1);
 SIZE.trunk=clamp(.52+.05*Math.sqrt(nDesc+nAnc.reduce((a,b)=>a+b,0)*.5+N*.1),.52,1);SIZE.crown=clamp((13+3.3*Math.sqrt(nDesc))/47,lerp(.34,.6,many),1);SIZE.root=rootS(Math.max(0,...nAnc));
 const G=SIZE.trunk,C=SIZE.crown,sideS=clamp((14+3*Math.sqrt(N))/54,.4,1);
 const seat=(s,y)=>P(F+s*.43,trunkR(1.4)+2.1*lerp(.75,1,G),y),seats=[seat(1,1.5),seat(-1,1.4)];const half=new Int8Array(N);heart.forEach((i,j)=>{pos[i]=seats[j].slice();kind[i]='core';level[i]=0;half[i]=j?1:-1});
 const rootPut=c=>(q,g)=>{if(pos[q]){return}const y=Math.min(yOf(Y[q])-h2[q]*1.1+.5,-3.4),cc=centre(g),deep=parI[q].length,from=heart.includes(c)?[0,0,0]:pos[c];const e=reach(y);let p=deep?mix(from,[cc[0]*X*e,0,cc[2]*X*e],c===HA||c===HB?.5:.55):[cc[0]*X*e,0,cc[2]*X*e];
  p=jig(q,p,2.2);const r=rad(p),lim=50*X*e;if(r>lim){p[0]*=lim/r;p[2]*=lim/r}pos[q]=[p[0],y,p[2]];kind[q]='core';level[q]=0;half[q]=half[c];split(parI[q],k=>Math.pow(anc.get(k)||1,.8),g,rootPut(q))};
 // two families share the ground. When only one of them is known, it has all of it
 {const sides=heart.filter(i=>parI[i].length),lone=sides.length===1;for(const i of sides){const n=nAnc[heart.indexOf(i)],s=rootS(n);split(parI[i],k=>Math.pow(anc.get(k)||1,.7),lone?[F-Math.PI,F+Math.PI,5*s,50*s]:i===HA?[F-.35,F+3.95,5*s,50*s]:[F-2.28,F-.35,5*s,Math.min(46,50*s)],rootPut(i))}}
 const core=[];for(let i=0;i<N;i++)if(kind[i]==='core')core.push(i);

 // ---- the descendants of the heart: the crown
 // where relatives marry, a child stands under both parents: each carries half, so nobody is counted twice and no limb swells
 const inCrown=new Set(),down=[...heart];while(down.length)for(const k of kidsI[down.pop()])if(!inCrown.has(k)){inCrown.add(k);down.push(k)}
 const load=new Float64Array(N),cnt=i=>{if(load[i])return load[i];let n=1+spI[i].reduce((s,q)=>s+(inCrown.has(i)&&inCrown.has(q)?0:.6),0);for(const k of kidsI[i])n+=cnt(k)/(inCrown.has(i)?Math.max(1,parI[k].filter(q=>inCrown.has(q)).length):1);return load[i]=Math.min(N*2,Math.round(n))},descN=Int32Array.from({length:N},(_,i)=>cnt(i));
 const put=(i,p,lift=0)=>{const r=rad(p)/X;pos[i]=[p[0],surf(Y[i],r)+guess(i)+lift,p[2]]};
 const crownPut=par=>(k,g)=>{if(pos[k])return;const c=centre(g);c[0]*=X;c[2]*=X;put(k,jig(k,kidsI[k].length?mix(pos[par],c,.56):c,1.6));kind[k]='crown';level[k]=0;split(kidsI[k],q=>Math.pow(descN[q],.8),g,crownPut(k))};
 const all=uniq(heart.flatMap(i=>kidsI[i])).filter(i=>!pos[i]);let fam=all.filter(i=>kidsI[i].length),quiet=all.filter(i=>!kidsI[i].length);if(fam.length<3){fam=all;quiet=[]}
 {const big=[...fam].sort((a,b)=>descN[b]-descN[a]),order=[0,4,2,1,5,3,6].map(j=>big[j]).filter(v=>v!==undefined);for(const b of big)if(!order.includes(b))order.push(b);
  const w=order.map(k=>Math.pow(descN[k],.72)+1),s=w.reduce((a,b)=>a+b,0);let a=(order.length===1?F:Math.PI)-TAU*w[0]/s/2;const near=order.length===1?.38:Math.max(X,.75)*lerp(.72,1,C);                        // the two largest families take the left and the right
  order.forEach((k,j)=>{const b=a+TAU*w[j]/s;put(k,P((a+b)/2,(9.5+h[k]*3)*near,0));kind[k]='crown';level[k]=0;split(kidsI[k],q=>Math.pow(descN[q],.8),[a+.03,b-.03,4*C,47*C],crownPut(k));a=b})}
 quiet.forEach((k,j)=>{put(k,P(F+.35+j*2.39996,5.2+h[k]*1.8,0));kind[k]='crown';level[k]=0});

 // ---- everyone else joins at the nearest relative
 const from=new Int32Array(N).fill(-1),how=new Array(N),sub=PEOPLE.map(()=>[]);let front=[];for(let i=0;i<N;i++)if(kind[i])front.push(i);
 const spread=()=>{while(front.length){const nx=[];for(const i of front)for(const[t,l]of[['sp',spI[i]],['kid',kidsI[i]],['par',parI[i]]])for(const q of l)if(q!==undefined&&level[q]<0){level[q]=level[i]+1;from[q]=i;how[q]=t;half[q]=half[i];kind[q]=t==='sp'&&kind[i]==='crown'?'spouse':'side';sub[i].push(q);nx.push(q)}front=nx}};spread();
 // families with no known link to the heart: each begins with whoever has the most family after them, and stands by itself
 const alone=[];{const seen=new Uint8Array(N);for(let i=0;i<N;i++){if(level[i]>=0||seen[i])continue;const all=[i];seen[i]=1;for(let j=0;j<all.length;j++)for(const q of[...parI[all[j]],...kidsI[all[j]],...spI[all[j]]])if(!seen[q]&&level[q]<0){seen[q]=1;all.push(q)}
  const e=all.reduce((a,b)=>descN[b]-(parI[b].length?1e6:0)>descN[a]-(parI[a].length?1e6:0)?b:a);kind[e]='side';level[e]=1;alone.push(e);front=[e];spread()}}
 const size=new Int32Array(N);const sz=i=>size[i]||(size[i]=1+sub[i].reduce((s,k)=>s+sz(k),0));for(let i=0;i<N;i++)sz(i);
 const maxY=i=>Math.max(yOf(Y[i]),...sub[i].map(maxY)),W8=k=>Math.pow(size[k],.75);
 // near: where this family sprang from, used to pull parents between their own parents and their children
 const sidePut=near=>(k,g)=>{const c=centre(g);c[0]*=X;c[2]*=X;const y=yOf(Y[k]),kids=sub[k].filter(q=>how[q]!=='sp'),a=(g[0]+g[1])/2;let start=near;
   if(y<-.2&&g[3]>20*sideS&&maxY(k)>1.5){const e=[Math.cos(a)*(9+h[k]*9)*X*sideS,0,Math.sin(a)*(9+h[k]*9)*X*sideS];pos[k]=[e[0],Math.min(-2.2,y),e[2]];start=P(a,17*X*sideS,0)}
   else put(k,jig(k,kids.length?mix(near,c,.52):c,1.8));
   mates(k);split(kids,W8,g,sidePut(rad(pos[k])>12*X*sideS?pos[k]:start))};
 const mates=i=>sub[i].filter(k=>how[k]==='sp').forEach((k,j)=>{const b=pos[i],a=ang(b)+(j%2?-1:1)*(F+(h[k]-.5)*1.2),y=surf(Y[k],rad(b)/X);pos[k]=[b[0]+Math.cos(a)*1.6,b[1]+clamp(y-b[1],-1.1,1.1),b[2]+Math.sin(a)*1.6];const g=ang(pos[k]),r=rad(pos[k])/X;const kids=sub[k].filter(q=>how[q]!=='sp');mates(k);split(kids,W8,[g-.3,g+.3,r+1,r+9],sidePut(pos[k]))});
 // half brothers and sisters of the two lines: the great low boughs, the first line's to the left, the second's to the right
 for(const s of[-1,1]){const g=[];for(const c of core)if(half[c]===s)for(const k of sub[c])if(how[k]==='kid'&&maxY(k)>1.5)g.push(k);g.sort((p,q)=>from[p]-from[q]||h[p]-h[q]);split(g,W8,s<0?[F+.42,F+2.86,20*sideS,54*sideS]:[F-2.86,F-.42,20*sideS,54*sideS],sidePut([0,0,0]))}
 for(const c of core){const a=ang(pos[c]),r=rad(pos[c])/X,wd=clamp(size[c]*.045,.22,.9),k=sub[c].filter(q=>!pos[q]&&how[q]!=='sp');mates(c);split(k,W8,[a-wd,a+wd,Math.max(3,r-3),r+9],(q,g)=>{const cc=centre(g);pos[q]=jig(q,[cc[0]*X,Math.min(surf(Y[q],20)+guess(q),-1.8),cc[2]*X],2);mates(q);split(sub[q].filter(z=>how[z]!=='sp'),W8,g,sidePut(pos[q]))})}
 for(let i=0;i<N;i++)if(kind[i]==='crown'){mates(i);const a=ang(pos[i]),r=rad(pos[i])/X;split(sub[i].filter(q=>!pos[q]),W8,[a-.2,a+.2,r,r+6],sidePut(pos[i]))}
 // the unlinked families stand round the back and the sides, just outside the rest
 if(alone.length){alone.sort((a,b)=>size[b]-size[a]);const n=alone.reduce((s,i)=>s+size[i],0),r0=lerp(9,26,sideS)*lerp(1,1.35,C),r1=Math.min(60,r0+7+2.6*Math.sqrt(n)),turn=[];alone.forEach((i,j)=>j%2?turn.push(i):turn.unshift(i));split(turn,W8,[F+.75,F+TAU-.75,r0,r1],(k,g)=>{sidePut(P((g[0]+g[1])/2,g[2],0))(k,g)})}
 for(let i=0;i<N;i++)if(!pos[i])pos[i]=from[i]>=0&&pos[from[i]]?jig(i,pos[from[i]],4):P(h[i]*TAU,20,yOf(Y[i]));

 // ---- gentle relaxing so nobody stands on anybody
 const home=pos.map(p=>p.slice()),fixed=new Uint8Array(N);for(const i of heart)fixed[i]=1;const mateOf=spI.map(l=>new Set(l));
 const tight=clamp(Math.cbrt(1100/N),.58,1),steps=N>1500?70:130;const need=PEOPLE.map((p,i)=>i===HA||i===HB?4.4:tight*(kind[i]==='core'?3.2:kind[i]==='crown'?3:kind[i]==='spouse'?2:2.3));
 const cell=3.7,key=(x,y,z)=>(x+512)*1048576+(y+512)*1024+(z+512),fl=Math.floor;
 for(let it=0;it<steps;it++){const grid=new Map();for(let i=0;i<N;i++){const p=pos[i],k=key(fl(p[0]/cell),fl(p[1]/cell),fl(p[2]/cell));const g=grid.get(k);g?g.push(i):grid.set(k,[i])}
  for(let i=0;i<N;i++){const p=pos[i],cx=fl(p[0]/cell),cy=fl(p[1]/cell),cz=fl(p[2]/cell);
   for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++){const g=grid.get(key(cx+x,cy+y,cz+z));if(g)for(const j of g)if(j>i){const q=pos[j];let dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],d=Math.hypot(dx,dy,dz)||.01;const want=mateOf[i].has(j)?1.85*tight:(need[i]+need[j])/2;
     if(d<want){const f=(want-d)/d*.34;if(d<.05){dx=h[i]-.5;dz=h[j]-.5}if(!fixed[i]){p[0]-=dx*f;p[1]-=dy*f*.35;p[2]-=dz*f}if(!fixed[j]){q[0]+=dx*f;q[1]+=dy*f*.35;q[2]+=dz*f}}}}}
  const cool=it<steps*.77?1:.3;
  for(let i=0;i<N;i++){if(fixed[i])continue;const p=pos[i],o=home[i];const b=how[i]==='sp'?pos[from[i]]:null;
   if(b){const d=dist(p,b);if(d>2){const f=(d-2)/d*.4;p[0]+=(b[0]-p[0])*f;p[2]+=(b[2]-p[2])*f;p[1]+=(b[1]-p[1])*f*.6}}
   else{p[0]+=(o[0]-p[0])*.02*cool;p[2]+=(o[2]-p[2])*.02*cool;p[1]+=(o[1]-p[1])*.13*cool}
   // keep the trunk clear, and keep people off the snow line
   const [ax,az]=axis(p[1]),rx=p[0]-ax,rz=p[2]-az,r=Math.hypot(rx,rz)||.1,min=p[1]>-6&&p[1]<13?trunkR(p[1])+(kind[i]==='crown'?1.5:4.5*sideS):p[1]<=-6?0:p[1]<24?4*G:1.6;if(r<min){p[0]+=rx/r*(min-r)*.5;p[2]+=rz/r*(min-r)*.5}
   const up=o[1]>0;if(up&&p[1]<3)p[1]+=(3-p[1])*.4;if(!up&&p[1]>-1.7)p[1]+=(-1.7-p[1])*.4}}

 // ---- which way growth runs through each person, so limbs pass through them smoothly instead of kinking
 const parentAt=i=>{const q=parI[i];if(!q.length)return null;return q.find(p=>kind[p]==='crown')??q.find(p=>kind[p]==='core')??q[0]};
 const mean=l=>l.reduce((s,k)=>addS(s,pos[k],1/l.length),[0,0,0]);
 const dir=PEOPLE.map((p,i)=>{if(i===HA||i===HB)return unit([-pos[i][0]*.12,1,-pos[i][2]*.12]);let v=[0,0,0];
  if(kind[i]==='core'){const c=kidsI[i].filter(k=>kind[k]==='core');if(c.length)v=addS(v,unit(sub3(mean(c),pos[i])),1);if(parI[i].length)v=addS(v,unit(sub3(pos[i],mean(parI[i]))),.8);return unit(addS(v,[0,1,0],.25))}
  const q=parentAt(i);if(q===HA||q===HB||q===null)v=addS(v,unit([pos[i][0],6,pos[i][2]]),1);else if(pos[q][1]<0&&pos[i][1]>1)v=addS(v,unit([pos[i][0],4,pos[i][2]]),1);else v=addS(v,unit(sub3(pos[i],pos[q])),1);
  if(kidsI[i].length)v=addS(v,unit(sub3(mean(kidsI[i]),pos[i])),.9);else v=addS(v,[0,.45,0],1);return unit(v)});

 // ---- limbs
 const limbs=[],links=new Map();const lk=(a,b)=>a+'>'+b;
 // a flowing curve from A (leaving along dA) to B (arriving along dB), with a little gnarl
 const flow=(A,dA,B,dB,seed,gn=.04,ka=.36,kb=.36,n)=>{const d=dist(A,B),p1=addS(A,dA,d*ka),p2=addS(B,dB,-d*kb),r=rng(seed),out=[A];n=n||clamp(Math.round(d/2.6),2,7);const amp=Math.min(d*gn,.8);
  for(let j=1;j<n;j++){const t=j/n,u=1-t,q=[0,1,2].map(k=>u*u*u*A[k]+3*u*u*t*p1[k]+3*u*t*t*p2[k]+t*t*t*B[k]+(r()-.5)*2*amp);out.push(q)}out.push(B);return out};
 const crownR=i=>.055+.085*thick(descN[i]),sideRd=i=>.05+.045*thick(size[i]),rootRad=i=>.09+.085*thick(anc.get(i)||1);
 const add=o=>{limbs.push({side:0,glow:1,segs:14,sides:6,a:-1,b:-1,...o});return limbs.length-1};
 const firstLine=new Set();if(HA>=0){const go=i=>{if(firstLine.has(i))return;firstLine.add(i);parI[i].forEach(go)};go(HA)}
 const segN=(pts,k=1.6,lo=8,hi=40)=>{let l=0;for(let i=1;i<pts.length;i++)l+=dist(pts[i],pts[i-1]);return Math.round(clamp(l*k,lo,hi))};

 // roots: each parent runs up into the child
 for(const c of core)for(const q of parI[c]){const s=hash(q+'r'+c),end=c===HA||c===HB,A=pos[q],B=pos[c];let pts;
   if(end){const t=ang(B)+(wrap(ang(A)-ang(B)))*.35,foot=P(t,trunkR(-1)+1.4*G,-2.2),dF=unit(sub3([B[0],2,B[2]],addS(foot,[Math.cos(t),0,Math.sin(t)],3)));pts=[...flow(A,dir[q],foot,dF,s,.05).slice(0,-1),foot,B]}else pts=flow(A,dir[q],B,dir[c],s,.055);
   const id=add({pts,r0:rootRad(q)*.95,r1:end?.34:rootRad(c)*.8,y0:Y[q],y1:Math.max(Y[q]+2,Y[c]),a:q,b:c,kind:'root',tone:firstLine.has(c)?0:1,segs:segN(pts,1.7,12,44),sides:anc.get(q)>8?10:7,glow:1.1});links.set(lk(q,c),[[id,1]])}

 // The trunk: one strand for each child of the heart, wound together, each with its own foot in the ground. A tree with few
 // children is filled out with free strands: leafy boughs that belong to nobody yet, and where a newcomer can find a place.
 const open=[],own=HA>=0?HA:0,growY=Math.max(1889,...all.map(c=>Y[c]));
 {const ks=all.map(c=>({c,B:pos[c],s:hash('strand'+c),big:descN[c]>2,dn:descN[c]})),FULL=nDesc<=45?5:0,big1=clamp(N/400,0,1),wide=lerp(.80,1.3,big1),lift=all.length?all.reduce((t,c)=>t+pos[c][1],0)/all.length:0;
  for(let v=ks.length;v<FULL;v++){const at=ks.map(k=>wrap(ang(k.B)-F)).sort((a,b)=>a-b);let a=[F+2.5,F+.55][v]??F,gap=0;at.forEach((t,j)=>{const e=j+1<at.length?at[j+1]:at[0]+TAU,g=e-t;if(g>gap+1e-6){gap=g;a=F+t+g*(at.length===1?.42:.5)}});const s=hash('free'+v),r=(7.8+3.6*s)*wide*Math.max(X,.75),top=clamp(lift-4.5,14.5,20)+3.4*hash('high'+v);
   ks.push({c:-1,B:P(a,v?r:r*.4,(v||all.length?top:20.5)*lerp(1,1.2,big1)),s,big:false,dn:1,free:v})}
  // a great crown on two or three children: more strands climb along their boughs and run out into them
  if(!FULL&&ks.length<5)for(let v=0;ks.length<6;v++){const k=ks[v%all.length],s=hash('along'+v),t=.80+.14*s,o=unit([-k.B[2],0,k.B[0]]),e=(v%2?-.55:.55);ks.push({c:-1,B:[k.B[0]*t+o[0]*e,k.B[1]-1.5-2.5*(1-t),k.B[2]*t+o[2]*e],s,big:false,dn:1,along:true})}
  ks.sort((p,q)=>wrap(ang(p.B))-wrap(ang(q.B)));const n=ks.length,twist=1.15,padded=n<5||ks.some(k=>k.c<0);
  ks.forEach(({c,B,s,big,dn,free,along},j)=>{const ta=ang(B),slot=-Math.PI+(j+.5)/n*TAU,a1=lerp(wrap(ta-slot),0,.35)+slot,a0=a1-twist,rm=Math.max((big?.80+.10*thick(dn):.62+.14*s)*G,padded?.86*Math.PI*trunkR(6)/n:0),top=clamp(B[1]-(big?5.5:along?5.5:c<0?7.5:padded?6:2.6),6,16);
   const L0=(9+s*9)*lerp(.62,1,(G-.52)/.48),k0=Math.max(X,.7),sw=(s-.5)*.9,foot=[P(a0-.5+sw*1.5,(trunkR(0)+L0)*k0,-7.5-s*5),P(a0-.3+sw*.5,trunkR(0)+L0*.72*k0,-5-s*3),P(a0-.34+sw*.6,trunkR(0)+L0*.42*k0,-3.3-s*1.2),P(a0-.16,trunkR(0)+2*G,-1.5),P(a0-.05,trunkR(.3)-.2*G,.45)];const pts=[...foot];
   const m=6;for(let k=1;k<=m;k++){const t=k/m,y=lerp(.45,top,t),a=a0+(a1-a0)*Math.pow(t,1.1),[ax,az]=axis(y),r=(trunkR(y)-rm*.55)*(1+.05*Math.sin(t*7+s*20));pts.push([ax+Math.cos(a)*r,y,az+Math.sin(a)*r])}
   const e=pts[pts.length-1],up=unit(sub3(e,pts[pts.length-2])),dB=c<0?unit([B[0],free===0?16:9,B[2]]):dir[c];pts.push(...flow(e,up,B,dB,s,.03,.42,.34,4).slice(1));
   const id=add({pts,r0:.02,r1:along?.03:c<0?.10*G:big?crownR(c):.07,rm,y0:1846,yg:1869,y1:c<0?1893:Y[c],a:own,b:c,kind:'trunk',tone:j%2,segs:104,sides:12,glow:1.2});for(const p of heart)if(c>=0&&parI[c].includes(p))links.set(lk(p,c),[[id,1]]);
   if(free!==undefined)open.push({id,p:B,d:dB,from:pts.slice(-4),free})})
  open.sort((p,q)=>p.free-q.free);
  // with only a few strands the foot of the trunk would stand on stilts, so more roots spread out between them
  if(padded)for(let j=0;j<9;j++){const s=hash('spur'+j),a=(j+.5+(s-.5)*.7)/9*TAU,b=a+(hash('bend'+j)-.5)*.9,R0=trunkR(1.2),l=(6+s*8)*lerp(.62,1,(G-.52)/.48),A=P(a+.25,R0*.72,1.9),B=P(b,R0+l,-3.6-s*5.5);
   add({pts:[A,P(a+.12,R0*1.12,.1),P(a,R0*1.45+l*.12,-1.5),P(lerp(a,b,.4),R0*1.3+l*.42,-2.5-s*1.4),B],r0:.8*G+.18,r1:.03,y0:1852,y1:1878,a:own,b:-1,kind:'bough',tone:j%2,segs:26,sides:9,glow:1})}
  // the heart, so the trunk is solid
  const lo=padded?-1.4:-3.5,hi=padded?7.4:18,pts=[-3.5,-1,1,3,5.5,8,10.5,13,15.5,18].map(y=>lo+(y+3.5)/21.5*(hi-lo)).map(y=>{const[x,z]=axis(y);return[x,y,z]});add({pts,r0:3.6*G,r1:.5*G,rf:t=>{const y=lo+t*(hi-lo);return Math.max(padded?.3*G:.2*G,(trunkR(Math.max(y,0))-(padded?1.75:1.15)*G)*(1-(padded?ss(3.4,7.2,y):ss(13,18,y)*.85))*ss(padded?-1.5:-3.6,-.2,y))},y0:1855,yg:1869,y1:1889,kind:'trunk',tone:0,segs:30,sides:22,glow:.8})}

 // everyone else: one stem per family, forking to the children. Families born below the snow climb the trunk and leave along six great low boughs.
 const boughA=[F+.72,F+1.62,F+2.55,F-.72,F-1.62,F-2.55];
 const famKey=new Map();const wound=new Set(all);for(let i=0;i<N;i++){if(!parI[i].length||wound.has(i)||kind[i]==='core')continue;const k=[...parI[i]].sort((a,b)=>a-b).join(',');(famKey.get(k)||famKey.set(k,[]).get(k)).push(i)}
 for(const[k,ks]of famKey){const ps=k.split(',').map(Number),isCrown=ps.some(p=>kind[p]==='crown'),lead=ps.find(p=>kind[p]==='crown')??ps.find(p=>kind[p]==='core')??ps[0];
  const s=hash('fam'+k),A=pos[lead];const groups=[ks.filter(i=>pos[i][1]<0||A[1]>=0),ks.filter(i=>pos[i][1]>=0&&A[1]<0&&pos[i][0]<0),ks.filter(i=>pos[i][1]>=0&&A[1]<0&&pos[i][0]>=0)];
  groups.forEach((kk,through)=>{if(!kk.length)return;const cen=mean(kk),y0=Math.max(...ps.map(p=>Y[p])),yk=Math.min(...kk.map(i=>Y[i])),R=kk.reduce((t,i)=>t+(isCrown?descN[i]:size[i]),1);const stem=isCrown?.05+.08*thick(R):.055+.052*thick(R),glow=isCrown?1:.72;
   let H=mix(A,cen,kk.length>1?.46:.5),dH=unit(sub3(cen,A)),ctrl;const down=A[1]<0&&!through&&kind[lead]!=='crown';
   if(through){const ca=ang(cen);let b=0,bd=9;boughA.forEach((a,j)=>{const d=Math.abs(wrap(a-ca));if(d<bd){bd=d;b=j}});const ba=boughA[b],o=(hash(s+'o')-.5)*1.5,o2=(hash(s+'p')-.5)*1.5;const rc=rad(cen);H=P(ba+wrap(ca-ba)*.72,Math.max(rc*.66,8.5*X*sideS),0);H[1]=lerp(9.4,cen[1],.5);dH=unit(addS(unit(sub3(cen,H)),[Math.cos(ba),.1,Math.sin(ba)],.9));
     const a0=ang(A),da=wrap(ba-.5-a0),hug=(t,y)=>{const a=a0+da*t+.5*ss(.6,1,t),r=trunkR(y)+.5+s*.35,[x,z]=axis(y);return[x+Math.cos(a)*r,y,z+Math.sin(a)*r]};const spine=[[4.8,6.9],[7.6,8.1],[11.5,9.2],[16.5,10.1]].filter(q=>q[0]*Math.max(X,.8)<rad(H)*.72).map(([r,y])=>{const p=P(ba,r*Math.max(X,.8),y);const e=ss(3,9,r)*(1+r*.05);p[0]+=-Math.sin(ba)*o*e;p[2]+=Math.cos(ba)*o*e;p[1]+=o2*.8*e;return p});
     ctrl=[A,mix(A,P(a0+da*.12,trunkR(-2)+1.6,-2.8),.62),hug(.35,-.9),hug(.62,1.6),hug(.84,3.5),hug(1,5.3),...spine,addS(H,dH,-Math.min(2.6,rad(H)*.14)),H]}
   else ctrl=flow(A,down?unit(addS(unit(sub3(H,A)),[0,-.2,0],1)):dir[lead],H,dH,s,.05);
   const yh=lerp(y0,Math.max(yk,y0+1),.55);const tw=c=>{const cr=isCrown?crownR(c):sideRd(c);return kk.length===1?stem*.82:Math.min(stem*.8,cr*1.3)};const sid=add({pts:ctrl,r0:stem*(through?.8:1),r1:Math.min(stem*.82,Math.max(...kk.map(tw))*1.04),y0:Math.max(...ps.map(p=>Y[p]))-1,y1:through?Math.max(yh,1874):yh,a:lead,b:-1,fam:kk,ps,kind:'stem',tone:half[lead]>0?1:0,segs:segN(ctrl,through?1.5:1.7,8,64),sides:R>10?8:6,glow});
   for(const p of ps)if(p!==lead&&kind[p]==='core'&&A[1]<0){const o=pos[p],e=mix(A,H,.4);add({pts:flow(o,unit(sub3(e,o)),e,unit(sub3(H,A)),hash(p+k),.06),r0:.08,r1:.06,y0:Y[p],y1:yh,a:p,b:-1,fam:kk,ps,kind:'stem',tone:2,segs:12,glow:glow*.8})}
   for(const c of kk){const B=pos[c],cr=isCrown?crownR(c):sideRd(c);const pts=flow(addS(H,dH,-Math.min(.7,stem*1.2)),dH,B,dir[c],h[c],.05);const id=add({pts,r0:tw(c),r1:Math.max(.045,cr*.8),y0:yh,y1:Math.max(yh+1,Y[c]),a:lead,b:c,ps,kind:'twig',tone:half[lead]>0?1:0,segs:segN(pts,1.7,8,30),sides:cr>.25?8:6,glow});
    for(const p of ps)links.set(lk(p,c),[[sid,1],[id,1]])}})}
 // an unlinked family above the snow is a young tree of its own
 for(const i of alone){const o=pos[i];if(o[1]<=0)continue;const s=h[i],b=[o[0]+(s-.5)*2.4,-.5,o[2]+(h2[i]-.5)*2.4],r=.05+.04*thick(size[i]);add({pts:flow(b,[0,1,0],o,dir[i],s,.05),r0:r*1.5,r1:r,y0:Y[i]-3,y1:Y[i],a:-1,b:i,kind:'bough',tone:2,segs:18,sides:6,glow:.8})}
 // couples
 for(let i=0;i<N;i++)for(const j of spI[i])if(i<j&&!(i===HA&&j===HB||i===HB&&j===HA)){const A=pos[i],B=pos[j],d=dist(A,B),m=mix(A,B,.5);m[1]-=Math.min(1.4,d*.22);const y=Math.max(Y[i],Y[j]);const id=add({pts:[A,m,B],r0:d>7?.006:.04,r1:d>7?.006:.04,y0:y-1,y1:y+16,a:i,b:j,kind:'pair',tone:2,segs:8,sides:4,glow:d>7?.25:.7});links.set(lk(i,j),[[id,1]])}
 if(HB>=0){const A=pos[HA],B=pos[HB],m=mix(A,B,.5);m[2]+=.7;m[1]-=.6;const id=add({pts:[A,m,B],r0:.09,r1:.09,y0:1872,y1:1887,a:HA,b:HB,kind:'pair',tone:0,segs:14,sides:6,glow:1.5});links.set(lk(HA,HB),[[id,1]]);links.set(lk(HB,HA),[[id,1]])}
 // fine growth that belongs to each person: rootlets below, leafing twigs above. A small family gets more of it each, a very large one less
 const spray=[],lush=nDesc<45?lerp(2.1,1,clamp((nDesc-3)/42,0,1)):clamp(900/N,.3,1),leafy=(o,v0,l,r,extra)=>{const a=r()*TAU,u=r()*1.5-.5,q=Math.sqrt(Math.max(0,1-u*u)),v=unit(addS([Math.cos(a)*q,u,Math.sin(a)*q],v0,.75)),e=addS(o,v,l);e[1]-=l*.12;spray.push(add({pts:flow(addS(o,v0,-Math.min(1.2,l*.4)*r()),unit(addS(v0,v,.6)),e,v,r(),.06,.4,.3,3),r0:.045,r1:.012,kind:'hair',tone:2,segs:6,sides:3,glow:.42,...extra}))};
 for(const {p,d,from,free} of open){const r=rng(hash('bough'+free)),long=lerp(.8,1.35,clamp(N/400,0,1)),mine={a:own,b:own,free:true};
  for(let j=0;j<22;j++)leafy(p,d,3*(.55+r()*.85),r,{y0:1894,y1:1910,...mine});
  for(let k=0;k<5;k++){const t=.34+k*.15,q=curvePt(from,t),a=ang(p)+(k%2?-1:1)*(.6+r()*.9),l=(4+r()*2.6)*long*(1.15-.35*t),v=unit([Math.cos(a),.75+r()*.7,Math.sin(a)]),e=addS(q,v,l);add({pts:flow(q,unit(addS(d,v,.4)),e,v,r(),.06,.4,.3,4),r0:.10*G+.03,r1:.03,y0:1884+k*2,y1:1899,a:own,b:-1,kind:'bough',tone:2,segs:14,sides:6,glow:.9});
   for(let j=0;j<14;j++)leafy(mix(q,e,.45+.55*r()),v,2.5*(.55+r()*.85),r,{y0:1897,y1:1913,...mine})}}
 // where no parents are known the ground is not left bare: fine rootlets at every foot of the trunk
 if(nAnc.reduce((a,b)=>a+b,0)<12)for(const l of limbs.filter(l=>l.kind==='trunk'&&!l.rf)){const r=rng(hash('foot'+l.b+l.pts[0][0].toFixed(2)));for(let j=0;j<11;j++){const o=curvePt(l.pts.slice(0,4),r()*.8),a=ang(o)+(r()-.5)*2.2,n=(2.6+r()*4.4),v=unit([Math.cos(a),-.35-r()*.9,Math.sin(a)]);add({pts:flow(o,unit(addS([0,-.3,0],v,1)),addS(o,v,n),v,r(),.05,.35,.3,5),r0:.06,r1:.008,y0:1850+r()*8,y1:1880,a:own,b:own,kind:'hair',tone:2,segs:16,sides:3,glow:.7})}}
 for(let i=0;i<N;i++){if(heart.includes(i))continue;const o=pos[i],r=rng(h2[i]),K=kind[i],under=o[1]<0;
  if(under){const n=Math.max(1,Math.round((K==='core'?7:2)*Math.min(1,lush)));for(let j=0;j<n;j++){const l=(K==='core'?2.4:1.3)*(1+r()*2.2),b=ang(o)+(r()-.5)*3,dn=-(.25+r()*1.1),e=[o[0]+Math.cos(b)*l,o[1]+dn*l,o[2]+Math.sin(b)*l];add({pts:flow(o,unit([-dir[i][0]+(r()-.5),-dir[i][1],-dir[i][2]+(r()-.5)]),e,unit(sub3(e,o)),r(),.03,.3,.35,5),r0:.05,r1:.008,y0:Y[i]+2,y1:Y[i]+34,a:i,b:i,kind:'hair',tone:2,segs:K==='core'?18:8,sides:3,glow:.55})}}
  else{const n=Math.max(2,Math.round((K==='crown'?12:K==='spouse'?6:5)*lush));for(let j=0;j<n;j++){const a=r()*TAU,u=r()*1.5-.5,q=Math.sqrt(Math.max(0,1-u*u)),v=unit(addS([Math.cos(a)*q,u,Math.sin(a)*q],dir[i],.75)),l=(K==='crown'?2.9*(lush>1?1+(lush-1)*.22:1):K==='spouse'?1.6:1.7)*(.65+r()*.8),e=addS(o,v,l);e[1]-=l*.12;const back=addS(o,dir[i],-Math.min(1.2,l*.4)*r());
    spray.push(add({pts:flow(back,unit(addS(dir[i],v,.6)),e,v,r(),.06,.4,.3,3),r0:.045,r1:.012,y0:Y[i]+1,y1:Y[i]+16,a:i,b:i,kind:'hair',tone:2,segs:6,sides:3,glow:.42}))}}}
 // leafy side shoots all along the living boughs, belonging to the person each bough leads to
 let at=-1;for(const b of limbs.slice()){at++;if(b.kind!=='twig'&&b.kind!=='stem'||b.pts[b.pts.length-1][1]<7)continue;const i=b.b>=0?b.b:b.fam[0],crown=kind[i]==='crown',p=b.pts,r=rng(hash('sh'+at));for(let j=1;j<p.length-(b.b>=0?1:0);j++){if(p[j][1]<8||rad(p[j])<9*C||lush<1&&(j*7+at)%10>=lush*10)continue;const T=unit(sub3(p[Math.min(p.length-1,j+1)],p[j-1]));for(let q=0;q<(crown?Math.round(3*Math.max(1,lush)):1);q++){const a=r()*TAU,u=r()*1.3-.35,w=Math.sqrt(Math.max(0,1-u*u)),v=unit(addS([Math.cos(a)*w,u,Math.sin(a)*w],T,.6)),l=(crown?2.6:1.7)*(.6+r()*.8),e=addS(p[j],v,l);e[1]-=l*.1;
   spray.push(add({pts:flow(p[j],T,e,v,r(),.06,.35,.3,3),r0:.05,r1:.012,y0:Math.min(b.y1,2020)+1,y1:Math.min(b.y1,2020)+16,a:i,b:i,kind:'hair',tone:2,segs:6,sides:3,glow:.42}))}}}
 return{N,heart,open,seats,extent:extent(pos,open,kind,X),idx,pos,home,kind,level,how,from,limbs,links,descN,size,kidsI,parI,spI,HA,HB,h,h2,trunkKids:all,crownR,spray,dir,half,spread:X}}
