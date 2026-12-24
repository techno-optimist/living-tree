// Family journeys: the ones in the tree file, or ones worked out from where parents and their children were born.
// Only birthplaces and birth years are used, and never those of anyone who may be living. The road between is always drawn as a guess.
import {TREE} from '../tree.js';
import {locate,within} from './places.js';
import {km,between,wet,landWay,landOf,seaWay,seaName} from './sea.js';

const FAR=150,SAME=60,MOST=12;
const yearIn=s=>+(String(s||'').match(/\b(1[0-9]{3}|20\d\d)\b/)||[0])[0],vague=s=>/\b(abt|about|around|circa|ca|cir|c|est|cal|calc|bef|before|aft|after|bet|between|by|from|to|until|say|maybe|prob\w*|poss\w*)\b|[?~]/i.test(String(s||''));
const at=p=>[p.lat,p.lon],apart=(a,b)=>km(at(a),at(b)),and=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const COUNT='no one two three four five six seven eight nine ten eleven twelve'.split(' '),count=n=>COUNT[n+1]&&n?COUNT[n+1]:String(n),cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

// ---- who may be shown. Who counts as living is settled once for the whole page, in tree.js
export const mayShow=p=>!(p.living||p.added||p.loved);
const called=p=>{const n=String(p.name||'').replace(/\s*\([^)]*\)/g,'').replace(/\//g,' ').replace(/\s+/g,' ').trim(),q=n.match(/["“]([^"”]+)["”]/),s=q?(q[1]+' '+n.slice(n.indexOf(q[0])+q[0].length)).replace(/\s+/g,' ').trim():n;return !s||/^(unknown|unnamed|not known|no name|n\.?n\.?|[?_-]+)\b/i.test(s)?'':s.length>44?[...s].slice(0,42).join('')+'…':s};
// 'Whitby, England': the place as the record has it, without the middle parts
const spoken=text=>{const a=String(text||'').replace(/&[lg]t;/g,' ').replace(/\([^)]*\)|\[[^\]]*\]|[<>?]/g,' ').split(/[,;]/).map(s=>s.replace(/\s+/g,' ').replace(/^\s*of\s+/i,'').trim()).filter(s=>/\p{L}/u.test(s)&&!/^(unknown|unk|not known)$/i.test(s)),b=a.length>1&&a[0].toLowerCase()!==a.at(-1).toLowerCase()?[a[0],a.at(-1)]:a.slice(0,1),s=b.join(', ');return s.length>48?b[0].slice(0,46):s};

