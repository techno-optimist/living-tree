// What is land and what is water, and how to get from one place to another over either. Pure: no page and no 3D needed.
import {COAST,STEP,ABC} from './coast.js';
import {LAKES} from './chart.js';
import {PORTS,WAYS,LINKS} from './lanes.js';
export const KM=6371,D2R=Math.PI/180;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

// ---- the land, as rings of [lon, lat]. A ring may run past the date line.
let rings=null;
export function coastRings(){if(rings)return rings;const at=new Int8Array(128).fill(-1);for(let i=0;i<ABC.length;i++)at[ABC.charCodeAt(i)]=i;rings=[];let r=[],x=0,y=0,z=0,m=1,odd=0;const end=()=>{r.push(r[0]);rings.push(r);r=[];x=y=0;odd=0};
 for(let i=0;i<COAST.length;i++){const c=COAST.charCodeAt(i);if(c===32){end();continue}const v=at[c];z+=(v>=44?v-44:v)*m;if(v>=44){m*=44;continue}const n=z&1?-(z+1)/2:z/2;z=0;m=1;if(odd)r.push([x/STEP,(y+=n)/STEP]);else x+=n;odd^=1}end();return rings}

// ---- a chart of the world in small squares: 0 sea, 1 land, 2 lake
export const W=2880,H=1440;const PER=8;let chart=null,parts=null;
function fill(out,shapes,v){const rows=Array.from({length:H},()=>[]);for(const r of shapes)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];let x0=a[0],y0=a[1],x1=b[0],y1=b[1];if(y0===y1)continue;if(y0>y1){[x0,x1]=[x1,x0];[y0,y1]=[y1,y0]}const j0=Math.max(0,Math.ceil((90-y1)*PER-.5)),j1=Math.min(H-1,Math.ceil((90-y0)*PER-.5)-1);for(let j=j0;j<=j1;j++){const y=90-(j+.5)/PER;rows[j].push(x0+(x1-x0)*(y-y0)/(y1-y0))}}
 rows.forEach((q,j)=>{q.sort((a,b)=>a-b);for(let i=0;i+1<q.length;i+=2){const a=Math.ceil((q[i]+180)*PER-.5),b=Math.ceil((q[i+1]+180)*PER-.5);for(let x=a;x<b;x++)out[j*W+((x%W)+W)%W]=v}})}
export function worldChart(){if(chart)return chart;chart=new Uint8Array(W*H);
 // rings past the date line would cancel each other out in one pass, so they are laid down on their own
 const all=coastRings(),far=[],near=[];for(const r of all)(r.some(p=>Math.abs(p[0])>180.01)?far:near).push(r);fill(chart,near,1);for(const r of far)fill(chart,[r],1);fill(chart,LAKES.map(l=>l.map(p=>[p[1],p[0]])),2);return chart}
const cell=(lat,lon)=>clamp(Math.floor((90-lat)*PER),0,H-1)*W+((Math.floor((lon+180)*PER)%W)+W)%W;
export const ground=(lat,lon)=>worldChart()[cell(lat,lon)];
// every piece of land gets a number, so we can tell whether two places can be walked between
function pieces(){if(parts)return parts;const c=worldChart();parts=new Int32Array(W*H);let n=0;const st=[];for(let i=0;i<c.length;i++){if(!c[i]||parts[i])continue;n++;parts[i]=n;st.push(i);while(st.length){const k=st.pop(),x=k%W,y=(k-x)/W;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const Y=y+dy;if(Y<0||Y>=H)continue;const q=Y*W+(x+dx+W)%W;if(c[q]&&!parts[q]){parts[q]=n;st.push(q)}}}}return parts}
export function landOf(lat,lon){const p=pieces();let best=0,bd=1e9;const y=clamp(Math.floor((90-lat)*PER),0,H-1),x=Math.floor((lon+180)*PER);if(p[y*W+((x%W)+W)%W])return p[y*W+((x%W)+W)%W];const co=Math.max(.1,Math.cos(lat*D2R));for(let dy=-6;dy<=6;dy++)for(let dx=-10;dx<=10;dx++){const Y=y+dy;if(Y<0||Y>=H)continue;const k=p[Y*W+((x+dx)%W+W)%W];if(k){const d=dy*dy+dx*dx*co*co;if(d<bd){bd=d;best=k}}}return best}

