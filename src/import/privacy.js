// Living people. When we are not sure, we treat a person as living. What is private is taken out, never only hidden. Pure.
// This is the one rule for the whole project: the maker (findLiving and protect), the build and the page (guard) all ask here.
import {yearSpan} from './dates.js';
import {personId} from './added.js';

export const YEARS = 110; // someone born longer ago than this has surely died
const BLANK = {name: '', sex: 'U', birth: '', birthPlace: '', death: '', deathPlace: '', burial: '', parents: [], spouses: [], living: false, bio: '', confidence: 'high', sources: [], conflicts: []};
const KINDS = ['step', 'foster', 'guardian'];
const list = v => Array.isArray(v) ? v : [], text = v => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
// Some files say in words, in the place for the death, that somebody is alive.
const ALIVE = /\b(living|alive|private|lives|still with us)\b|\bnot (yet )?(dead|deceased)\b/i, GONE = /\b(no longer|not|isn['’]t) (living|alive|with us)\b/i, EMPTY = /^(no|n|none|false|unknown|n\/?a|[-?.\s]*)$/i;
const STILL_HERE = /^\W*(present|current|currently|today|now)\W*$|(\b(to|and|until|till)|[-–—])\s*(the )?(present|today|now)\W*$/i;
export const saysAlive = s => (ALIVE.test(s || '') && !GONE.test(s || '')) || STILL_HERE.test(s || ''), saysNothing = s => EMPTY.test(text(s).trim());
// "after 1990", "before next year" and a date still to come do not show that anybody has died. Nor does a grave that is only kept for later: "Plot 12" is where someone lies, "family plot" may be waiting.
const unsure = (s, now) => { const y = yearSpan(s); return !!y && (y.max === Infinity || y.min > now || (y.min === -Infinity && y.max >= now)); };
export const graveKept = s => /\b(reserved|pre-?paid|pre-?arranged|pre-?need|future|plot(?!\s*(no\b|nr\b|number\b|[:#(]?\s*(\d|\p{Lu}{1,2}[-\s]?\d|\p{Lu}\b))))\b/iu.test(s || '');
const fact = s => !!s && !saysNothing(s) && !saysAlive(s), proof = (p, now) => !!(p.x?.dead || p.loved || (fact(p.death) && !unsure(p.death, now)) || (fact(p.burial) && !graveKept(p.burial)));

// people: the family. over: {id: 'living'|'passed'} is what the person at the keyboard told us, and it always wins.
// trust: the file was made here, so living:false in it was already decided.
export function findLiving(people, {now = new Date().getFullYear(), over = {}, trust = false} = {}) {
  const line = now - YEARS, by = new Map(people.map(p => [p.id, p])), kids = new Map(), mates = new Map(), own = new Map(), late = new Map(), living = new Set();
  const put = (m, k, v) => { const a = m.get(k); a ? a.push(v) : m.set(k, [v]); };
  for (const p of people) { for (const q of p.parents) if (by.has(q)) put(kids, q, p.id); for (const s of p.spouses) if (by.has(s.id)) { put(mates, p.id, s.id); put(mates, s.id, p.id); } }
  // the latest year each person can have been born: from their own dates, then from the people around them
  for (const p of people) {
    const b = yearSpan(p.birth); if (b) own.set(p.id, b); let y = b && b.max < Infinity ? b.max : Infinity;
    if (!b || b.open) { if (p.x?.seen) y = Math.min(y, p.x.seen); if (p.x?.wed) y = Math.min(y, p.x.wed - 12); for (const s of p.spouses) { const m = yearSpan(s.married); if (m && m.max < Infinity) y = Math.min(y, m.max - 12); } const d = yearSpan(p.death); if (d) y = Math.min(y, d.max < Infinity ? d.max : d.min); }
    late.set(p.id, y);
  }
  const todo = people.map(p => p.id), turns = new Map();
  while (todo.length) {
    const id = todo.pop(), y = late.get(id); if (y === Infinity) continue; const n = (turns.get(id) || 0) + 1; turns.set(id, n); if (n > 40) continue;
    const tell = (i, max) => { const o = own.get(i); if (o && !o.open) return; if (max < late.get(i)) { late.set(i, max); todo.push(i); } };
    for (const i of by.get(id).parents) if (by.has(i)) tell(i, y - 12); for (const i of kids.get(id) || []) tell(i, y + 80); for (const i of mates.get(id) || []) tell(i, y + 50);
  }
  // an old date beside modern family is most likely a slip of the pen, so it proves nothing
  const odd = p => { const o = own.get(p.id); return (kids.get(p.id) || []).some(i => { const k = own.get(i); return k && k.max - 12 >= line && o.max < k.min - 95; }) || p.parents.some(i => { const k = own.get(i); return k && k.min > 0 && k.max + 80 >= line && o.max < k.min + 10; }); };
  for (const p of people) {
    const say = Object.hasOwn(over, p.id) && over[p.id], o = own.get(p.id), told = saysAlive(p.death); let alive;
    if (say) alive = say === 'living'; else if (p.living === true || p.x?.says) alive = true; else if (proof(p, now)) alive = false; else if (trust && p.living === false && !told) alive = false; else if (told && !/\d{4}/.test(p.death)) alive = true;
    else if (o && !o.open) alive = o.max >= line || odd(p); else alive = !(late.get(p.id) < line);
    if (alive) living.add(p.id);
  }
  return living;
}

// ---- taking private things out of words ----
// What stands where something was, until heal puts the words around it right. GAP: an address. CUT: a phone number, an email address, a postcode. WHO: it may have been a number and somebody's name. WHO2: the same, with one more number after it. MANY: more than one address
const GAP = '\x01', CUT = '\x02', WHO = '\x03', WHO2 = '\x04', MANY = '\x05';
const MONTHS = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?', YEAR = '(?:1[5-9]|20)\\d\\d(?![\\w-])', DATED = new RegExp('\\b(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?' + MONTHS + '(?:,?\\s+' + YEAR + ')?|' + MONTHS + '\\s+(?:\\d{1,2}(?:st|nd|rd|th)?(?![\\w-])(?:,?\\s+' + YEAR + ')?|' + YEAR + ')|(?:in|by|since|until|till|before|after|about|around|during|early|late)\\s+' + YEAR + ')(?![\\w-])', 'gi');
const RULES = [
  [/(?<![\p{L}\d._%+-])[\p{L}\d._%+-]+\s?(@|\(at\)|\[at\])\s?[\p{L}\d-]+(\s?(\.|\(dot\)|\[dot\])\s?[\p{L}\d-]+)+/giu, CUT],
  // "at home 1901-1911" is two years, not a telephone
  [/\b(?:tel|telephone|phone|ph|cell|mobile|fax|call|text|whatsapp|(?:home|work)(?!\s+(?:1[5-9]|20)\d\d\s*[-\/]\s*(?:1[5-9]|20)\d\d(?![\d \/().-]*\d)))\b\.?\s*(?:(?:no\.?|number)\s*)?(?:[:#]\s*)?\+?\(?\d[\d\s\x02().\/-]{5,}\d/gi, (m, at, s) => (/\b(?:can|could|may|to|or)\s+$/i.test(s.slice(Math.max(0, at - 9), at)) ? /^(?:(?:phone|call|text)\b)?/i.exec(m)[0] + ' ' : '') + CUT],
  // everything up to the last number goes, unless every number is plainly a date: "a passport stamped in 1920", "by license 12 May 1890"
  [/\b(?:ssn|social security|passport|national insurance|id number|id no|licen[cs]e)\b[^.;\n]*/gi, m => { const n = /^.*\d[\w-]*/s.exec(m)?.[0]; return n && /\d/.test(n.replace(DATED, '')) ? CUT + m.slice(n.length) : m; }], [/\b\d{3}-\d{2}-\d{4}\b/g, CUT],
  [/(?<![\w/.=-])(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}(?!\d)/g, CUT], [/(?<![\w/.=-])\+\d[\d\s\x02().-]{7,}\d/g, CUT], [/(?<![\w/.=-])\d{9,}(?![\w/])/g, CUT],
  [/(?<![\w/.=-])\(?0\d{1,4}\)?(?:[ .-]\d{2,6}){1,4}(?![\w/]|[.-]\d)/g, m => { const g = m.match(/\d+/g), n = g.join('').length; return n < 10 || n > 11 || (g[0].length < 3 && g.some(d => /^(1[5-9]|20)\d\d$/.test(d))) ? m : CUT; }] // 07700 900456. With a year in it, it is more likely a page or a date
];
const WAYS = '(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Court|Ct|Boulevard|Blvd|Terrace|Crescent|Close|Place|Pl|Parkway|Pkwy|Highway|Hwy|Circle|Cir|Way|Walk|Row|Gardens|Grove|Square|Mews)';
const APT = "(?:,?\\s*(?:Apt|Apartment|Unit|Flat|Suite|#)\\.?\\s*\\w+)?";
const STREETS = [
  [/\b\d{1,5}[a-z]?\s+(?:[\p{Lu}\d][\p{L}\d.'’-]*\s+){1,4}(?:Street|St|Avenue|Ave|Road|Rd|Lane|Ln|Drive|Dr|Court|Ct|Boulevard|Blvd|Terrace|Crescent|Close|Place|Pl|Parkway|Pkwy|Highway|Hwy|Circle|Cir|Way|Walk|Row|Gardens|Grove|Square|Mews)\b\.?(?:,?\s*(?:Apt|Apartment|Unit|Flat|Suite|#)\.?\s*\w+)?/gu, null], [/\bP\.? ?O\.? Box \d+[\w-]*/gi, GAP],
  // "at 14, Elm Street" and "at 6 Beacon Rise": only after a small word, as "Chapter 3, Park Lane" and "3 Rose Hill" can be anything
  [new RegExp("(?<=(?:^|\\n|\\b(?:at|to|from|near|address:?)\\s+))\\d{1,3}[a-z]?,\\s+(?:\\p{Lu}[\\p{L}.'’-]*[ \\t]+){1,3}" + WAYS + '\\b' + APT, 'gu'), null], [new RegExp("(?<=\\b(?:at|to|from)\\s+)\\d{1,4}[a-z]?\\s+(?:\\p{Lu}[\\p{L}.'’-]*[ \\t]+){1,3}(?:Hill|Rise|Parade|View|Park)\\b" + APT, 'gu'), null], [new RegExp("\\b\\d{1,5}[A-Z]\\s+(?:\\p{Lu}[\\p{L}.'’-]*[ \\t]+){1,3}" + WAYS + '\\b\\.?' + APT, 'gu'), null],
  // in small letters only a word or two may stand between the number and the street, so "3 miles down the road" stays
  [/(?<![\w/.=-])\d{1,3}[a-z]?\s+(?:(?!(?:miles?|km|kilometres?|kilometers?|yards?|foot|feet|acres?|years?|months?|weeks?|days?|hours?|minutes?|times|men|women|children|people|houses?|doors?|shops?|farms?|new|old|dirt|long|different|more|other|of|on|the|a|an|in|by|at|for|and|or|from|down|up|to|along|off|per|cent)\b)[\p{L}'’-]+\s+){1,2}(?:street|road|avenue|lane|drive)\b/giu, null],
  [/(?<![\w/.=-])\d{1,4}(?:\s?(?:bis|ter|[a-z]))?,?\s+(?:rue|(?<!\b(?:1[5-9]|20)\d\d\s+)Rue|avenue|boulevard|chemin|allée|impasse|quai)\s+(?:(?:de|des|du|la|le|les)\s+|[ld]['’]){0,3}\p{Lu}[\p{L}'’-]+/gu, GAP], [/(?<![\p{L}\d])\p{Lu}[\p{L}-]*(?:strasse|straße|\s(?:Strasse|Straße)|gasse|weg|platz|straat|laan|vej|gade|gatan|vägen|veien)\s+\d{1,3}[a-z]?(?![\p{L}\d])/gu, GAP],
  [/\b[A-Z]{1,2}\d[A-Z\d]? \d[A-Z]{2}\b/g, CUT] // a British postcode
];
// "In 1851 Thomas Lane moved" and "On 12 May 1851 Ada Grove married" have a year and a name in them, not a house and a street. folk: says if some words end in the name of somebody in the tree
const DAY = new RegExp('^(\\d{1,2}\\s+' + MONTHS + '\\s+)(.+)$', 'is');
const WHEN = new RegExp('(?:\\b(?:in|by|since|until|till|about|around|circa|before|after|during|early|late|mid|year|spring|summer|autumn|fall|winter|christmas|easter)|\\bca?\\.|\\b' + MONTHS + '(?:\\s+\\d{1,2}(?:st|nd|rd|th)?,?)?)\\s*$', 'i'), HOUSE = /\b(?:liv|resid|stay|dwel|hous|home|flat|apartment|address|rooms?\b|shop)\w*\s+(?:in|by|about|around)\s+$/i;
// Before a name from the tree, a number can be an age, a day or a soldier's number: "At 21 Thomas Lane married", "On March 3 Thomas Lane set out". "The family at 14 Thomas Lane moved" is still a house
const DID = /^\s+(?:had )?(?:married|wed|went|left|came|moved|joined|began|started|became|enlisted|emigrated|sailed|opened|worked|took|set|bought|built|lost|learned|learnt|ran|met|won|wrote|returned|retired|died|fell|gave|got|made|found|entered|signed|served|taught|studied|graduated)\b/i, ONDAY = new RegExp('\\b' + MONTHS + '\\s+$', 'i');
// What else can follow an age: "At 65 Tom Lane still baked", "At 21 Tom Lane, a baker, married". "At 14 Tom Lane was a small shop" and "At 14 Tom Lane still stands a house" are about a place
const HOMELY = '(?:house|home|flat|cottage|shop|store|bakery|pub|inn|hotel|school|church|chapel|farm|mill|office|hall|building|room|garden|yard|place|door|window|roof|cellar|stair|floor|storey|gate)s?\\b', SITE = new RegExp('\\b' + HOMELY, 'i'), AGED = new RegExp('^\\s+(?:was(?! (?:where|born|built|once|(?:(?:an?|the|our|my|their|his|her) )?(?:[\\p{L}-]+ ){0,2}' + HOMELY + '))|had(?! (?:stood|lived|been|once)\\b)(?![^.!?]*\\b(?:room|garden|yard|door|window|roof|cellar|stair|floor|storey|gate)s?\\b)|could|would|did|still(?! (?:stands?|stood|is|are|was|were|liv|hangs?|has))|already|never|kept|knew|sold|swam|sang|spoke|drove|rode|led|held|felt|(?!liv|lodg|board|stay|rent|resid|remain|hous|happen|gather|sleep|exist|appear)\\p{Ll}+ed)(?!\\p{L})', 'u');
const aged = (t, before) => { const c = /^,\s+(?:an?|the)\s+([^,.;:!?\d]{2,40}),(?=\s)/u.exec(t), s = c && !SITE.test(c[1]) ? t.slice(c[0].length) : c ? '' : t; return DID.test(s) || (AGED.test(s) && !/[,;:]\s*(?:at|by)[a-z ]*$/i.test(before)); };
// "At 21 Thomas Lane's father died", "By 40 Thomas Lane and his wife had six children", "At 21 Thomas Lane quietly married"
const ofKin = (t, before) => /(?:^|[.!?]\s+)(?:at|by|about|on)\s+$/i.test(before) && (/^['’]s (?:father|mother|wife|son)\b|^\s+and his wife had\b/.test(t) || (/^\s+\p{Ll}+ly\s/u.test(t) && DID.test(t.replace(/^\s+\p{Ll}+ly/u, ''))));
const counts = (n, before, after) => (n < 111 && ofKin(after, before)) || (n < 111 && /\b(aged?|age of)\s+$/i.test(before)) || (n < 111 && /(?:(?:^|[.!?;,:]\s*|\s(?:and|but|then|when)\s+)(?:at|by|at only|at just)|\b(?:he|she) was)\s+$/i.test(before) && aged(after, before)) || (n < 32 && ONDAY.test(before) && /^\s+\p{Ll}/u.test(after)) || (n > 99 && /\b(private|pte\.?|pvt\.?|corporal|cpl\.?|sergeant|sgt\.?|gunner|sapper|rifleman|trooper|fusilier)\s+$/i.test(before));
const AT = /\b(?:(?:flat|apt|apartment|unit|suite)\W+\w{1,4}|at|near|address|to|from|in|of|outside|opposite|is|was|liv(?:ed|ing)|bought|sold|built|rented|owned)\W*$/i;
const pave = (folk = () => false) => function road(m, at, s) {
  const before = s.slice(Math.max(0, at - 40), at), after = s.slice(at + m.length, at + m.length + 2000), name = folk(m) && (!AT.test(before) || /(?:^|[.!?]\s+)At\s+$/.test(before));
  if (/^\d+[a-z]?,/.test(m) || (/\s(?:Hill|Rise|Parade|View|Park)\b/.test(m) && !new RegExp('\\s' + WAYS + '\\b').test(m))) return folk(m, true) || DID.test(after) || aged(after, '') ? m : GAP;
  const gone = (name ? /^\s+\d{1,3}[ \t]*(?:$|\n|\p{Lu})/u.test(after) ? WHO2 : WHO : GAP) + (/(?<!\b(?:St|Ave|Rd|Ln|Dr|Ct|Blvd|Pl|Pkwy|Hwy|Cir))\.$/.test(m) || (/\.$/.test(m) && /^\s+(?:He|She|They|We|It|His|Her|Their|The|In|On|At|After|When)\b/.test(after)) ? '.' : ''), d = DAY.exec(m), again = t => t.replace(STREETS[0][0], road);
  const l = /^([^\n]*\S)\s*\n\s*(\d+[a-z]?[.)]?\s.*)$/s.exec(m); if (l && again(l[2]) !== l[2]) return (/^(1\d{3}|20\d\d)$/.test(l[1]) && (!AT.test(before) || (WHEN.test(before) && !HOUSE.test(before))) ? l[1] : name ? WHO : GAP) + '\n' + again(l[2]); // the next line is about something else
  if (d && parseInt(d[1]) < 32 && /\s/.test(d[2])) { const y = /^(1\d{3}|20\d\d)(\s.+)$/s.exec(d[2]); if (y) return d[1] + y[1] + again(y[2]); if (folk(m) || /\b(on|by|until|till|before|after|since)\s+$/i.test(before)) return m; }
  const y = /^(1\d{3}|20\d\d)(\s.+)$/s.exec(m); if (!y) return folk(m) && /^\d+\s/.test(m) && (counts(parseInt(m), before, after) || (/^\d+\s+(?:infant|baby|stillborn)\s/i.test(m) && parseInt(m) < 111 && /^\s+\p{Ll}/u.test(after) && !AT.test(before) && !/\b(?:no|number)\W*$/i.test(before) && folk(m, true))) ? m : gone;
  return (WHEN.test(before) && !HOUSE.test(before)) || (folk(m) && !/\b(at|near|address)\W*$/i.test(before)) || (/\b(the|from)\s+$/i.test(before) && /\b(Way|Walk|Row|Gardens|Grove|Square|Mews|Close|Court|Place)\.?$/.test(m)) ? y[1] + again(y[2]) : gone;
};
// ---- putting the sentence right where something was taken out ----
// The words that were around an address go with it when the rest still says what is true: "The shop at 14 Elm Street burned" becomes "The shop burned". When not, "a certain address" stands there: "He lived at a certain address."
// Only these few words are ever added, and only to English. In another language things are only taken out. EN and FO: small words that tell which it is
const EN = new Set("the and a an at he she his him they their them we our my it its of to was were are is has had from with until when where near outside opposite this that there who which while after before by for but not never then later lived living stayed moved bought sold built left named owned rented inherited painted loved home house shop family burned hit killed because during into over through one two old new year years day week if you your me i us see saw go went goes come came every some more most again also well would could will can did does been being take took get got give gave made make found lost worked baked kept knew remember visited visiting visit write wrote meet tomorrow born died married moving grew opened closed brother sister wife husband son daughter baby children road street church mill school bakery signed witness witnessed recorded listed census met each all who as ran next only first last always uncle mother father".split(' ')), FO = new Set("la le les de des du et est dans avec sa ses une il elle ils elles au aux où jusqu el los las y su sus en una fue vivía vivió calle di gli della nella suo sua fu os com seu na das der dem und mit von zu ist seiner seine ihre ihrer sie er wir wohnte wohnten lebte bis nach een het van zijn haar hij zij met tot aan woonde woonden huis og på med hun han hans deres var til fra af av det som bodde boede och hon från w z i był była asui ja".split(' '));
const NOT_FO = /(?<!\p{L})(?:nie|niemals|nicht|kein\p{L}*|jamais|pas|nooit|niet|geen|nunca|no|non|não|mai|aldrig|ikke|inte|ej)(?!\p{L})/iu, IN_FO = /(?:^|\s)(?:in|auf|an|aan|på|i|en|em|au|à)\s+(?:(?:der|den|dem|de|het|la|le)\s+)?$/iu;
const tongue = s => { let en = 0, fo = 0, all = 0; (s.match(/[\p{L}\p{M}]+/gu) || []).forEach((w, i) => { const l = w.toLowerCase(), up = w !== l; if (EN.has(l)) en++; else if (FO.has(l) && (!i || !up)) fo++; if (w.length > 1 && (!i || !up || EN.has(l))) all++; }); return fo && fo >= en ? 'fo' : en > fo && en * 3 >= all ? 'en' : ''; };
const NOT = /\b(?:stop(?:s|ped)?|refus(?:e[sd]?|ing)|fail(?:s|ed)?|gave up|false|myth|wrongly|left (?:(?:his|her|him|them|their|the|my)(?: (?:wife|husband|family|children|son|daughter|mother|father|baby))?) +(?=(?:at|in|near|outside)\b)|never|not|nor|n?either|nothing|hardly|rarely|seldom|only|without|except|if|unless|whether)\b|n['’]t\b/i, FIRST = /\b(?:first|last|before|every|each|any|all|both|same|always|still liv\w+|most|least|(?:old|young|larg|small|tall|earli|lat|b|bigg|great|near)est)\b/i;
const BE = /\b(?:am|is|are|was|were|be|been|being)\s+$/i, NEEDS = /\b(?:am|is|are|was|were|be|been|being|liv(?:e[sd]?|ing)|stay(?:s|ed|ing)?|resid(?:e[sd]?|ing)|remain(?:s|ed|ing)?|lodg(?:e[sd]?|ing)|dwel(?:t|led|ling)|settl(?:ed?|ing)|board(?:ed|ing)|held|situated|located|based|registered|look(?:s|ed|ing)?|belong(?:s|ed|ing)?|led|leads|next|close|address(?:ed)?|first|later|then|(?:^|[;,.])\s*in \d{4})\s+(?:(?:first|then|later|now|together|alone|back|\p{L}+ly)\s+)?$/iu, PART = /\b(?:out|front|back|side|corner|end|top|north|south|east|west|because|instead|middle|one|some|rest|many|two)\s+$/i;
// Before an address without "at": "They bought 14 Elm Street", "the bomb that hit 14 Elm Street"
const TAKES = /\b(?:am|is|are|was|were|be|been|being|n?either|not|nor|bought|sold|built|left|hit|called|rebuilt|kept|knew|saw|found|lost|won|drew|chose|made|took|gave|leaves?|owns?|remember|visit|(?:buy|sell|leav|build|paint|visit|rent|own|see|call)ing|after|before|when|where|if|because|while|since|until|that|and|or|but|then|than|above|below|behind|beside|beyond|past|between|with|for|into|onto|inside|around|on|by|as|(?!wed|red|bed|shed)\p{L}{2,}ed)\s+$|\d,?\s+$/iu, WAS = '(?:was|were|is|are|had|has|burned|burnt|stood|became|closed|opened)\\b', WE = '(?:he|she|they|we|I|it|you|the|there|his|her|their|our|my|both|all)\\b';
const SAYS = new RegExp('^(?:,?\\s+' + WE + '|\\s+an?\\b)', 'u'), PLACED = /^\s+(?:was|were|is|are|had|has|stood|stands?|still|lived|lodged|lay|hung)\b|^,\s+an?\b/, AROUND = new RegExp('^\\s*[,–—-]\\s+' + WAS);
// ", Leeds" or " in Leeds" after it, when that is surely a town: "Peter and Ada" and "Peter, the baker" are people
const TOWN = /^(?:,|(\s+in))\s+(?!(?:He|She|They|We|It|His|Her|Their|Our|My|The|Mum|Dad|Mother|Father|Mr|Mrs|Miss|Dr|Aunt|Uncle|Gran\p{L}*|Christmas|Easter|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|Spring|Summer|Autumn|Winter|Head|Servant|Boarder|Lodger|Visitor|Widow(?:er)?|Single|Married|Tailor|Labourer|Laborer|Baker|Farmer|Carpenter|Miner|Weaver|Butcher|Grocer|Dressmaker|Housekeeper|Clerk|Blacksmith|Shoemaker)\b)(\p{Lu}[\p{L}'’-]*\p{Ll}(?: \p{Lu}[\p{L}'’-]*\p{Ll}){0,3})(,? [A-Z]{2}(?=[ .,;]|$))?(?![\p{L}'’])/u, TOWN_END = /^(?:[.;)]|\s*$|\s*\n|,\s+(?!(?:the|an?|his|her|their|my|our|who|whom|son|daughter|wife|husband|widow|and \p{Lu})(?!\p{L}))|\s+(?:in|until|till|with|on|when|for|to|from|by|where|\d{4})\b)/u;
const upFirst = s => s.replace(/^(\s*)(\p{Ll})/u, (m, a, b) => a + b.toUpperCase());
function mendGaps(s, folk) {
  let out = '', at = 0, whole; for (const m of s.matchAll(/(?:(?<![\p{L}\d])(at|from|near|outside|opposite|in|to|of)\s+|(@)\s*|(?<=(?:^|[.!?]\s+))(On|By|About)\s+(?=\x03))?([\x01\x03\x05])/giu)) {
    out += s.slice(at, m.index); at = m.index + m[0].length;
    const rest = s.slice(at, at + 300), b = out.slice(-300).split(/(?<=[.!?]["”’')]*)\s+|\n\s*\n/).at(-1), line = b.slice(b.lastIndexOf('\n') + 1), clause = b + ' ' + (m[1] || m[3] || '') + ' ' + rest.split(/[.!?](?:["”’')]*\s|$)|\n\s*\n/)[0], p = (m[1] || (m[2] ? 'at' : m[3] || '')).toLowerCase(), who = m[4] === WHO;
    const t = tongue(clause) || (whole ??= tongue(s) || 'none'), eat = n => { at += n; }, skip = re => { const x = re.exec(rest); if (x) eat(x[0].length); };
    if (!p && /:\s+$/.test(b) && /^,\s*\S/.test(rest)) { skip(/^,\s*/); continue; } if (!p && /[–—-]\s+$/.test(b) && /^\s+[–—-]\s/.test(rest) && !AROUND.test(rest)) { skip(/^\s+[–—-]\s+/); continue; }
    if (t !== 'en') { if (t === 'fo' && !NOT_FO.test(clause)) { const x = IN_FO.exec((out + m[0].slice(0, -1)).slice(-30)); if (x) { out = (out + m[0].slice(0, -1)).slice(0, -x[0].length) + ' ' + GAP; continue; } } out += m[0].slice(0, -1) + GAP; continue; }
    const loud = !/\p{Ll}/u.test(clause), before = /a certain address,?\s+(?:or|but|(?:and\s+)?(?:then|later))\s+$/i.test(b) || (p === 'to' && /from a certain address,?\s+$/i.test(b)), said = m[4] === MANY ? 'more than one address' : before ? 'another' : 'a certain address', added = loud ? said.toUpperCase() : said;
    const start = /^\s*(?:(?:[-*•·]|\d{1,3}[.)])\s+)?["“‘]?$/.test(line) && !(line !== b && (NEEDS.test(b) || TAKES.test(b))), end = /^\s*(?:[.,;:!?)\]]|$)|^[ \t]*\n(?!\s*\p{Ll})/u.test(rest), not = NOT.test(clause) || /\b(?:no|none|nobody)\b/i.test(start ? clause : b), unsure = not || FIRST.test(clause);
    const stay = () => { const w = who ? GAP : added; out += m[0].slice(0, -1).replace(/^in(?=\s)/i, x => x[0] === 'i' ? 'at' : x[1] === 'N' ? 'AT' : 'At') + (start && !p ? upFirst(w) : w); }, town = !unsure && TOWN.exec(rest), next = town && !new RegExp('^' + MONTHS + '$', 'i').test(town[2]) && !folk?.has?.(town[2]) && rest.slice(town[0].length);
    if (!start && (AROUND.test(rest) || (p === 'of' && /^,\s+\p{Ll}/u.test(rest))) && /[,–—-]\s*$/.test(b)) { out = out.replace(/\s*[,–—-]\s*$/, ''); skip(/^\s*[,–—-]/); } // "The house, 14 Elm Street, was sold"
    else if (next !== false && next != null && (p || BE.test(b) || /\bas\s+$/i.test(b)) && !(p === 'of' && PART.test(b)) && (town[1] || town[3] || (TOWN_END.test(next) && !/^\s+in \p{Lu}/u.test(next) && !(/^\s+in \d{4}/.test(next) && /\d{4}/.test(b)))) && (!start || town[3] || (p && new RegExp('^,?\\s+' + WE).test(next)))) { const w = /^(?:from|to|of)$/.test(p) ? p : 'in'; if (p || BE.test(b)) out += (start ? upFirst(w) : w) + ' '; skip(/^(?:,|\s+in)\s+/); }
    else if (start) {
      if (!p) { if (/^\s+\p{Ll}/u.test(rest) || (loud && /^\s+\p{L}/u.test(rest))) stay(); else { out += GAP; skip(/^[ \t.,;:]+/); } }
      else if (SAYS.test(rest) && !unsure && /^(?:at|in|from)$/.test(p)) { skip(/^,?\s+/); out += upFirst(s.slice(at, at + 1)); eat(1); }
      else if (end && !/^,\s+\p{Ll}/u.test(rest)) { out += GAP; skip(/^[ \t.,;:]+/); }
      else if (who || DID.test(rest)) { if (PLACED.test(rest)) out += m[0].slice(0, -1) + added; else { skip(/^[\s,]+/); out += upFirst(s.slice(at, at + 1)); eat(1); } }
      else stay();
    } else if ((p && /^,?\s+where\b/.test(rest)) || (!p && /,\s+$/.test(b) && PLACED.test(rest) && !who)) stay();
    else if (/[(\[]\s*$/.test(b) && /^\s*[)\]]/.test(rest)) out += GAP;
    else if (p) { if (p === 'of' ? PART.test(b) : NEEDS.test(b)) { if (/^\s+(?:with\b|w\/)/i.test(rest) && !BE.test(b) && !unsure) out += GAP; else stay(); } else if (before || (end ? not : unsure)) stay(); else out += GAP; }
    else if (end && !not && /\band\s+$/.test(b)) out = out.replace(/,?\s+and\s+$/, '') + GAP;
    else if (!who && TAKES.test(b) && !(/\d,?\s+$/.test(b) && !/^\s+\p{Ll}/u.test(rest)) && !/^\s+(?!(?:was|is|has|as|its|his|this|always|perhaps|sometimes)\b)\p{Ll}{2,}s\b/u.test(rest)) stay(); else out += GAP;
  }
  return out + s.slice(at);
}
const healCut = s => s.includes(CUT) ? s.replace(/[ \t]{2,}/g, ' ').replace(/(?:(?<![\p{L}\d])(?:on|to|at|by|via)\s+)?\x02(?![\s,\x02]{0,9}\d)/giu, CUT).replace(/(^|\n|[.!?]["”’']?[ \t]+)\x02[ \t.,;:\x02]*/g, '$1').replace(/^(?:or|and) /, '').replace(/[,;:]? ?\x02(?= ?(?:[.!?]|$))/g, '').replace(/ ?\x02(?=[\s,;:)])/g, '').replace(/\x02/g, '') : s;
const heal = (s, folk) => { s = healCut(s).replace(/[ \t]{2,}/g, ' ').replace(/(?<=[\x01\x03][^.!?]{0,80}, ?[A-Z]{2}) \d{5}(?:-\d{4})?\b/g, '').replace(/(?:\x04\s*)+\d{1,3}(?![\p{L}\d])/gu, WHO).replace(/\x04/g, WHO);
  // what stood before it goes too: "No. 14", "14-16", "Flat 3, 14", and a line that held only an address
  s = s.replace(/(?:\b(?:flat|apt|apartment|unit|suite)\.? ?(?:\d\w{0,3}|[a-z]\d{0,3})(?:,|,? (?:at|in|of))? )?(?:\b(?:nos?|nr|numbers?)\.? ?)?(?:(?<![\p{L}\d])(?!(?:1[5-9]|20)\d\d )\d{1,4}[a-z]? ?[-–\/&] ?)?([\x01\x03])/giu, '$1').replace(/^ ?(?:(?:[-*•·]|\d{1,3}[.)]) ?)?[\x01\x03][ .,;]*(?:\n|$)/gm, '');
  s = s.replace(/[\x01\x03] ?\/ ?(?=\p{Lu})/gu, GAP + ', ').replace(/\x01(?:(?:,? (?:and then|and|then)|,) \x01)+/gi, MANY);
  s = s.replace(/([^]?)\x01['’]s(?= \p{Ll})/gu, (m, a, i) => !/(?:^|[.!?]\s+)At$/.test(s.slice(Math.max(0, i - 9), i)) && tongue(s.slice(Math.max(0, i - 100), i + 100)) === 'en' ? a + (/^[\s"“]?$/.test(a) && /(?:^|[.!?\n]\s*)$/.test(s.slice(Math.max(0, i - 3), i)) ? 'The' : 'the') : m);
  return mendGaps(s, folk).replace(/([(\[]) ?\x01[ ,;]*/g, '$1').replace(/(?:(?<![\p{L}\d])(?:at|of|from|near|outside|opposite|in|to)\s+)?[\x01\x03\x05](?=\s*(?:[.,;:!?)]|$))/giu, GAP).replace(/(^|\n|[.!?]["”’']?[ \t]+)\x01[ \t.,;:]*/g, '$1').replace(/[,;:]? ?\x01(?=\s*(?:[.!?]|$))/g, '').replace(/[,;]? ?\x01(?= ?\n)/g, '').replace(/[\x01-\x05]/g, ''); };
export function scrub(s, contactOnly = false, folk) { s = String(s || '').replace(/[\x01-\x05]/g, ''); if (!/[\d@]|\(at\)|\[at\]/i.test(s)) return s; const out = (t, rules) => rules.reduce((a, [r, w]) => a.replace(r, w ?? pave(folk)), t), c = healCut(out(s, RULES)), t = contactOnly ? c : out(c, STREETS); return t === s ? s : heal(t, folk).replace(/\(\s*\)|\[\s*\]/g, '').replace(/[ \t]{2,}/g, ' ').replace(/ ([.,;:])/g, '$1').replace(/([,;:])\s*(?=[.,;])/g, '').trim(); }
// A place is history, but the number of a house in the last 110 years may be somebody's home. It goes when the town is still there to tell where it was.
const noHouse = s => { const whole = scrub(s, true), a = whole.split(/\s*,\s*/), kept = a.filter((t, i) => !(a.slice(i + 1).some(u => /\p{L}/u.test(u)) && /^\d{1,5}[a-z]?\s+\p{L}/iu.test(t) && !/^\d+\s+(miles?|km|acres?|islands?|palms)\b/i.test(t) && (!i || STREETS.some(([r]) => { r.lastIndex = 0; return r.test(t); })))); return kept.length < a.length ? kept.join(', ') : whole; };
const words = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\d']+/gu)?.map(w => w.replace(/'s?$/, '')) || [];
// Does a sentence speak of someone who is living? Looks for the first and last name close together.
export function nameFinder(people, living) {
  const first = new Map(), whole = []; for (const p of people) {
    if (!living.has(p.id)) continue; const bare = s => words(s).filter(x => !/^(jr|sr|dr|mr|mrs|ms|miss|unknown|living|private|i{1,3}|iv)$/.test(x)), w = bare(p.name), F = new Set(), S = new Set(); if (w.length < 2 && w[0]?.length > 1 && /[^a-z']/.test(w[0])) whole.push(p.name);
    if (w.length > 1) { F.add(w[0]); S.add(w.at(-1)); } const g = words(p.x?.given)[0], s = words(p.x?.surname).at(-1); if (g && s) { F.add(g); S.add(s); }
    for (const n of list(p.x?.aka)) { const v = bare(n); if (v.length) F.add(v[0]); if (v.length > 1) S.add(v.at(-1)); } // nicknames and married names
    for (const a of F) for (const b of S) if (a !== b) (first.get(a) || first.set(a, new Set()).get(a)).add(b);
  }
  return s => { if (whole.some(n => s.includes(n))) return true; if (!first.size) return false; const w = words(s); for (let i = 0; i < w.length; i++) { const l = first.get(w[i]); if (l) for (let k = i + 1; k < Math.min(w.length, i + 8); k++) if (l.has(w[k])) return true; if (i && l) for (let k = Math.max(0, i - 3); k < i; k++) if (l.has(w[k])) return true; } return false; };
}
// Does it use only a first name or a nickname of somebody living? 'sure', or 'maybe' when someone who has died had that name too, or it is a plain word as well (Rose, May), or '' for no.
// ids: look only for these people
const WORDY = new Set('rose grace will mark hope summer autumn faith joy art frank bill jack dawn lily daisy ivy violet iris heather holly olive pearl ruby jade amber robin basil victor earl duke dean sunny angel christian chase grant hunter mason page paris florence victoria georgia virginia sydney chelsea austin jordan ray gene sue pat bob nick drew rich rob dale glen heath cliff forest brook penny sandy carol noel eve dot gay max miles guy major rex don gale skip buddy dolly kitty candy ginger rosemary poppy fern hazel myrtle nan nana granny grandma grandpa mum mom dad papa pop sis baby junior jan mar april may june august'.split(' ')), PLAIN = /^(jr|sr|dr|mr|mrs|ms|miss|unknown|living|private|ii|iii|iv|the|of|and|de|van|von|der)$/;
function callFinder(people, living, now) {
  const first = new Map(), all = new Set(), ends = new Map(), put = (n, id) => (first.get(n) || first.set(n, new Set()).get(n)).add(id), good = n => n && n.length > 1 && /\p{L}/u.test(n) && !PLAIN.test(n), flat = new Map(), bare = n => !cased(n[0]);
  for (const p of people) {
    const names = [plainName(p.name), ...list(p.x?.aka)], w = words(names.join(' ')).filter(good); if (!living.has(p.id)) { const y = yearSpan(p.death)?.max ?? (yearSpan(p.birth)?.max ?? Infinity) + YEARS; for (const n of w) ends.set(n, Math.max(ends.get(n) ?? 0, y)); continue; }
    for (const n of w) all.add(n); const l = lastFirst(names[0]), g = words(p.x?.given || l?.given), own = words(names[0]).filter(good), given = p.familyFirst ? (g.length ? g : own.length > 1 ? own.slice(1) : own) : [g.find(good) || own[0]]; for (const n of [...given, ...list(p.x?.aka).map(a => words(a).find(good))]) if (good(n)) { put(n, p.id); if (bare(n)) flat.set(n, first.get(n)); }
  }
  return (s, ids) => {
    let out = ''; if (!all.size) return out; for (const part of cutUp(String(s || ''))) {
      for (const [n, who] of flat) if (part.includes(n) && (!ids || ids.some(i => who.has(i)))) { if (!ends.has(n)) return 'sure'; out = 'maybe'; }
      const w = [...part.matchAll(/[\p{L}\p{M}\d'’]+/gu)].map(m => m[0]), small = SMALL(part), loud = !/\p{Ll}/u.test(part), year = Math.max(0, ...(part.match(/(?<!\d)\d{4}(?!\d)/g) || []).map(Number).filter(y => y <= now));
      for (let i = 0; i < w.length; i++) for (const n of words(w[i].replace(/’/g, "'"))) {
        if (!small && !upper(w[i][0])) continue; const who = first.get(n), prev = w[i - 1] || '', next = w.slice(i + 1, i + 3).join(' ');
        if (!who || (ids && !ids.some(j => who.has(j)))) { if (!ids && all.has(n) && !ends.has(n) && n.length > 2 && !WORDY.has(n)) out = 'maybe'; continue; }
        if (MONTH.test(n) && (/^\d/.test(prev) || /^\d/.test(next) || /^(in|last|next|early|late|mid|by|since|until|till|during|of|every|each|this)$/i.test(prev))) continue;
        const clear = !WORDY.has(n) || (!small && !loud && (/['’]s$/.test(w[i]) || /^(on|with) (her|his)$|^(has|had|aged|turned)\b|^and \p{Lu}/u.test(next) || (i > 0 && !/^(the|an?|in|at|near|of|to|from|last|next|every|this|that|each|early|late|by|since|until)$/i.test(prev)))), dead = ends.has(n) && !(year > ends.get(n));
        if (clear && !dead) return 'sure'; out = 'maybe';
      }
    } return out;
  };
}
// Sentences, one by one. "Mr. Moss" and "E. J. Moss" are not the end of one.
const SMALL = s => s === s.toLowerCase(), pieces = s => s.split(SMALL(s) ? /(?<=[.!?])(\s+)/ : /(?<=[.!?])(?<!(?:^|[\s.("“])(?:\p{Lu}|Mr|Mrs|Ms|Dr|St|Rev|Jr|Sr|b|d|c|ca|abt|no)\.)(\s+)(?=[\p{Lu}\d"“(])/u), cutUp = s => pieces(s).filter((t, i) => !(i & 1));
export {cutUp};
// Too long for one page: it ends after a whole sentence, or after a whole word when there is none.
export const LONGEST = 2e4;
export function shorten(s, most = LONGEST) { if (s.length <= most) return s; const t = s.slice(0, most), last = cutUp(t).at(-1), at = t.length - last.length; if (at > most / 2) return t.slice(0, at).trimEnd(); const end = Math.max(...[...'。！？।؟۔'].map(c => t.lastIndexOf(c))); return end > most / 2 ? t.slice(0, end + 1) : (t.slice(0, most - 1).replace(/\s+\S{0,80}$/, '') + '…'); }
const LEFT = /\b(survived by|(is|are|was|were) survived|leaves behind|still living|still lives|now lives|currently lives)\b/i, BIRTH = /\b(born|birth|birthday|baby|twins)\b|\bb\.\s?\d/i;
const cased = c => c.toLowerCase() !== c.toUpperCase(), upper = c => !cased(c) || c !== c.toLowerCase(), MONTH = /^(april|may|june|august|jan|mar)$/;

// "Her daughter is a nurse at Leeds": close family, told of as it is now, with no name. "His wife is buried here" and "her husband's farm is a museum" are not about somebody living. Gives the sex of the one who is meant, or ''
const FAMILY = /^(?:great)?(?:grand)?(?:step)?(sons?|daughters?|child|children|brothers?|sisters?|husbands?|wife|wives|widows?|widowers?)$/i, BETWEEN = /^(who|now|also|still|both|all|only|today|here|there|too|in|from|at|and|her|his|their|by|of|with|law)$/i, ASLEEP = /^(also |now |both |all |most likely |probably |perhaps |thought to be |long )*(buried|interred|laid|resting|remembered|said|thought|believed|listed|recorded|named|called|mentioned|shown|pictured|written|missing|dead|deceased|gone|unknown|lost|not (known|named|recorded|listed|mentioned|found|shown)|(not )?in (the|this|an?|our) (\d{4} |old |family |same )*(census|photo|photograph|picture|records?|register|grave|churchyard|cemetery|list)|on the (list|census|left|right|passenger|stone|memorial))\b/i, ENDED = /^(also |both |all |since |long |now |not |never )*(died|passed|gone|no (known )?(name|grave|record|date|stone)|been (buried|lost|found|recorded|forgotten|identified|traced))\b/i;
function toldNow(t, dead) {
  const w = [...t.matchAll(/([\p{L}\p{M}\d]+(?:['’]\p{L}+)?)([^\p{L}\p{M}\d]*)/gu)].map(m => [m[1], m[2]]);
  for (let i = 0; i < w.length; i++) {
    const f = FAMILY.exec(w[i][0]); if (!f || (w[i + 1] && dead.has(words(w[i + 1][0])[0]))) continue; let k = i + 1, aside = /^\s*,/.test(w[i][1]), n = 0; if (/[;:.!?]/.test(w[i][1])) continue;
    if (aside) { let j = k; while (j < w.length && j < k + 9 && !/[,;:.!?]/.test(w[j][1])) j++; if (!/,/.test(w[j]?.[1] || '')) continue; k = j + 1; } // "Her daughter, now sixty, is a nurse"
    while (n < 5 && w[k] && !/^(is|are|has|have|lives?|works?)$/i.test(w[k][0]) && (BETWEEN.test(w[k][0]) || (upper(w[k][0][0]) && !/^\d/.test(w[k][0]))) && !/[;:.!?]/.test(w[k][1])) { k++; n++; }
    const v = w[k]?.[0] || ''; if (!/^(is|are|has|have|lives?|works?)$/.test(v)) continue; const rest = w.slice(k + 1).map(x => x[0]).join(' ');
    if ((/^(is|are)$/.test(v) && (ASLEEP.test(rest) || dead.has(words(rest)[0]))) || (/^ha/.test(v) && ENDED.test(rest)) || (/^live/.test(v) && /^on (in|through)\b/.test(rest))) continue;
    return /^(son|brother|husband|widower)/i.test(f[1]) ? 'M' : /^(daughter|sister|wi)/i.test(f[1]) ? 'F' : 'U';
  } return '';
}

// Takes the sentences about living people out of the stories of those who have died. Gives tell(id, words) and names(id, words).
// A full name is noticed anywhere. Close family is noticed by any one of their names. After such a sentence, the ones that follow go too, until they speak of someone who has died.
// known: more people who are only used to recognise names, such as those left out of the tree or taken out by hand, with the links they had.
export function storyKeeper(people, living, {now = new Date().getFullYear(), known = []} = {}) {
  if (list(known).length) { // the links of both lists count. Someone nobody has decided about is looked at with the rule above
    const all = new Map(); for (const p of [...people, ...known]) { const q = all.get(p.id), up = list(p.parents), wed = list(p.spouses); all.set(p.id, q ? {...q, parents: [...new Set([...q.parents, ...up])], spouses: [...q.spouses, ...wed.filter(s => !q.spouses.some(z => z.id === s.id))]} : {...p, parents: up, spouses: wed}); }
    const here = new Set(people.map(p => p.id)); people = [...all.values()]; if (people.some(p => !here.has(p.id) && !living.has(p.id))) living = new Set([...living, ...[...findLiving(people, {now})].filter(i => !here.has(i))]);
  }
  const pairs = new Set(), way = new RegExp('^' + WAYS + '$', 'i'); for (const p of people) for (const n of [p.name, ...list(p.x?.aka), text(p.x?.given) + ' ' + text(p.x?.surname)]) { const w = words(n); w.forEach((t, i) => { if (i && way.test(t)) for (const a of w.slice(0, i)) pairs.add(a + ' ' + t); }); }
  const full = new Set(people.flatMap(p => [p.name, ...list(p.x?.aka)]).map(n => words(n).join(' '))), some = new Set([...full].flatMap(n => n.split(' '))), folk = (s, all) => { const w = words(s); return all ? full.has(w.slice(1).join(' ')) : pairs.has(w.at(-2) + ' ' + w.at(-1)); }; folk.has = s => words(s).some(w => some.has(w)); const mend = s => scrub(s, false, folk), calls = callFinder(people, living, now);
  const speaks = nameFinder(people, living), by = new Map(people.map(p => [p.id, p])), kids = new Map(), mates = new Map(), put = (m, k, v) => { const a = m.get(k); a ? a.push(v) : m.set(k, [v]); }, memo = new Map(), line = now - YEARS;
  for (const p of people) { for (const q of p.parents) put(kids, q, p.id); for (const s of p.spouses) { put(mates, p.id, s.id); put(mates, s.id, p.id); } }
  function kin(id) { // the names of close family: up to three steps away, which takes in grandchildren, nieces and nephews
    if (memo.has(id)) return memo.get(id); const me = by.get(id), seen = new Set([id]), alive = new Map(), dead = new Set(words(me?.name)), whole = [], born = new Set(); let ring = [id];
    for (let step = 0; step < 3 && me; step++) { const next = []; for (const i of ring) for (const j of [...by.get(i).parents, ...(kids.get(i) || []), ...(mates.get(i) || [])]) if (!seen.has(j) && by.has(j)) { seen.add(j); next.push(j); } ring = next; }
    for (const i of seen) { const p = by.get(i); if (living.has(i)) continue; for (const w of words(p.name + ' ' + (p.x?.surname || ''))) dead.add(w); const b = yearSpan(p.birth); if (b) for (let y = Math.max(line, b.min - 3); y <= Math.min(now, b.max + 3); y++) born.add(y); }
    for (const i of seen) if (living.has(i)) for (const n of [by.get(i).name, ...list(by.get(i).x?.aka)]) { if (/\p{L}/u.test(n) && ![...n].some(c => /\p{L}/u.test(c) && cased(c)) && n.length > 1) whole.push(n); for (const w of words(n)) if (w.length > 1 && /\p{L}/u.test(w) && !dead.has(w) && !/^(jr|sr|dr|mr|mrs|ms|miss|unknown|living|private|ii|iii|iv|the|of|and|de|van|von|der)$/.test(w)) alive.set(w, (alive.get(w) || new Set()).add(by.get(i).sex)); }
    for (const i of seen) if (living.has(i)) for (const w of words([by.get(i).name, ...list(by.get(i).x?.aka)].join(' '))) dead.delete(w); const ends = yearSpan(me?.death)?.max ?? now, out = {alive, dead, whole, born, any: alive.size > 0 || whole.length > 0 || [...seen].some(i => living.has(i)), fresh: ends >= line, sex: me?.sex}; memo.set(id, out); return out;
  }
  // who is meant: the sexes of the living people named here, or null for nobody
  const hits = (k, s) => { if (k.whole.some(n => s.includes(n))) return new Set(['U']); if (!k.alive.size) return null; let out = null; for (const part of s.split(/(?<=[.!?])\s+/)) { const w = [...part.matchAll(/[\p{L}\p{M}\d'’]+/gu)].map(m => m[0]), small = SMALL(part); w.forEach((t, i) => { if (!small && !upper(t[0])) return; // a name in small letters counts when nothing in the sentence has a capital
      for (const n of words(t)) { const x = k.alive.get(n); if (!x || (MONTH.test(n) && (/^\d/.test(w[i - 1] || '') || /^\d/.test(w[i + 1] || '')))) continue; out ||= new Set(); for (const v of x) out.add(v); } }); } return out; };
  const names = (id, s) => speaks(s) || !!hits(kin(id), s), late = (k, s) => k.any && BIRTH.test(s) && (s.match(/(?<!\d)\d{4}(?!\d)/g) || []).some(y => +y >= line && +y <= now && !k.born.has(+y));
  const PRONOUN = /^\W*(he|she|they|his|her|hers|him|their|theirs|them)\b/i, ends = s => /[.!?:…]["”’')\]]*\s*$/.test(s);
  function tell(id, s) {
    s = String(s || ''); for (const w of list(by.get(id)?.x?.wedNotes)) if (living.has(w.id)) s = ('\n\n' + s + '\n\n').split('\n\n' + w.text + '\n\n').join('\n\n').trim(); // a note about a marriage is told only when both have died
    s = mend(s); if (!s || !living.size) return s; const k = kin(id), bits = s.split(/(\n+)/), parts = [], gaps = ['']; let cut = false, off = null, line_ = '';
    // some programs break a long line in two, so a line that stops in the middle of a sentence goes on in the next one
    bits.forEach((t, i) => { if (i & 1) return; if (i && bits[i - 1] === '\n' && !ends(line_) && (line_.length >= 40 || /^\p{Ll}/u.test(t))) parts[parts.length - 1].push('\n', t); else { if (i) gaps.push(bits[i - 1]); parts.push([t]); } line_ = t; });
    let out = '', gap = ''; parts.forEach((lines, n) => {
      const part = lines.join(''); if (gaps[n].length > gap.length) gap = gaps[n]; if (off && !PRONOUN.test(part)) off = null;
      const all = pieces(part); let kept = '', space = ''; all.forEach((t, i) => { if (i & 1) { space = t; return; } if (stays(t)) kept += (kept && space) + t; });
      if (kept.trim()) { out += (out && gap) + kept; gap = ''; }
    }); return cut ? out.trim() : s;
    function stays(t) {
      const h = hits(k, t); if (h || speaks(t) || (k.fresh && LEFT.test(t)) || late(k, t)) { off = h || new Set(['U']); cut = true; return false; }
      const of = k.fresh && k.any && toldNow(t, k.dead); if (of) { off = new Set([of]); cut = true; return false; } if (!off) return true;
      const he = /^(he|his|him)\b/i.test(t) ? 'M' : /^(she|her|hers)\b/i.test(t) ? 'F' : '', other = he && k.sex === he && !off.has('U') && !off.has(he); if (other || words(t).some(w => k.dead.has(w))) { off = null; return true; } cut = true; return false;
    }
  }
  return {tell, names, speaks, calls, scrub: mend, alive: living};
}

// A name with a birth year, a date or a place written into it, as people do to tell cousins apart. Only the name is kept.
const MON = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?', TAIL = [new RegExp('[\\s,;-]*(?:\\b(?:b|born|c|ca|circa|abt|about)\\b\\.?\\s*(?:(?:in|on|about)\\s+)?(?:' + MON + '\\s*)?)?(?!\\d+(?:st|nd|rd|th)\\b)\\d.*$', 'i'), /[\s,;-]+(?:born (?:in|at|on|near)|lives|living (?:in|at)|resides)\b.*$/i];
// Private remarks that some people write beside a name. Only inside brackets, or after a comma or a dash with a space on each side, at the end. Foster and Gay are names too, so those count only in small letters.
const REMARK = '(?:(?:was|is|now|legally|not|by|through|twin|triplet)[,\\s]+)*(?:adopt(?:ed|ee|ive|ion)\\b|given up\\b|placed for adoption|illegit|fostered\\b|foster[ -](?:child|son|daughter|care|kid)|half[ -]?(?:brother|sister|sibling)\\b|step[ -]?(?:child|son|daughter|brother|sister)\\b|divorced?\\b|separated\\b|annulled\\b|estranged\\b|disabled\\b|handicapped\\b|autis|epilep|illegitimate\\b|out of wedlock|(?:birth|biological|natural) (?:child|son|daughter|mother|father|parent)|donor|surroga|pregnant|in (?:prison|jail|care)\\b|ex-(?:wife|husband|partner))';
const REMARKS = [new RegExp('(?:\\s+[-–—]+\\s+|\\s*,\\s+)' + REMARK + '.*$', 'i'), /\s+[-–—]+\s+(?:foster|step|gay|lesbian|trans|ill|sick)$/g];
// In brackets only another name may stay: "(Bob)", "(née Hill)". Whatever else stands there is about the person
const JOINS = /^(de|del|della|di|da|das|dos|do|du|la|le|las|los|van|von|der|den|ter|ten|zu|of|y|e|i|al|el|bin|ibn|ben|bint|af|av)$/, BORN = /^(?:born|n[ée]e|geb\.?|geboren|formerly|later|now|or|aka|a\.k\.a\.|known as|called|mrs?\.?|dr\.?)\s+/i, NOTNAME = new RegExp('^(?:' + REMARK + '|(?:adopt\\p{L}*|twin|triplet|living|alive|private|confidential|deceased|died|dead|buried|in|from|by|of|not|no|never|was|is|has|had|with|lives?|resid\\p{L}*|single|married|unmarried|widow(?:ed|er)?|only|eldest|youngest|natural|ivf|hiv|aids|adhd|love child|cousin|mother|father|daughter|son|child|unknown)(?![\\p{L}\\p{M}]))', 'iu');
// Foster and Step are last names too, so alone in brackets they go only at the very end: "Anna (Foster) Hill" stays. Health and the like goes wherever it stands ("Born Deaf"), but not after "née"
const LONE = /^["“'‘]*(step|foster)["”'’]*$/i, MAIDEN = /^["“'‘]*(?:n[ée]e|geb\.?|geboren|mrs?\.?)\s/i, TENDER = /(?<!\p{L})(?:autis|epilep|schizo|alzheimer|diabet|suicid|bisexual|transgender|transsexual)\p{L}*|(?<!\p{L})(?:deaf|blind|bipolar|dementia|depression|cancer|syndrome|disease|disorder|disability|lesbian|queer|affair|rape|bastard|addict|alcoholic)(?!\p{L})|\p{L}['’]s(?!\p{L})/iu;
const nameish = t => { if (!MAIDEN.test(t.trim()) && TENDER.test(t)) return false; t = t.trim().replace(/^["“'‘]+|["”'’]+$/g, '').replace(BORN, ''); const w = t.split(/\s+/).filter(Boolean), big = w.filter(x => !JOINS.test(x)); return big.length > 0 && big.length < 4 && !NOTNAME.test(t) && !JOINS.test(w.at(-1)) && big.every(x => upper(x[0]) && /^\p{L}[\p{L}\p{M}.'’"“”-]*$/u.test(x)); };
const brackets = s => { for (let was; was !== s;) { was = s; s = s.replace(/\s*[([（]([^()[\]（）]*)(?:[)\]）]|$)/g, (m, t, at, all) => nameish(t) && !(LONE.test(t.trim()) && !/\p{L}/u.test(all.slice(at + m.length))) ? m : /\p{L}/u.test(all[at + m.length] || '') ? ' ' : ''); } return s.replace(/\s*[([（][^()[\]（）]*(?:[([（][^()[\]（）]*[)\]）][^()[\]（）]*)+[)\]）]/g, ''); };
// The plainest of these remarks are also known with nothing around them: "Maren Moss adopted", "Adopted Maren Moss"
const CLEAR = '["“”*]*(?:(?:was|is|now|legally|not|by|through)\\s+)*(?:adopt(?:ed|[ée]e?|ion|ive)|illegitimate|illegit\\.?|given up(?: for adoption)?|divorced|estranged|half[ -]?(?:brother|sister|sibling)|step[ -]?(?:child|son|daughter|brother|sister)|foster[ -](?:child|son|daughter))(?!\\p{L})["“”*]*', LEAD = new RegExp('^\\s*' + CLEAR + '(?:\\s+(?:child|son|daughter|twin|baby)(?!\\p{L}))?[\\s,:–-]*', 'iu'), LAST = new RegExp('^(.*?\\p{L}\\p{M}*[.,]?)\\s+' + CLEAR + '(.*)$', 'iu');
const unsaid = s => s.replace(LEAD, '').replace(LAST, (m, a, b) => !/\s/.test(a.trim()) && /^\s+\p{Lu}/u.test(b) ? a + b : a); // "Maren adopted Moss" keeps the last name
export const plainName = s => { s = brackets(text(s).slice(0, 400)); for (const r of REMARKS) s = s.replace(r, ''); s = unsaid(s); for (const r of TAIL) s = s.replace(r, ''); return s.trim(); };
// "Thornquist, Maren" and "THORNQUIST Maren" have the last name first. Gives {name, given, surname, familyFirst}, or null for any other name.
export const isSuffix = s => /^(jr|sr|junior|senior|esq|m\.?d|ph\.?d|\d+(st|nd|rd|th))(?![\p{L}\p{M}])/iu.test(s) || /^[IVX]+(?![\p{L}\p{M}])/u.test(s); // Văn, Iván and Xi are names, not numbers
export function lastFirst(s) {
  const c = /^((?:(?:van|von|der|den|de|del|della|di|da|la|le|ter|ten)\s+)*[^\s,]+)\s*,\s*([^,]+?)(?:\s*,\s*([^,]+))?$/i.exec(s); if (c) return isSuffix(c[2]) || (c[3] && !isSuffix(c[3])) || c[2].split(/\s+/).length > 4 || !c[2].split(/\s+/).every(w => upper(w[0]) && /\p{L}/u.test(w[0])) || /^(prince|princess|king|queen|duke|duchess|count|countess|earl|lord|lady|baron|baroness|sir|dr|rev)\b/i.test(c[2]) ? null : {name: [c[2], c[1], c[3]].filter(Boolean).join(' '), given: c[2], surname: c[1]};
  const w = /^(\p{Lu}[\p{Lu}'’-]{2,})\s+(.*\p{Ll}.*)$/u.exec(s); return w && !isSuffix(w[2]) ? {name: s, given: w[2], surname: w[1], familyFirst: true} : null;
}
const firstOf = p => {
  if (LEAD.test(text(p.name)) && !/\s/.test(plainName(p.name))) return 'Living'; const bare = s => plainName(s).replace(/^((dr|mr|mrs|ms|miss|rev|sir|dame|prof|capt)\.?\s+)+/i, '').trim(); let g = bare(p.x?.given); if (g) return p.familyFirst ? g : g.split(/\s+/)[0].replace(/[,;]+$/, '') || 'Living'; if (text(p.x?.given).trim()) return 'Living'; // only a remark or a title stood there
  const n = bare(p.name), l = lastFirst(n), c = n.split(/\s*,\s*/), w = n.split(/\s+/); if (l) return l.given.split(/\s+/)[0]; if (p.familyFirst && w.length > 1) return w.slice(1).join(' ');
  return c[1] && !isSuffix(c[1]) && /\s/.test(c[0]) ? 'Living' : w[0].replace(/[,;]+$/, '') || 'Living'; // "Moss Hill, Maren": which one is the first name is not sure, so neither is shown
};
// What stands after the last name in a family file stays when it is a suffix or one more name: "Maren /Moss/ Jr", not "Maren /Moss/ lives with Bo"
const tailed = p => { const n = text(p.name), front = p.familyFirst || !p.x?.given || !p.x?.surname ? '' : p.x.given + ' ' + p.x.surname, tail = front && n.startsWith(front + ' ') ? brackets(n.slice(front.length)) : ''; if (!tail) return n; const w = tail.match(/[([（][^)\]）]*[)\]）]|[^\s]+/g) || [], end = w.findIndex(t => !/^([([（]|[,.;]+$)/.test(t) && !isSuffix(t) && !JOINS.test(t) && !(upper(t.replace(/^[^\p{L}]+/u, '')[0] || 'a'))); return front + w.slice(0, end < 0 ? w.length : end).map(t => ' ' + t).join('').replace(/[\s,;–-]+$/, ''); };
export const livingName = (p, mode) => mode === 'living' ? 'Living' : plainName(scrub(mode === 'first' ? firstOf(p) : tailed(p))) || 'Living';

const only = (o, keys) => Object.fromEntries(keys.filter(k => o?.[k] != null && o[k] !== '').map(k => [k, o[k]])), strings = (o, keys) => Object.fromEntries(Object.entries(only(o, keys)).map(([k, v]) => [k, text(v)]).filter(e => e[1]));
const picks = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, sound = v => Array.isArray(v) && /^data:audio\//.test(v[0]) && Number.isFinite(v[1]);

export const PLAIN_ID = /^((p|new-|living-)\d+|added-[a-z0-9]{12,})$/; // these say nothing about anybody. Older added ids have a name in them
// What became of people whom visitors added: {hash of the added id: id in this file, or '' when taken out}
export const settledIn = (v, has, to = i => i) => Object.fromEntries(Object.entries(picks(v)).filter(([k, i]) => /^[a-z0-9]{1,64}$/.test(k) && typeof i === 'string').map(([k, i]) => [k, has(i) ? to(i) : '']));
// How a child came to these parents, where the file says it was a step, foster or guardian home
export const viaIn = (p, ok) => { const v = Object.fromEntries(list(p.parents).map(i => [i, picks(p.via)[i]]).filter(([i, k]) => KINDS.includes(k) && ok(i))); return Object.keys(v).length ? {via: v} : {}; };
const recent = (p, date, now) => { const y = yearSpan(date), d = yearSpan(p.death), b = yearSpan(p.birth); return y && y.max < Infinity ? y.max >= now - YEARS : !(d && d.max < now - YEARS) && !(b && b.max < now - 2 * YEARS); };
const others = (p, by) => { // the parents who are not shown, by the kind of link. That somebody was adopted is never said
  const l = list(p.x?.other).map(i => by.get(i)).filter(Boolean).slice(0, 4), of = p.x?.otherKind || {}, say = [['', 'parent'], ['step', 'step-parent'], ['foster', 'foster parent'], ['guardian', 'guardian']];
  return say.map(([k, w]) => [l.filter(o => (KINDS.includes(of[o.id]) ? of[o.id] : '') === k).map(o => o.name), w]).filter(([n]) => n.length).map(([n, w]) => 'The records also name ' + n.join(' and ') + ' as ' + (n.length > 1 ? w + 's.' : 'a ' + w + '.'));
};

// Makes the tree that may leave the maker. It writes only the fields listed here, so nothing else from the file can slip through.
// raw: {config, people, photos, story, journeys, book, voice}. notes: true puts the notes in as stories, or a function that says yes or no for each person.
// known: the wider family, used only to recognise the names of living people. Nobody in it is written.
// Gives {raw, left: photos left out, captions: how many had words about the living taken out, swept: how many had an address or a number taken out from under them, reads: how those words read now, pages: numbers of the book pages that name somebody living, words: ids whose story lost sentences,
// cut: ids whose story was too long, tidy: ids whose story had an address or a number taken out, gift: the first words may name somebody living, named: the family's own words may still name them, renamed: {old id: new id}, titles: which of title, family and bookTitle name somebody living}
export function protect(raw, {living, mode = 'names', notes = false, keepPhotos = false, known = [], now = new Date().getFullYear()} = {}) {
  const people = raw.people || [], {tell, names, speaks, calls, scrub: mend, alive} = storyKeeper(people, living, {now, known}), lost = [], cut = [], tidy = [], ids = new Map(), used = new Set(people.map(p => p.id)), pics = new Set();
  // ids are sometimes made from names and years, so living people get a new plain one. It is random and never given out again: what somebody added beside it must not turn up beside a stranger
  for (const p of people) if (living.has(p.id) && !PLAIN_ID.test(p.id)) { let id; do id = personId('living-'); while (used.has(id)); used.add(id); ids.set(p.id, id); }
  const to = i => ids.get(i) || i, by = new Map(people.map(p => [p.id, p])), about = (who, s) => speaks(s) || ((mode !== 'names' || /\d/.test(s)) && who.some(i => names(i, s)));
  // a photo stays out for everyone living who is named in it, also for those who were taken out of the tree or are missing in a newer file. A name nobody knows any more counts as living
  const wider = new Set([...by.keys(), ...known.map(p => p.id)]), shy = i => by.has(i) ? living.has(i) : alive.has(i) || !wider.has(i);
  // with "first names" or "no names", a first name alone says too much as well: beside a number, or anywhere
  const over = s => mode !== 'names' && (speaks(s) || ((mode === 'living' || /\d/.test(s)) && calls(s) === 'sure'));
  const c = picks(raw.config), d = picks(c.dedication), ded = strings(d, ['to', 'line', 'photo']), out = {v: 1, config: {...strings(c, ['title', 'family', 'bookTitle', 'id', 'shows']), ...(c.made === 1 && {made: 1}), ...(c.settled && {settled: settledIn(c.settled, i => by.has(i), to)}), ...(Object.keys(ded).length && {dedication: ded}), heart: list(c.heart).map(to)}, people: people.map(p => {
    const place = (s, date) => recent(p, date, now) ? noHouse(s) : scrub(s, true), links = {parents: p.parents.map(to), spouses: p.spouses.map(s => living.has(p.id) || living.has(s.id) ? {id: to(s.id)} : {id: s.id, ...(s.married && {married: s.married}), ...(s.place && {place: place(s.place, s.married)}), ...(s.ended === true && {ended: true}), ...(typeof s.wed === 'boolean' && {wed: s.wed})})};
    const first = p.familyFirst === true && p.x?.surname !== ''; // a name typed anew has lost its last name, so nobody knows its order
    if (living.has(p.id)) return {...BLANK, id: to(p.id), name: livingName(p, mode), sex: p.sex, ...links, ...(mode === 'names' && first && {familyFirst: true}), living: true};
    const extra = list(p.x?.other).some(i => living.has(i)) ? [] : others(p, by), noted = !!p.x?.note && !!(typeof notes === 'function' ? notes(p.id) : notes);
    const kept = s => names(p.id, s) ? '' : mend(s), own = tell(p.id, p.bio), note = noted ? tell(p.id, p.x.note) : '', facts = [...(p.x?.facts || []).map(kept), ...extra].filter(Boolean).join(' '), whole = [own, facts, note].filter(Boolean).join('\n\n'), bio = shorten(whole);
    if (own !== mend(p.bio) || (noted && note !== mend(p.x.note))) lost.push(p.id); if (mend(p.bio) !== text(p.bio) || (noted && mend(p.x.note) !== p.x.note)) tidy.push(p.id); if (bio !== whole || (noted && p.x.long)) cut.push(p.id);
    return {...BLANK, id: p.id, name: scrub(p.name, true), sex: p.sex, birth: scrub(p.birth, true), birthPlace: place(p.birthPlace, p.birth), death: saysAlive(p.death) || saysNothing(p.death) ? '' : scrub(p.death, true), deathPlace: place(p.deathPlace, p.death), burial: place(p.burial, p.death), ...links, ...viaIn(p, i => !living.has(i) && by.has(i)), ...(first && {familyFirst: true}), ...(p.loved && {loved: true}), ...(p.order != null && {order: p.order}), bio, confidence: p.confidence || 'high',
      sources: (p.sources || []).filter(s => !names(p.id, s.title || '') && !names(p.id, decode(s.url))).map(s => ({title: scrub(s.title), url: /^https?:\/\//.test(s.url || '') && !/@/.test(decode(s.url)) ? s.url : ''})).filter(s => s.title || s.url), conflicts: (p.conflicts || []).map(c => kept(String(c))).filter(Boolean)};
  })};
  let left = 0, captions = 0, swept = 0; const reads = [], face = Object.entries(raw.photos?.portraits || {}).filter(([i]) => by.has(i) && !living.has(i)), gallery = list(raw.photos?.gallery).filter(g => { const bad = !keepPhotos && list(g.people).some(shy); left += bad; return !bad; }).map(g => {
    const who = list(g.people).filter(i => by.has(i)), gone = list(g.people).filter(i => !by.has(i) && alive.has(i)), hush = t => about([...who, ...gone], t) || over(t) || (gone.length > 0 && !!calls(t, gone)), words_ = strings(g, ['caption', 'short']); let less = false, clear = false; for (const k of Object.keys(words_)) { const safe = mend(words_[k]), all = cutUp(safe); clear ||= safe !== words_[k]; const kept = all.filter(t => !hush(t)); less ||= kept.length < all.length; words_[k] = kept.join(' ').trim(); } captions += less; swept += clear; if (clear) reads.push(words_.caption || words_.short || ''); pics.add(g.id);
    return {...strings(g, ['id', 'src', 'kind']), ...only({w: +g.w || 0, h: +g.h || 0}, ['w', 'h']), caption: '', ...words_, people: who.filter(i => !living.has(i))}; });
  left += Object.keys(raw.photos?.portraits || {}).filter(i => living.has(i)).length; if (face.length || gallery.length) out.photos = {portraits: Object.fromEntries(face), gallery};
  // The book is the family's own words, so nothing is cut from it. The maker says which pages to read again.
  const pages = []; let page = 0; if (raw.book?.length) out.book = raw.book.map(b => { const c = {...strings(b, ['kind', 'title', 'year', 'photo', 'photo2', 'caption', 'quote', 'quote2', 'text', 'after', 'source']), ...(b.capsule === true && {capsule: true})}; for (const k of ['photo', 'photo2']) if (c[k] && !pics.has(c[k])) delete c[k]; if (!b.kind) page++; if (['title', 'caption', 'quote', 'quote2', 'text', 'after', 'source'].some(k => c[k] && (speaks(c[k]) || (mode !== 'names' && calls(c[k]) === 'sure'))) && !b.kind) pages.push(page); return c; });
  if (raw.story?.chapters) {
    const mute = new Set(), say = about, each = (o, make) => Object.fromEntries(Object.entries(picks(o)).map(([k, v]) => [k, make(v)])), idsIn = v => list(v).filter(i => by.has(i)).map(to);
    const quote = q => q && typeof q === 'object' && text(q.text) ? {...strings(q, ['text', 'by']), ...(Number.isFinite(q.after) && {after: q.after})} : null;
    out.story = {chapters: list(raw.story.chapters).filter(c => c && typeof c === 'object').map(c => {
      const who = list(c.focus).filter(i => by.has(i)), told = q => q && !say(who, q.text) && !say(who, q.by || '') ? q : null; if (say(who, text(c.title))) return null;
      const all = list(c.lines).map(text), lines = all.filter(l => l && !say(who, l)), same = lines.length === all.length, q = quote(c.quote), qs = list(c.quotes).map(quote).filter(Boolean), okQ = told(q), okQs = qs.map(told).filter(Boolean); if (!same || (q && !okQ) || okQs.length !== qs.length) mute.add(text(c.id));
      return {...strings(c, ['id', 'title', 'shot', 'journey', 'kind']), ...only({year: Number.isFinite(+c.year) && c.year != null ? +c.year : null, yearEnd: Number.isFinite(+c.yearEnd) && c.yearEnd != null ? +c.yearEnd : null, from: Number.isFinite(c.from) ? c.from : null}, ['year', 'yearEnd', 'from']), ...(typeof c.when === 'string' && !say(who, c.when) && {when: c.when}), lines, focus: who.map(to), ...(c.big === true && {big: true}),
        ...(typeof c.mood === 'string' && {mood: c.mood}), ...(c.mood && typeof c.mood === 'object' && same && {mood: each(c.mood, text)}), ...(c.photos && {photos: list(c.photos).filter(i => pics.has(i))}), ...(okQ && {quote: okQ}), ...(okQs.length && {quotes: okQs}), ...Object.fromEntries(['near', 'way', 'ring'].filter(k => Array.isArray(c[k])).map(k => [k, idsIn(c[k])])), ...(Array.isArray(c.dark) && {dark: c.dark.map(idsIn)}),
        ...(same && {...(c.acts && {acts: each(c.acts, text)}), ...(c.see && {see: each(c.see, idsIn)}), ...(c.hold && {hold: each(c.hold, v => +v || 0)}), ...(c.linger && {linger: each(c.linger, v => +v || 0)})})}; // these count the lines, so they go when a line goes
    }).filter(c => c?.lines.length)};
    if (!out.story.chapters.length) delete out.story; const has = (out.story?.chapters || []).map(c => c.id).filter(i => i && !mute.has(i)); if (raw.voice) out.voice = Object.fromEntries(Object.entries(picks(raw.voice)).filter(([k, v]) => sound(v) && has.some(i => k.startsWith(i + '-') && /^(\d+|q\d*)$/.test(k.slice(i.length + 1)))));
  }
  if (raw.journeys) {
    const kept = list(raw.journeys.journeys).filter(j => j && typeof j === 'object').map(j => { const who = list(j.who).filter(i => by.has(i)), go = who.filter(i => !living.has(i)), says = s => speaks(s) || who.some(i => names(i, s)); if ((who.length && !go.length) || says(text(j.title)) || says(text(j.line))) return null; const note = text(j.note);
      return {...strings(j, ['id', 'title', 'mode', 'line']), ...only(j, ['year', 'yearEnd', 'certain', 'loose']), ...(note && !says(note) && {note}), who: go, path: list(j.path).map(text), ...(j.by && {by: Object.fromEntries(Object.entries(picks(j.by)).map(([k, v]) => [k, text(v)]))}), ...(typeof j.route === 'string' && {route: j.route}), sources: list(j.sources).filter(s => s && !says(text(s.title)) && !says(decode(text(s.url)))).map(s => ({title: scrub(text(s.title)), url: /^https?:\/\//.test(s.url || '') ? s.url : ''})).filter(s => s.title || s.url)}; }).filter(Boolean);
    const P = picks(raw.journeys.places), places = Object.fromEntries([...new Set(kept.flatMap(j => j.path))].filter(k => Object.hasOwn(P, k) && P[k]).map(k => [k, {...only({lat: +P[k].lat, lon: +P[k].lon}, ['lat', 'lon']), ...strings(P[k], ['name']), ...(P[k].via && {via: P[k].via === true ? true : text(P[k].via)})}]));
    out.journeys = {places, journeys: kept, births: list(raw.journeys.births).filter(b => b && by.has(b.id) && !living.has(b.id)).map(b => ({...strings(b, ['id', 'place']), ...only(b, ['lat', 'lon'])}))};
  }
  // may the family's own words still say who somebody living is? Then the maker does not promise that they do not
  const ours = mode === 'names' ? [] : [out.config.title, out.config.family, out.config.bookTitle, ded.to, ded.line, ...(out.photos?.gallery || []).flatMap(g => [g.caption, g.short]), ...(out.book || []).flatMap(b => Object.values(b)), ...(out.story?.chapters || []).flatMap(c => [c.title, c.when, ...c.lines, ...[c.quote, ...list(c.quotes)].flatMap(q => q ? [q.text, q.by] : [])]), ...(out.journeys?.journeys || []).flatMap(j => [j.title, j.line, j.note])].filter(s => typeof s === 'string' && !s.startsWith('data:'));
  return {raw: out, left, captions, swept, reads, pages, words: lost, cut, tidy, gift: over(ded.to || '') || over(ded.line || ''), named: pages.length > 0 || ours.some(s => speaks(s) || calls(s)) || (mode !== 'names' && out.people.some(p => p.bio && calls(p.bio) === 'sure')), renamed: Object.fromEntries(ids), titles: ['title', 'family', 'bookTitle'].filter(k => out.config[k] && (speaks(out.config[k]) || over(out.config[k])))};
}
// The last guard, for a tree that did not come through the maker: written by hand, or sent to a website. It takes any shape of data and never throws.
// The page (src/tree.js) and scripts/build.mjs use it, and a website that keeps trees should run it before it saves or sends one.
// living: true or false, as written in the file, is believed. Anyone without it is looked at with the rule above. Everything else in the file is kept as it is.
// Gives {raw: a new tree, living: a Set of ids, blanked: [names of people who had something private taken out], photos: how many were left out}
export function guard(raw, {now} = {}) {
  raw = picks(raw); const real = new Date().getFullYear(), people = list(raw.people).filter(p => p && typeof p === 'object' && !Array.isArray(p)), id = v => text(v), who = v => list(v).map(id).filter(Boolean);
  const living = findLiving(people.map(p => ({id: id(p.id), birth: text(p.birth), death: text(p.death), burial: text(p.burial), parents: who(p.parents), spouses: list(p.spouses).filter(s => s && typeof s === 'object').map(s => ({id: id(s.id), married: text(s.married)})), living: p.living, loved: p.loved === true})), {now: Number.isInteger(now) && now > 1000 ? Math.min(now, real) : real, trust: true});
  const L = i => living.has(id(i)), blanked = [], secret = p => ['birth', 'birthPlace', 'death', 'deathPlace', 'burial', 'bio', 'loved', 'x', 'via'].some(k => p[k]) || list(p.sources).length || list(p.conflicts).length || list(p.spouses).some(s => s?.married || s?.place || s?.ended !== undefined || s?.wed !== undefined) || plainName(p.name) !== text(p.name).trim();
  const out = {...raw, people: people.map(p => { if (!L(p.id)) { const {via, ...q} = p; return {...q, ...viaIn(p, i => !L(i)), living: false, spouses: list(p.spouses).filter(s => s && typeof s === 'object').map(s => L(s.id) ? {id: s.id} : s)}; } if (secret(p)) blanked.push(plainName(p.name) || 'Living');
    return {id: p.id, name: text(p.name).trim() ? plainName(p.name) || 'Living' : '', sex: p.sex, parents: list(p.parents), spouses: list(p.spouses).filter(s => s && typeof s === 'object').map(s => ({id: s.id})), living: true, ...(p.familyFirst === true && {familyFirst: true}), ...(Number.isFinite(p.order) && {order: p.order})}; })};
  let photos = 0; if (raw.photos && living.size) { const g = list(raw.photos.gallery), keep = g.filter(x => !who(x?.people).some(L)), faces = Object.entries(picks(raw.photos.portraits)), shown = faces.filter(([i]) => !L(i)); photos = g.length - keep.length + faces.length - shown.length; out.photos = {...raw.photos, portraits: Object.fromEntries(shown), gallery: keep}; }
  const J = raw.journeys; if (J && typeof J === 'object' && living.size) out.journeys = {...J, ...(J.births && {births: list(J.births).filter(b => b && !L(b.id))}), ...(J.journeys && {journeys: list(J.journeys).filter(j => j && !(who(j.who).length && who(j.who).every(L))).map(j => Array.isArray(j.who) ? {...j, who: j.who.filter(i => !L(i))} : j)})};
  return {raw: out, living, blanked, photos};
}
const decode = u => { try { return decodeURIComponent(u || ''); } catch { return u || ''; } };