// ---- roads and ships
const ZONE={EU:'EN SF WL IE NX FR BE NL LU CH DE AT LI IT SM VA MT ES GI AD PT DK FO IS GL NO SE FI EE LV LT PL CZ SK HU SI HR BA RS XK ME MK AL GR RO MD BG UA BY RU MC',WA:'TR SY LB IL PS JO IQ IR SA YE OM AE QA BH KW GE AM AZ CY',CA:'AF KZ UZ TM KG TJ MN',SA:'IN PK BD NP BT LK MV',SE:'MM TH LA KH VN MY SG BN ID TL PH',EA:'CN HK MO TW KR KP JP',NF:'EG LY TN DZ MA EH',AF:'SD SS MR ML NE TD SN GM GW GN SL LR CI BF GH TG BJ NG CM CF GQ GA CG CD AO RW BI UG KE TZ ET ER DJ SO MZ MW ZM ZW BW NA ZA LS SZ',NM:'CA US MX GT BZ SV HN NI CR PA',SM:'CO VE GY SR GF EC PE BO CL AR UY PY BR',OC:'AU NZ PG'},zoneOf=new Map(Object.entries(ZONE).flatMap(([z,l])=>l.split(' ').map(c=>[c,z])));
const BESIDE='EU-WA EU-CA WA-CA WA-NF WA-SA CA-SA CA-EA SE-EA SA-SE NF-AF NM-SM'.split(' ');
const RAIL={US:1845,CA:1855,MX:1882,RU:1865,IN:1865,PK:1868,BD:1868,AU:1870,NZ:1878,ZA:1880,AR:1872,BR:1875,CL:1868,UY:1875,EG:1858,TR:1885,CN:1905,JP:1885,KR:1905,KE:1903,UG:1928,TZ:1912,NG:1912,GH:1905,SN:1900,TH:1905,MY:1900,VN:1910,ID:1885,LK:1870,PE:1880,CO:1910,CU:1850,DZ:1875,TN:1880,MA:1920,SD:1900,ZW:1902,ZM:1909,MZ:1900,AO:1912,ET:1917,MM:1890,LB:1896,SY:1896,IL:1905,PS:1895,JO:1908,IQ:1920,IR:1938,GE:1883,AZ:1883,AM:1900,KZ:1905,UZ:1899};
const CARTS=new Set('US CA AU NZ ZA AR UY'.split(' '));
// what most people would have gone by, over land, that year
function byLand(a,b,year,d){const cc=[a.country,b.country].filter(Boolean),west=p=>p.country==='US'&&p.lon<-97,rail=Math.max(...cc.map(c=>RAIL[c]??(zoneOf.get(c)==='EU'?1852:1915)),west(a)||west(b)?1870:0),wide=cc.some(c=>CARTS.has(c)||zoneOf.get(c)==='EU');if(year>=(cc.some(c=>CARTS.has(c))?1928:1950))return'car';if(year>=rail)return'train';return wide&&(d>220||year>1780)?'wagon':'walk'}
// the way from one place to the other: points between, and what carried them from which point
export function wayBetween(a,b,year){const d=apart(a,b),A=at(a),B=at(b),za=zoneOf.get(a.country),zb=zoneOf.get(b.country),near=za&&za===zb||BESIDE.includes(za+'-'+zb)||BESIDE.includes(zb+'-'+za);const w=wet(A,B),one=landOf(...A)===landOf(...B);
 const land=(p,q)=>{const l=landWay(at(p),at(q));return{...l,pts:l.pts.map(x=>({lat:x[0],lon:x[1],via:true}))}};
 if(year>=1960&&(d>2600||w.most>80&&d>500))return{pts:[],by:{0:'plane'},mode:'plane',sea:true};
 if(one&&near&&(za===zb||d<2600)||w.most<45&&w.part<.35){const l=land(a,b),q=year<1845&&l.km>260?seaWay(A,B,year):null,sail=q&&q.km<l.km*1.15&&(!q.from||km(A,q.from)<45)&&(!q.to||km(B,q.to)<45);if(!sail&&l.wet<(one&&near?75:45)&&l.km<d*1.9+200)return{pts:l.pts,by:{0:byLand(a,b,year,d)},mode:byLand(a,b,year,d),sea:false}}
 const s=seaWay(A,B,year),ship=year>=1866?'steamer':'ship';if(!s){const m=byLand(a,b,year,d);return{pts:land(a,b).pts,by:{0:m},mode:m,sea:false}}
 const pts=[],by={},go=(p,q,here)=>{const g=apart(p,q);if(g<25)return 0;by[pts.length]=byLand(here,here,year,g);pts.push(...land(p,q).pts);return g},port=p=>p&&{lat:p[0],lon:p[1],via:true};
 // path index 0 is the start itself, so a point pushed now has index pts.length + 1
 const from=port(s.from),to=port(s.to);let run=0;if(from&&(run=go(a,from,a)))pts.push(from);by[pts.length]=ship;
 const line=[from?at(from):A,...s.pts,to?at(to):B],named=new Map();line.forEach((p,i)=>{if(!i)return;const g=km(line[i-1],p),m=between(line[i-1],p,.5),n=seaName(m[0],m[1]);if(g>450&&g>(named.get(n)?.g||0))named.set(n,{g,i,m})});
 s.pts.forEach((p,i)=>{for(const[n,v]of named)if(v.i===i+1)pts.push({lat:v.m[0],lon:v.m[1],via:true,name:n});pts.push({lat:p[0],lon:p[1],via:true})});for(const[n,v]of named)if(v.i===line.length-1)pts.push({lat:v.m[0],lon:v.m[1],via:true,name:n});
 if(to&&apart(to,b)>=25){pts.push(to);const k=pts.length,g=byLand(b,b,year,apart(to,b));by[k]=g;pts.push(...land(to,b).pts)}
 return{pts,by,mode:ship,sea:true,km:s.km}}