// ---- distance and the straight way over a globe
export const km=(a,b)=>{const p=a[0]*D2R,q=b[0]*D2R,s=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin((b[1]-a[1])*D2R/2)**2;return 2*KM*Math.asin(Math.min(1,Math.sqrt(s)))};
const vec=p=>{const a=p[0]*D2R,o=p[1]*D2R,c=Math.cos(a);return[c*Math.cos(o),c*Math.sin(o),Math.sin(a)]};
export function between(a,b,t){const u=vec(a),v=vec(b),w=Math.acos(clamp(u[0]*v[0]+u[1]*v[1]+u[2]*v[2],-1,1));if(w<1e-7)return[...a];const s=Math.sin(w),p=Math.sin((1-t)*w)/s,q=Math.sin(t*w)/s,x=u[0]*p+v[0]*q,y=u[1]*p+v[1]*q,z=u[2]*p+v[2]*q;return[Math.asin(clamp(z,-1,1))/D2R,Math.atan2(y,x)/D2R]}
// how much of the straight way is over water, and the longest wet stretch, in km
export function wet(a,b){const d=km(a,b),n=Math.max(4,Math.min(700,Math.ceil(d/9)));let all=0,run=0,most=0;for(let i=1;i<n;i++){const p=between(a,b,i/n);if(ground(p[0],p[1])!==1){all++;run++;most=Math.max(most,run)}else run=0}return{part:all/(n-1),most:most*d/n,km:d}}

// ---- by land: straight on, unless a gulf or a great lake is in the way
export function landWay(a,b){const w=wet(a,b);if(w.most<22||w.km>7000)return{pts:[],wet:w.most,km:w.km};
 const step=Math.max(.125,Math.ceil(w.km/1100*8)/8/2),la0=Math.max(-60,Math.min(a[0],b[0])-w.km/300-1),la1=Math.min(80,Math.max(a[0],b[0])+w.km/300+1),co=Math.max(.2,Math.cos((a[0]+b[0])/2*D2R)),dl=turn(b[1]-a[1]),lo0=Math.min(a[1],a[1]+dl)-w.km/300/co-1,lo1=Math.max(a[1],a[1]+dl)+w.km/300/co+1,sx=step/co,nx=Math.ceil((lo1-lo0)/sx),ny=Math.ceil((la1-la0)/step);
 const at=(la,lo)=>clamp(Math.floor((la-la0)/step),0,ny-1)*nx+clamp(Math.floor((lo-lo0)/sx),0,nx-1),pos=k=>[la0+(Math.floor(k/nx)+.5)*step,lo0+(k%nx+.5)*sx],S=at(a[0],a[1]),E=at(b[0],a[1]+dl),G=new Float64Array(nx*ny).fill(Infinity),from=new Int32Array(nx*ny).fill(-1),heap=heapOf();G[S]=0;heap.push(S,0);const [ey,ex]=[Math.floor(E/nx),E%nx];
 const cost=new Uint8Array(nx*ny);for(let k=0;k<cost.length;k++){const p=pos(k);cost[k]=ground(p[0],p[1])===1?1:26}
 while(heap.size()){const[k,f]=heap.pop();if(k===E)break;const y=Math.floor(k/nx),x=k%nx;if(f>G[k]+Math.hypot(ey-y,ex-x)+1e-6)continue;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const Y=y+dy,X=x+dx;if(!dx&&!dy||X<0||Y<0||X>=nx||Y>=ny)continue;const q=Y*nx+X,g=G[k]+(dx&&dy?1.4142:1)*(cost[q]+cost[k])/2;if(g<G[q]-1e-9){G[q]=g;from[q]=k;heap.push(q,g+Math.hypot(ey-Y,ex-X))}}}
 const way=[];for(let k=from[E];k>=0&&k!==S;k=from[k])way.push(pos(k));way.reverse();
 // pull the string tight, staying on land
 const full=[a,...way,[b[0],a[1]+dl]],keep=[0];let i=0;while(i<full.length-1){let j=full.length-1;while(j>i+1&&wet(full[i],full[j]).most>16)j=i+1+Math.floor((j-i-1)*.75);keep.push(j);i=j}
 const pts=keep.slice(1,-1).map(k=>[full[k][0],turn(full[k][1])]);let most=0,L=0;const line=[a,...pts,b];for(let k=1;k<line.length;k++){const q=wet(line[k-1],line[k]);most=Math.max(most,q.most);L+=q.km}return{pts,wet:most,km:L}}
export const turn=x=>((x+180)%360+360)%360-180;
function heapOf(){const h=[];return{size:()=>h.length,push(k,f){let i=h.length;h.push([k,f]);while(i){const p=i-1>>1;if(h[p][1]<=h[i][1])break;[h[p],h[i]]=[h[i],h[p]];i=p}},pop(){const t=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=h.length)break;if(c+1<h.length&&h[c+1][1]<h[c][1])c++;if(h[i][1]<=h[c][1])break;[h[c],h[i]]=[h[i],h[c]];i=c}}return t}}}

