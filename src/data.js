import {TREE, NOW, shortDate} from './tree.js';
export {TREE, CONFIG, NOW, shortDate} from './tree.js';
// HOME and PARTNER are the two people at the heart of the tree. PARTNER is null when there is only one.
export const PEOPLE=TREE.people, HOME=TREE.config.heart[0]??null, PARTNER=TREE.config.heart[1]??null;
export const BY_ID=new Map(PEOPLE.map(p=>[p.id,p]));
const kids=new Map();
function index(p){for(const q of p.parents||[]){if(!kids.has(q))kids.set(q,[]);if(!kids.get(q).includes(p.id))kids.get(q).push(p.id)}}
PEOPLE.forEach(index);
for(const a of kids.values())a.sort((x,y)=>(BY_ID.get(x).order??99)-(BY_ID.get(y).order??99)||BY_ID.get(x).year-BY_ID.get(y).year);
export const childrenOf=id=>kids.get(id)||[];
export const parentsOf=id=>(BY_ID.get(id)?.parents||[]).filter(i=>BY_ID.has(i));
export const spousesOf=id=>(BY_ID.get(id)?.spouses||[]).map(s=>s.id).filter(i=>BY_ID.has(i));
export const siblingsOf=id=>[...new Set(parentsOf(id).flatMap(childrenOf))].filter(i=>i!==id);
export const yr=s=>(String(s||'').match(/\b1[0-9]{3}\b|\b20\d\d\b/)||[''])[0];
// The years under a name. A guess stays a guess: 'about 1868 to 1940'.
export const yearsLabel=p=>{if(p.added)return'Added by family';if(p.living)return'Private';if(p.loved)return'Remembered with love';const b=shortDate(p.birth),d=shortDate(p.death),y=s=>s.replace(/^about /,'');
 return !b&&!d?'Dates not found':!b&&/^(after|before) /.test(d)?'Died '+d:b===d?b:b&&y(b)===y(d)?'about '+y(b):(b||'?')+' to '+(d||'?')};
// Adds a guest at runtime. Caller supplies {id,name,sex,parents,spouses}. Returns the stored person.
export function addPerson(p){const base=(p.parents||[]).map(i=>BY_ID.get(i)).filter(Boolean),sp=(p.spouses||[]).map(s=>BY_ID.get(s.id)).filter(Boolean);
 const n={birth:'',birthPlace:'',death:'',deathPlace:'',burial:'',bio:'',sources:[],conflicts:[],confidence:'high',sex:'U',spouses:[],parents:[],...p,living:true,added:true,
  year:Math.min(NOW,base.length?Math.max(...base.map(b=>b.year))+28:sp[0]?.year??NOW-36),yearIsGuess:true,gen:base.length?base[0].gen+1:sp[0]?.gen??4,line:base.some(b=>b.line==='branch'||b.line==='trunk')?'branch':'side'};
 const old=PEOPLE.find(q=>q.gone&&q.id===n.id),me=old?Object.assign(old,n,{gone:false}):n;if(!old)PEOPLE.push(n);BY_ID.set(n.id,me);index(me);for(const s of n.spouses){const o=BY_ID.get(s.id);if(o&&!o.spouses.some(z=>z.id===n.id))o.spouses.push({id:n.id})}return me}
// Takes a guest off again. The drawing knows everyone by their number, so they keep their place in PEOPLE, marked as gone. Everything that counts or lists people asks everyone().
export function dropPerson(id){const p=BY_ID.get(id);if(!p?.added)return;p.gone=true;BY_ID.delete(id);for(const a of kids.values()){const k=a.indexOf(id);if(k>=0)a.splice(k,1)}for(const s of p.spouses){const o=BY_ID.get(s.id);if(o)o.spouses=o.spouses.filter(z=>z.id!==id)}}
export const everyone=()=>PEOPLE.filter(p=>!p.gone);