// ---- the journeys of one family
export function workOut(tree){
 const{people,config,now}=tree,by=new Map(people.map(p=>[p.id,p])),kids=new Map();for(const p of people)for(const q of p.parents)(kids.get(q)||kids.set(q,[]).get(q)).push(p.id);
 const show=new Set(people.filter(p=>mayShow(p)).map(p=>p.id)),spot=new Map();for(const p of people)if(show.has(p.id)&&p.birthPlace){const l=locate(p.birthPlace);if(l)spot.set(p.id,l)}
 // a bare 'Georgia' or 'Birmingham' may be settled by where the closest family were born
 const settled=new Map();for(const p of people)if(show.has(p.id)&&p.birthPlace&&!spot.has(p.id)){const kin=[...p.parents,...(kids.get(p.id)||[]),...p.spouses.map(s=>s.id),...p.parents.flatMap(q=>kids.get(q)||[])].slice(0,60),near=[...new Set(kin.map(i=>spot.get(i)?.country).filter(Boolean))];if(near.length===1){const l=locate(p.birthPlace,near);if(l)settled.set(p.id,l)}}for(const[k,v]of settled)spot.set(k,v);
 const births=[...spot].map(([id,l])=>({id,place:by.get(id).birthPlace,name:l.name,said:l.exact?'':spoken(by.get(id).birthPlace),country:l.country,lat:l.lat,lon:l.lon,certain:l.exact&&by.get(id).confidence!=='low'}));

 // the heart, everyone above it, and how far above
 const depth=new Map(),ring=(config.heart||[]).filter(i=>by.has(i));for(const i of ring)depth.set(i,0);for(let i=0;i<ring.length;i++)for(const q of by.get(ring[i]).parents)if(!depth.has(q)){depth.set(q,depth.get(ring[i])+1);ring.push(q)}
 const homes=new Map();for(const id of ring)for(const c of kids.get(id)||[]){const k=by.get(c).parents.slice().sort().join('+');if(!homes.has(k))homes.set(k,{parents:by.get(c).parents,kids:new Set()});homes.get(k).kids.add(c)}
 const born=id=>by.get(id).yearIsGuess?0:yearIn(by.get(id).birth),same=(a,b)=>within(a,b)||apart(a,b)<SAME,far=(a,b)=>!within(a,b)&&apart(a,b)>=FAR+(a.level===2?Math.min(a.size,250)*.25:0)+(b.level===2?Math.min(b.size,250)*.25:0),label=id=>spoken(by.get(id).birthPlace)||spot.get(id).name;
 const steps=[];for(const h of homes.values()){const deep=Math.min(...h.parents.filter(i=>depth.has(i)).map(i=>depth.get(i))),line=h.parents.filter(i=>show.has(i)),row=[...h.kids].filter(i=>spot.has(i)).sort((a,b)=>(born(a)||by.get(a).year)-(born(b)||by.get(b).year)||(by.get(a).order??99)-(by.get(b).order??99));if(!row.length)continue;
  const first=row[0],Q=spot.get(first),movers=[];
  for(const p of line){if(!depth.has(p)||!spot.has(p)||!far(spot.get(p),Q))continue;const y0=born(p),y1=born(first);if(y0&&y1&&y1-y0<12)continue;const m=movers.find(m=>same(spot.get(m.who[0]),spot.get(p)));if(m){m.who.push(p);m.y0=Math.min(m.y0||1e9,y0||1e9)%1e9;continue}movers.push({kind:'born',a:spot.get(p),b:Q,from:label(p),to:label(first),y0,y1,who:[p],child:first,deep})}
  steps.push(...movers);
  // the children, in order: a place that is left and gone back to is more likely a slip in the records than two moves
  let cur=first;for(let i=1;i<row.length;i++){const c=row[i];if(!far(spot.get(cur),spot.get(c))||!born(c)||!born(cur)||born(c)<=born(cur)){if(same(spot.get(cur),spot.get(c))&&born(c))cur=c;continue}if(row.slice(i+1).some(k=>same(spot.get(k),spot.get(cur))))continue;if(line.length)steps.push({kind:'family',a:spot.get(cur),b:spot.get(c),from:label(cur),to:label(c),y0:born(cur),y1:born(c),who:[...line],came:row.slice(0,i).filter(k=>depth.has(k)),before:cur,child:c,deep});cur=c}}

 // people who made the same move belong to one journey
 const mean=s=>s.y1||s.y0||by.get(s.child).year,groups=[];steps.sort((a,b)=>mean(a)-mean(b)||a.deep-b.deep);
 for(const s of steps){const g=groups.find(g=>same(g.a,s.a)&&same(g.b,s.b)&&(s.y0||mean(s)-20)<=(g.y1||mean(g))+12&&mean(s)-mean(g.steps[0])<=40);if(!g){groups.push({...s,steps:[s],who:[...new Set([...s.who,...(s.came||[])])],kin:new Set([...s.who,...(s.came||[]),s.child]),deep:s.deep});continue}g.steps.push(s);for(const i of[...s.who,...(s.came||[])]){if(!g.who.includes(i))g.who.push(i);g.kin.add(i)}g.kin.add(s.child);g.deep=Math.min(g.deep,s.deep);if(s.y0)g.y0=Math.min(g.y0||1e9,s.y0);if(s.y1)g.y1=Math.max(g.y1||0,s.y1)}
 // where the whole family is seen to move, those years are the closest we have
 for(const g of groups){const f=g.steps.filter(s=>s.kind==='family');if(f.length===1&&g.steps.every(s=>s===f[0]||s.who.every(i=>f[0].who.includes(i)||f[0].came.includes(i)))){g.lead=f[0];g.y0=f[0].y0;g.y1=f[0].y1}else if(g.steps.length===1)g.lead=g.steps[0]}
 // one line that went on, step after step, is one longer journey
 const chains=[],taken=new Set();for(const g of groups){if(taken.has(g))continue;const c=[g];taken.add(g);while(c.length<3){const l=c.at(-1),n=groups.filter(x=>!taken.has(x)&&same(l.b,x.a)&&x.who.some(i=>l.kin.has(i))&&mean(x)>=mean(l)&&mean(x)-mean(l)<=60&&!c.some(y=>same(y.a,x.b))).sort((x,y)=>x.deep-y.deep||mean(x)-mean(y))[0];if(!n)break;c.push(n);taken.add(n)}chains.push(c)}

 // ---- choose: near the heart, far across the world, and not the same road again and again
 const crosses=g=>landOf(g.a.lat,g.a.lon)!==landOf(g.b.lat,g.b.lon)?1:0,sure=c=>c.every(g=>g.a.level>1&&g.b.level>1&&g.y0&&g.y1);
 const rated=chains.map(c=>{const d=apart(c[0].a,c.at(-1).b),who=new Set(c.flatMap(g=>g.who));return{c,d,who:[...who],base:9/(1+.45*Math.min(...c.map(g=>g.deep)))+Math.log2(1+c.reduce((s,g)=>s+apart(g.a,g.b),0)/FAR)*1.3+Math.min(who.size,7)*.35+(sure(c)?1:0),road:c.map(g=>[g.a.country,g.b.country].join('>'))}}).sort((x,y)=>y.base-x.base).slice(0,80);
 for(const r of rated)r.base+=r.c.some(crosses)?2:0;const seen=new Map(),chosen=[];while(chosen.length<MOST&&rated.length){let best=0,top=-1;rated.forEach((r,i)=>{const s=r.base*Math.pow(.72,Math.max(...r.road.map(k=>seen.get(k)||0)));if(s>top){top=s;best=i}});const[r]=rated.splice(best,1);chosen.push(r);for(const k of new Set(r.road))seen.set(k,(seen.get(k)||0)+1)}

 // ---- write each one down
 const places={},keys=[],keyOf=p=>{const k=keys.find(([,q])=>apart(p,q)<12&&p.name===q.name);if(k)return k[0];const n='place-'+(keys.length+1);keys.push([n,p]);places[n]={name:p.name,lat:p.lat,lon:p.lon};return n};let via=0;
 const N=id=>called(by.get(id))||'one of the family',poss=s=>s+'’s',when=id=>{const y=born(id);return y?(vague(by.get(id).birth)?'around ':'in ')+y:''};
 const span=(a,b)=>a&&b?'Between '+a+' and '+b:b?'By '+b:a?'After '+a:'';
 const first=s=>s.split(',')[0],NONE='one of the family';
 // 'from Cork to Sligo, Ireland': the country once is enough
 const fromTo=(a,b)=>' moved from '+(a.includes(',')&&a.split(',').at(-1).trim()===b.split(',').at(-1).trim()?first(a):a)+' to '+b;
 const crowd=g=>{const names=g.who.map(N).filter(n=>n!==NONE);return g.who.length>4||names.length<g.who.length?count(g.who.length)+' of the family':and(names)};
 // one step told on its own
 const alone=g=>{const s=g.lead,t=span(g.y0,g.y1),more=g.steps.length>1?' Not all of them went at the same time.':'';if(!s)return(t?t+', ':'')+crowd(g)+' moved from '+g.a.name+' to '+g.b.name+'.'+more;const kid=N(s.child),w=when(s.child),born=kid===NONE?'':' '+kid+' was born there'+(w?' '+w:'')+'.';
  if(s.kind==='family')return(t||'At some time')+' the family'+fromTo(s.from,s.to)+'. '+(N(s.before)===NONE||kid===NONE?'':N(s.before)+' was born in '+first(s.from)+' '+when(s.before)+', and '+kid+' in '+first(s.to)+' '+when(s.child)+'.');
  return(t?t+', ':'At some time ')+(s.who.length===1&&N(s.who[0])===NONE?'one of the family':and(s.who.map(N)))+fromTo(s.from,s.to)+'.'+born};
 // a step that follows another
 const next=(g,was)=>{const s=g.lead,by=g.y1?' by '+g.y1:'',to=s?first(s.to):g.b.name;if(s?.kind==='family')return(g.y1?'By '+g.y1+' the family':'Later the family')+' had moved on to '+to+'.';const w=g.who.length===1&&was===g.who[0]&&N(was)!==NONE&&when(was);return w?N(was)+', born there '+w+', moved on to '+to+by+'.':(g.y1?'By '+g.y1+', '+crowd(g)+' had':'Later, '+crowd(g)+' had')+' moved on to '+to+'.'};
 const tell=c=>c.length===1?[alone(c[0])]:c.map((g,k)=>{if(k)return next(g,c[k-1].lead?.child);const s=g.lead,t=span(g.y0,g.y1);return(t?t+(s?.kind==='family'?' the family':', '+crowd(g)):s?.kind==='family'?'At some time the family':'At some time '+crowd(g))+fromTo(s?s.from:g.a.name,s?s.to:g.b.name)+'.'});
 const journeys=chosen.map(({c,who})=>{const path=[],carry={},modes=[];let y=0;c.forEach((g,k)=>{const b=g.y1||mean(g),a=g.y0||b-25,s=g.lead,go=Math.round(s?.kind==='family'?(a+b)/2:Math.min(b,Math.max(a+17,(a+b)/2)));y=Math.max(y,go);const w=wayBetween(g.a,g.b,y);if(!k)path.push(keyOf(g.a));const base=path.length-1;for(const[i,m]of Object.entries(w.by))carry[base+ +i]=m;for(const p of w.pts){const n='via-'+(++via);places[n]=p;path.push(n)}path.push(keyOf(g.b));modes.push([w.mode,(w.sea?1e5:0)+apart(g.a,g.b)])});
  const A=c[0].a,B=c.at(-1).b,year=Math.round(c[0].y0||c[0].y1||mean(c[0])),yearEnd=Math.round(Math.max(year,...c.map(g=>g.y1||g.y0||mean(g)))),dated=c.every(g=>g.y0&&g.y1),lines=tell(c).map(s=>s.trim());let line=lines.map(cap).join(' ');if(!dated)line+=' Not every year is in the records.';
  const folk=[...new Set(c.flatMap(g=>[...g.who,...g.steps.map(s=>s.child)]))].map(i=>by.get(i)),low=folk.some(p=>p.confidence==='low'),wide=[A,B,...c.map(g=>g.b)].some(p=>p.level<2);
  const sources=[],had=new Set();for(const p of folk)for(const s of p.sources||[])if(s?.url&&!had.has(s.url)&&sources.length<4){had.add(s.url);sources.push(s)}
  return{id:'',title:'From '+A.name+' to '+B.name,year,yearEnd,...(dated?{}:{loose:true}),who:who.filter(i=>show.has(i)),mode:modes.sort((a,b)=>b[1]-a[1])[0][0],by:carry,path,line,certain:dated&&!low&&!wide,route:'guess',note:low?'Some of these records are not certain.':wide?'We could not place every town, so some lights stand near the middle of the country.':'The records tell us where people were born, not how they travelled.',sources}}).sort((a,b)=>a.year-b.year||a.yearEnd-b.yearEnd);
 const used=new Set();for(const j of journeys){const slug=(j.title+' '+j.year).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'journey';let id=slug,n=2;while(used.has(id))id=slug+'-'+n++;used.add(id);j.id=id}
 return{places,journeys,births}}