// ---- by sea: from port to port along the old sea lanes
let net=null;
function lanes(){if(net)return net;const pts=[...PORTS,...WAYS],near=pts.map(()=>[]);for(const[a,b,open=0]of LINKS){const d=km(pts[a],pts[b]);near[a].push([b,d,open]);near[b].push([a,d,open])}return net={pts,near,land:PORTS.map(p=>landOf(p[2]??p[0],p[3]??p[1]))}}
// can a ship leave this shore straight for that point? The first and last few km are harbour.
const clear=(a,b)=>{const d=km(a,b),n=Math.ceil(d/8);for(let i=1;i<n;i++){const k=i/n*d;if(k<32||d-k<20)continue;const p=between(a,b,i/n);if(ground(p[0],p[1]))return false}return true};
function harbours(p,far){const{pts,land}=lanes(),home=landOf(p[0],p[1]),out=[];
 PORTS.forEach((q,i)=>{const town=[q[2]??q[0],q[3]??q[1]],d=km(p,town);if(land[i]!==home||d>far)return;out.push([i,d])});out.sort((a,b)=>a[1]-b[1]);out.length=Math.min(out.length,14);
 for(const o of out){const w=o[1]>60?wet(p,[PORTS[o[0]][2]??PORTS[o[0]][0],PORTS[o[0]][3]??PORTS[o[0]][1]]):{part:0};o.push(o[1]*(1.7+w.part*6)+(o[1]>25?90:0))}
 // a small shore with no port of its own puts out straight to sea
 if(!out.length||out[0][1]>140){let shore=0;for(let a=0;a<360&&!shore;a+=20)if(!ground(p[0]+.35*Math.cos(a*D2R),p[1]+.35*Math.sin(a*D2R)/Math.max(.2,Math.cos(p[0]*D2R))))shore=1;if(shore||!out.length){const c=pts.map((q,i)=>[i,km(p,q)]).sort((a,b)=>a[1]-b[1]).slice(0,40);let n=0;for(const[i,d]of c)if(clear(p,pts[i])){out.push([i,d,d+160,1]);if(++n>5)break}if(!out.length)out.push([c[0][0],c[0][1],c[0][1]*3,1])}}return out}
export function seaWay(a,b,year=1900){const{pts,near}=lanes(),A=harbours(a,4200),B=new Map(harbours(b,4200).map(o=>[o[0],o])),G=new Float64Array(pts.length).fill(Infinity),from=new Int32Array(pts.length).fill(-1),heap=heapOf();for(const o of A){G[o[0]]=o[2];heap.push(o[0],o[2])}let best=null,top=Infinity;
 while(heap.size()){const[k,f]=heap.pop();if(f>G[k])continue;if(f>=top)break;const e=B.get(k);if(e&&f+e[2]<top&&(from[k]>=0||e[3])){top=f+e[2];best=k}for(const[q,d,open]of near[k])if(year>=open&&f+d<G[q]-1e-9){G[q]=f+d;from[q]=k;heap.push(q,f+d)}}
 if(best===null)return null;const ids=[];for(let k=best;k>=0;k=from[k])ids.push(k);ids.reverse();const first=A.find(o=>o[0]===ids[0]),last=B.get(best),town=i=>i<PORTS.length&&PORTS[i][2]!==undefined?[PORTS[i][2],PORTS[i][3]]:pts[i];
 return{pts:ids.map(i=>[pts[i][0],pts[i][1]]),from:first[3]?null:town(ids[0]),to:last[3]?null:town(best),km:ids.reduce((s,k,i)=>i?s+km(pts[ids[i-1]],pts[k]):0,0)}}

// the name a chart would give this water. Only the great ones.
export function seaName(lat,lon){const x=turn(lon);if(lat>30&&lat<46&&x>-5.5&&x<36&&!(lat>40.5&&x>27))return'Mediterranean Sea';if(lat>40.8&&lat<47&&x>27.5&&x<42)return'Black Sea';if(lat>53.6&&lat<66&&x>12.8&&x<30)return'Baltic Sea';if(lat>51&&lat<61&&x>-1.5&&x<9)return'North Sea';if(lat>12.7&&lat<30&&x>32&&x<43.5)return'Red Sea';if(lat>9&&lat<21.5&&x>-88&&x<-61)return'Caribbean Sea';if(lat>18.5&&lat<30.5&&x>-98&&x<-81.5)return'Gulf of Mexico';if(lat>0&&lat<23&&x>104&&x<120.5)return'South China Sea';
 if(lat>66)return'Arctic Ocean';if(lat<=30&&x>30&&x<(lat>-8?99:lat>-11?115:130))return lat<-60?'Southern Ocean':'Indian Ocean';if(lat<-31&&x>=20&&x<146)return'Indian Ocean';const am=lat>18?-98:lat>9?-84+(18-lat)*.5:lat>-56?-72:-67;if(x>=am&&x<=20||lat>30&&x<=45&&x>=-98)return'Atlantic Ocean';return'Pacific Ocean'}