// Journeys that came with the tree: small slips in them must not stop the show.
export function mendJourneys(J,tree){const num=v=>typeof v!=='boolean'&&v!==null&&v!==''&&Number.isFinite(+v),by=new Map(tree.people.map(p=>[p.id,p])),places=Object.create(null);for(const[k,p]of Object.entries(J.places||{}))if(p&&num(p.lat)&&num(p.lon)&&Math.abs(p.lat)<=90)places[k]={...p,name:p.via?p.name:String(p.name||k),lat:+p.lat,lon:+p.lon};
 const ids=new Set(),journeys=(Array.isArray(J.journeys)?J.journeys:[]).filter(j=>j&&typeof j==='object').map((j,i)=>{const path=(Array.isArray(j.path)?j.path:[]).filter((k,n,a)=>places[k]&&k!==a[n-1]);/* a trip made only by living people stays private */if(Array.isArray(j.who)&&j.who.length&&j.who.every(x=>by.get(x)?.living))return null;if(path.filter(k=>!places[k].via).length<2||places[path[0]].via||places[path.at(-1)].via)return null;let id=String(j.id||'journey-'+(i+1));while(ids.has(id))id+='-'+i;ids.add(id);const A=places[path[0]].name,B=places[path.at(-1)].name,year=yearIn(j.year)||tree.heartYear;return{...j,id,path,by:path.length===j.path.length?j.by:undefined,year,yearEnd:yearIn(j.yearEnd)||undefined,title:String(j.title||'From '+A+' to '+B),line:String(j.line||''),who:(Array.isArray(j.who)?j.who:[]).filter(x=>by.has(x)&&!by.get(x).living),sources:(Array.isArray(j.sources)?j.sources:[]).filter(s=>s&&typeof s==='object')}}).filter(Boolean);
 const births=Array.isArray(J.births)?J.births.filter(b=>b&&by.has(b.id)&&mayShow(by.get(b.id))&&num(b.lat)&&num(b.lon)).map(b=>({...b,lat:+b.lat,lon:+b.lon,place:String(b.place||by.get(b.id).birthPlace||'')})):workOut({...tree,config:{...tree.config,heart:[]}}).births;return{places,journeys,births}}

export const JOURNEYS=TREE.journeys?mendJourneys(TREE.journeys,TREE):workOut(TREE);
