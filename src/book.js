// The dedication, the family book, and the time capsule. Every word and picture in them comes from the family's own data.
import {TREE as DATA, CONFIG, NOW} from './tree.js';
import {everyone, BY_ID} from './data.js';
import * as store from './ui/store.js';
import {canPaint} from './maker/picture.js';
import {family, forgets} from './family/state.js';

const str = v => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';
const inPage = s => typeof s === 'string' && /^data:image\//i.test(s); // pictures live inside the page, so nothing is ever fetched
const pic = new Map(DATA.photos.gallery.filter(g => g && inPage(g.src)).map(g => [g.id, g]));
// a picture may be named by its gallery id, by the id of a person with a portrait, or given whole
const picture = ref => typeof ref !== 'string' || !ref ? null : pic.get(ref) || (inPage(ref) ? {src: ref} : inPage(DATA.photos.portraits[ref]) ? {src: DATA.photos.portraits[ref], caption: BY_ID.get(ref)?.name} : null);
const BOOK_NAME = str(CONFIG.bookTitle) || 'Our family book';
const BOOK = (Array.isArray(DATA.book) ? DATA.book : []).filter(p => p && typeof p === 'object').map(p => ({kind: ['title', 'end'].includes(p.kind) ? p.kind : '', title: str(p.title), year: str(p.year), quote: str(p.quote).replace(/^["“]|["”]$/g, ''), quote2: str(p.quote2).replace(/^["“]|["”]$/g, ''), text: str(p.text), after: str(p.after), source: str(p.source), caption: str(p.caption), capsule: !!p.capsule, pics: [picture(p.photo), picture(p.photo2)].filter(Boolean)})).filter(p => p.kind || p.title || p.year || p.quote || p.text || p.after || p.pics.length);
export const HAS_BOOK = BOOK.some(p => !p.kind || p.text || p.quote || p.pics.length);
// a family only has to write the pages in between
if (HAS_BOOK && BOOK[0].kind !== 'title') BOOK.unshift({kind: 'title', title: BOOK_NAME, year: '', quote: '', quote2: '', text: '', after: '', source: '', caption: '', pics: []});
if (HAS_BOOK && BOOK.at(-1).kind !== 'end') BOOK.push({kind: 'end', title: 'The next page is yours', text: 'Every family book stops where the next person picks up the pen.', year: '', quote: '', quote2: '', after: '', source: '', caption: '', pics: []});
const h = (t, a, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a || {})) if (v != null && v !== false) n.startsWith('on') ? e.addEventListener(n.slice(2), v) : e.setAttribute(n, v === true ? '' : v); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
const CSS = `
.lb{position:fixed;inset:0;z-index:60;color:#f3e6cc;font-family:'Atkinson Hyperlegible',sans-serif;font-size:20px;line-height:1.5}
.lb *{box-sizing:border-box}.lb h2,.lb blockquote{font-family:'IM Fell English',serif;font-weight:400;margin:0}
.lb button{font:inherit;color:inherit;min-height:52px;padding:10px 24px;border-radius:9px;border:1px solid #c9a56a88;background:linear-gradient(#2a1c10,#1a1109);box-shadow:inset 0 1px #ffe2ac1c,0 3px 10px #0007;cursor:pointer;transition:background-color .2s,filter .2s,transform .2s}
.lb button:hover{filter:brightness(1.25)}.lb button:active{transform:translateY(1px)}.lb button:focus-visible,.lb textarea:focus-visible,.lb input:focus-visible{outline:3px solid #ffd58a;outline-offset:3px}
.lb .lb-gold{background:linear-gradient(#f3ca83,#dca755);color:#1c1307;border-color:#f6d79c;box-shadow:inset 0 1px #fff3,0 3px 12px #0007}.lb .lb-gold:hover{filter:brightness(1.07)}
@keyframes lbUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes lbIn{from{opacity:0}}
@keyframes lbWipe{from{-webkit-mask-position:100% 0;mask-position:100% 0}to{-webkit-mask-position:0 0;mask-position:0 0}}
.lb-wipe{-webkit-mask:linear-gradient(100deg,#000 0 38%,#0000 62%) 100% 0/270% 100% no-repeat;mask:linear-gradient(100deg,#000 0 38%,#0000 62%) 100% 0/270% 100% no-repeat}

.lb-ded{--w:calc(min(48vw,34vh)*(.4 + .6*var(--k,1)));background:#050708;display:grid;place-content:center;justify-items:center;text-align:center;padding:30px;cursor:pointer;outline:none;overflow:hidden;transition:opacity 1.1s .75s ease-in-out}
.lb-ded canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.lb-ded img{width:var(--w);aspect-ratio:4/5;margin:calc(var(--w)*.19) 0;object-fit:cover;object-position:50% 30%;border-radius:50%;opacity:0;animation:lbLit 3.4s .5s cubic-bezier(.4,0,.3,1) forwards;transition:opacity .7s}
@keyframes lbLit{to{opacity:1}}
.lb-ded h2,.lb-ded p{max-width:min(92vw,1500px);overflow-wrap:anywhere}
.lb-ded h2{position:relative;font-size:calc(clamp(35px,min(5.3vw,9.4vh),104px)*var(--k,1));line-height:1.15;padding:.05em .12em .14em;margin-top:clamp(8px,2.2vh,30px);text-wrap:balance;color:#fbeed3;animation:lbWipe 3s 2s cubic-bezier(.35,0,.35,1) forwards;transition:opacity .6s}
.lb-ded p{position:relative;font:italic 400 calc(clamp(24px,min(2.5vw,4.5vh),50px)*var(--k,1))/1.3 'IM Fell English',serif;text-wrap:balance;margin:.15em 0 0;padding:0 .2em .1em;color:#ecd3a0;opacity:0;animation:lbUp 2.2s 3.6s cubic-bezier(.2,.6,.2,1) forwards;transition:opacity .5s}
.lb-ded.lb-off{opacity:0;pointer-events:none}.lb-ded.lb-off>h2{opacity:0}.lb-ded.lb-off>img,.lb-ded.lb-off>p{animation:lbGone .7s forwards}@keyframes lbGone{to{opacity:0}}
.lb-nogl img{box-shadow:0 0 0 3px #3a2410,0 0 0 6px #ffe2a0,0 0 0 15px #a8742c,0 0 0 18px #f3ca83,0 0 0 20px #5b3a14,0 0 120px #ffb45a66}

.lb-bk{background:#0d0805 var(--lb-desk,radial-gradient(ellipse at 50% 30%,#2a1a0f,#080504 75%)) 50% 50%/cover;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;padding:14px;overflow:hidden;perspective:1800px;animation:lbIn .7s}
.lb-out{pointer-events:none;opacity:0;transition:opacity .45s}
.lb-stage{--b:2.3cqh;perspective:3400px;perspective-origin:50% 42%;width:min(1640px,94vw,calc((100vh - 116px)*1.5));aspect-ratio:3/2;position:relative;container-type:size;transition:opacity .5s}
.lb-stage.lb-wait{opacity:0}
.lb-cv{position:absolute;top:0;bottom:0;width:50cqw;background:#3a1510 var(--lb-lea,none);box-shadow:0 2cqh 5cqh #000b,0 .6cqh 1.2cqh #0009}
.lb-cv::before{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 1px 1px #ffc9914d,inset 0 -2px 3px #0009}
.lb-cv::after{content:'';position:absolute;inset:.62cqh;border:1px solid #d9a85a;opacity:.62;border-radius:.6cqh}
.lb-cv.lb-cl{left:0;border-radius:1.3cqh 0 0 1.3cqh}.lb-cv.lb-cl::after{right:0;border-right:0;border-radius:.6cqh 0 0 .6cqh}.lb-cv.lb-cr{right:0;border-radius:0 1.3cqh 1.3cqh 0}.lb-cv.lb-cr::after{left:0;border-left:0;border-radius:0 .6cqh .6cqh 0}
.lb-edge{position:absolute;top:calc(var(--b) + 1px);bottom:calc(var(--b) - 4px);width:calc(50cqw - var(--b) + var(--t));background:#d9c49a var(--lb-edge,none) 0 0/64px 100%;box-shadow:0 2px 6px #0009}
.lb-edge::after{content:'';position:absolute;left:0;right:0;bottom:0;height:4px;border-radius:0 0 4px 4px;background:linear-gradient(#a98c5c 0 1px,#dcc79c 1px 2px,#b89b69 2px 3px,#cdb586 3px)}.lb-inside .lb-edge.lb-el{right:0}
.lb-edge.lb-el{right:50cqw;border-radius:3px 0 0 4px}.lb-edge.lb-er{left:50cqw;border-radius:0 3px 4px 0}
.lb-half{position:absolute;top:var(--b);bottom:var(--b);width:calc(50cqw - var(--b));background:#f3e8cf;background-size:100% 100%;color:#26180b;overflow:hidden;display:flex;flex-direction:column;justify-content:center}
.lb-l{left:var(--b);border-radius:4px 0 0 4px;background-image:var(--lb-pl,none);padding:4cqh 6cqh 4cqh 5cqh}.lb-r{right:var(--b);border-radius:0 4px 4px 0;background-image:var(--lb-pr,none);padding:4cqh 5cqh 4cqh 7.4cqh}
.lb-rib{position:absolute;z-index:2;left:50cqw;top:0;height:calc(100% + 13px);width:7cqh;pointer-events:none;overflow:visible;filter:drop-shadow(2px 2px 2px #2a120899)}
.lb-cast{position:absolute;z-index:2;top:var(--b);bottom:var(--b);width:calc(50cqw - var(--b));overflow:hidden;pointer-events:none}.lb-cast i{position:absolute;inset:0;opacity:0;will-change:transform,opacity;background:linear-gradient(var(--d),#1d0d03 0 62%,#1d0d03c4 74%,#1d0d0355 87%,#1d0d0318 95%,#1d0d0300)}
.lb-cast.lb-kr{right:var(--b);--d:90deg}.lb-cast.lb-kr i{transform-origin:0 50%}.lb-cast.lb-kl{left:var(--b);--d:270deg}.lb-cast.lb-kl i{transform-origin:100% 50%}
.lb-leaf{position:absolute;top:var(--b);bottom:var(--b);left:50cqw;width:0;transform-style:preserve-3d;z-index:3;pointer-events:none}
.lb-st{position:absolute;top:0;bottom:0;left:0;transform-origin:0 50%;transform-style:preserve-3d;will-change:transform}
.lb-fc{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}.lb-fc.lb-bf{transform:rotateY(180deg)}
@supports (-moz-appearance:none){.lb-fc{transform:scaleX(1.02)}.lb-fc.lb-bf{transform:rotateY(180deg) scaleX(1.02)}} /* Firefox softens the edges of the strips, and the dark showed between them */
.lb-fc>.lb-half{top:0;bottom:0;right:auto}.lb-fc>i{position:absolute;inset:0;opacity:0;will-change:opacity}.lb-fc>i:nth-of-type(1){background:linear-gradient(90deg,#241003,#24100300)}.lb-fc>i:nth-of-type(2){background:linear-gradient(270deg,#241003,#24100300)}
.lb-board{position:absolute;top:0;bottom:0;left:50cqw;width:50cqw;z-index:4;transform-style:preserve-3d;transform-origin:0 50%;will-change:transform}.lb-board>div{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.lb-front{border-radius:0 1.3cqh 1.3cqh 0;background:#3a1510 var(--lb-cov,none) 0 0/100% 100%;box-shadow:0 2cqh 5cqh #000b,0 .6cqh 1.2cqh #0009}.lb-inside{transform:rotateY(180deg)}
.lb-shut>.lb-cl,.lb-shut>.lb-el,.lb-shut>.lb-l,.lb-shut>.lb-rib{visibility:hidden}

.lb-ph{align-items:center;gap:2.6cqh}
.lb-pt{position:relative;flex:none;aspect-ratio:var(--r);width:min(100%,var(--mw),calc(var(--mh)*var(--r)));--mh:71cqh;--c:clamp(26px,5.6cqh,60px);transform:rotate(-1.3deg);filter:drop-shadow(0 1px 1px #3a240a88) drop-shadow(0 .9cqh 1.3cqh #3a240a66)}
.lb-own{width:100%;padding:0 6cqh;text-align:center;color:#3b2410}.lb-own .lb-orn{margin:3cqh auto}.lb-own p{font:italic 400 clamp(20px,3.4cqh,38px)/1.3 'IM Fell English',serif;margin:0 0 .4em;color:#7c2f1a}.lb-half.lb-wide h2{font-size:clamp(24px,4.4cqh,48px);max-width:none}.lb-plate{flex:none;display:block;height:66cqh;max-width:100%;color:#4a2c13;overflow:visible}.lb-plate text{font-family:'IM Fell English',Georgia,serif;fill:#7c2f1a}
.lb-two .lb-pt{--mh:36cqh}.lb-two .lb-pt+.lb-pt{transform:rotate(1.4deg)}
.lb-pt img{display:block;width:100%;height:100%;object-fit:contain;border:clamp(6px,1.05cqh,12px) solid #fbf5e6;background:#fbf5e6}
.lb-pt i{position:absolute;width:var(--c);height:var(--c);clip-path:polygon(0 0,100% 0,0 100%);background:linear-gradient(135deg,#5a4128 0,#3d2916 40%,#4c3520 47%,#2a1a0c 50%)}
.lb-pt i:nth-of-type(1){left:-4px;top:-4px}.lb-pt i:nth-of-type(2){right:-4px;top:-4px;transform:rotate(90deg)}.lb-pt i:nth-of-type(3){right:-4px;bottom:-4px;transform:rotate(180deg)}.lb-pt i:nth-of-type(4){left:-4px;bottom:-4px;transform:rotate(270deg)}
.lb-ph small{flex:none;font-size:clamp(17px,2.45cqh,27px);line-height:1.3;color:#553512;text-align:center;max-width:94%;text-wrap:balance}
.lb-half.lb-r{justify-content:safe center;overflow-y:auto;scrollbar-width:thin;scrollbar-color:#a98352 #0000}
.lb-half h2{font-size:clamp(27px,6.4cqh,70px);line-height:1.08;text-wrap:balance}.lb-half h2,.lb-half p,.lb-half blockquote{overflow-wrap:anywhere}
.lb-half .lb-y{font:italic 400 clamp(20px,3.3cqh,36px)/1.25 'IM Fell English',serif;color:#7c2f1a;margin:.25em 0 0}
.lb-orn{display:block;flex:none;color:#7c2f1a;height:clamp(16px,2.9cqh,32px);width:auto;align-self:flex-start;margin:clamp(9px,2cqh,22px) 0 clamp(11px,2.5cqh,28px)}
.lb-half blockquote{font-size:clamp(20px,4cqh,44px);line-height:1.36;text-wrap:pretty}.lb-half.lb-long h2{font-size:clamp(27px,5.4cqh,60px)}.lb-half.lb-long blockquote{font-size:clamp(20px,3.35cqh,37px)}.lb-half.lb-longer h2{font-size:clamp(26px,4.8cqh,52px)}.lb-half.lb-longer blockquote{font-size:clamp(19px,2.8cqh,31px)}.lb-half.lb-longer .lb-orn{margin:1cqh 0 1.4cqh}.lb-half blockquote+blockquote{margin-top:.7em}
.lb-half .lb-q::first-letter{float:left;font-size:2.92em;line-height:.74;padding:.075em .055em 0 0;color:#7c2f1a}
.lb-q{position:relative}.lb-oq{position:absolute;left:-.55em;top:-.05em;color:#7c2f1a}
.lb-half .lb-after{font-size:clamp(18px,2.9cqh,30px);line-height:1.42;margin:1em 0 0}
.lb-half .lb-src{font-size:clamp(17px,2.4cqh,26px);color:#553512;margin:1.1em 0 0}
.lb-half button{flex:none;align-self:flex-start;margin-top:clamp(12px,2.4cqh,24px);background:linear-gradient(#52210f,#38140a);color:#ffeccb;border-color:#d9a85a}
.lb-tp{text-align:center;align-items:center}.lb-tp::before{content:'';position:absolute;inset:3.4cqh 3.6cqh 3.4cqh 5.4cqh;border:1.5px solid #7c2f1aaa;outline:1px solid #7c2f1a66;outline-offset:-7px;pointer-events:none}
.lb-tp .lb-tree{flex:none;height:33cqh;width:auto;color:#3b2410;margin-bottom:2cqh}.lb-tp h2{font-size:clamp(28px,7.2cqh,80px);max-width:9.5em}.lb-tp .lb-orn,.lb-tp button{align-self:center}.lb-tp .lb-after{max-width:19em;text-wrap:balance}.lb-tp blockquote{max-width:15em;text-wrap:balance;font-size:clamp(20px,4cqh,44px)}.lb-end .lb-tree{height:25cqh}
.lb-nav{position:relative;z-index:4;display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center}.lb-nav>span{min-width:92px;text-align:center;color:#f3e6cc}.lb-brief{display:none}
.lb-nav button:disabled{opacity:.4;cursor:default;filter:none}.lb-more{display:none}

.lb-line{position:fixed;z-index:55;left:50%;transform:translateX(-50%);bottom:calc(150px + 4vh);width:min(1100px,92vw);padding:.3em .5em .35em;text-align:center;text-wrap:balance;font:400 clamp(28px,3.1vw,56px)/1.2 'IM Fell English',serif;color:#ffe9c2;text-shadow:0 0 3px #05080a,0 0 14px #05080a,0 0 34px #05080a,0 0 60px #05080a;pointer-events:none;animation:lbWipe 2.6s .5s cubic-bezier(.35,0,.35,1) both;transition:opacity 1.1s}.lb-line.lb-out{opacity:0}

.lb-cap{background:#0d0805 var(--lb-desk,radial-gradient(ellipse at 50% 30%,#2a1a0f,#080504 75%)) 50% 50%/cover;display:grid;place-items:center;overflow:auto;padding:26px 24px;z-index:70;animation:lbIn .5s}
.lb-card{position:relative;width:min(700px,100%);padding:clamp(24px,4vw,48px);color:#26180b;background:#f3e8cf var(--lb-tile,none);border-radius:3px;box-shadow:0 1px 2px #0009,0 12px 40px #000b,inset 0 0 70px #a8733038,inset 0 0 6px #8a5a2440;animation:lbUp .8s cubic-bezier(.2,.7,.2,1)}
.lb-card h2{font-size:clamp(32px,5vw,50px);line-height:1.12;padding-right:104px}.lb-card p{margin:14px 0 0}.lb-card label{display:block;margin-top:16px;position:relative;font-weight:700;color:#553512}
.lb-card input,.lb-card textarea{display:block;width:100%;margin-top:4px;font:400 25px/38px 'IM Fell English',serif;color:#26180b;background-color:#fffaec8c;border:0;border-bottom:1.5px solid #8a6234;border-radius:3px 3px 0 0;padding:6px 14px}
.lb-card textarea{height:166px;min-height:128px;resize:vertical;border:1px solid #b9945f;border-radius:3px;background-image:linear-gradient(#0000 36.5px,#8a623455 36.5px 37.5px,#0000 37.5px);background-size:100% 38px;background-position:0 0;background-attachment:local}
.lb .lb-card :focus-visible{outline:3px solid #7c2f1a;outline-offset:2px}
.lb-card button:not(.lb-gold){background:linear-gradient(#52210f,#38140a);color:#ffeccb;border-color:#d9a85a;box-shadow:0 2px 6px #3a240a55}.lb-card .lb-gold{border-color:#a8742c;box-shadow:inset 0 1px #fff6,0 2px 6px #3a240a55}
.lb-row{display:flex;gap:12px;flex-wrap:wrap;margin-top:16px}.lb-card .lb-say{min-height:1.5em;margin:12px 0 0;color:#26180b}
.lb-notes{list-style:none;padding:0;margin:24px 0 0}.lb-notes:empty{display:none}.lb-notes li{position:relative;border-top:1px solid #8a623466;padding:16px 0 16px 72px;min-height:88px}.lb-notes li>.lb-wax{position:absolute;left:0;top:18px;width:54px;height:54px}.lb-notes button{min-height:44px;padding:6px 16px;margin:8px 8px 0 0;font-size:18px}
.lb-pen{position:absolute;top:clamp(14px,2.4vw,28px);right:clamp(18px,3vw,40px);width:92px;height:92px;border-radius:50%;background:#a8772c var(--lb-pen,none) 50%/104%;box-shadow:0 2px 3px #3a1d08aa,0 6px 11px #3a1d0866;transform:rotate(-7deg)}
.lb-wax{background:var(--lb-wax,radial-gradient(circle,#a3251f,#5d0f10)) 50%/contain no-repeat;filter:drop-shadow(0 2px 2px #2a0a0499)}
.lb-fold{position:absolute;left:0;right:0;bottom:0;perspective:900px;pointer-events:none}.lb-fold b{position:absolute;left:0;right:0;height:50%;background:#f1e4c7 var(--lb-tile,none);box-shadow:inset 0 0 26px #a8733040}.lb-fold b:nth-child(1){bottom:0;transform-origin:50% 100%;box-shadow:inset 0 0 26px #a8733040,0 -1px 3px #3a240a55}.lb-fold b:nth-child(2){top:0;height:58%;transform-origin:50% 0;box-shadow:inset 0 0 26px #a8733040,0 3px 6px #3a240a66}.lb-fold .lb-wax{position:absolute;left:50%;top:58%;width:112px;height:112px;margin:-56px}

@media(max-width:760px),(orientation:portrait),(max-height:560px){.lb-bk{justify-content:flex-start;padding:10px max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));gap:10px}
.lb-stage{container-type:normal;width:100%;aspect-ratio:auto;flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;border:7px solid #3a1510;border-image:none;border-radius:10px;background:#f3e8cf var(--lb-tile,none);box-shadow:0 0 0 1px #d9a85a66,0 8px 24px #000a;transform-origin:0 50%}
.lb-cv,.lb-edge,.lb-rib,.lb-cast,.lb-leaf,.lb-board{display:none}
.lb-nav{flex:none;align-self:stretch;flex-wrap:nowrap;gap:8px}.lb-more{display:grid;justify-items:center;align-items:end;position:absolute;left:7px;right:7px;bottom:calc(100% + 17px);height:84px;padding-bottom:9px;border-radius:0 0 3px 3px;color:#7c2f1a;background:linear-gradient(#f8ebcf00,#f8ebcfd9 52%,#f8ebcf 78%);opacity:0;pointer-events:none;transition:opacity .3s}.lb-more.lb-on{opacity:1;pointer-events:auto;cursor:pointer}.lb-down{width:28px;height:16px}.lb-nav button{padding:8px 15px;font-size:18px;white-space:nowrap}.lb-nav>span{min-width:0;font-size:17px;white-space:nowrap}
.lb-half,.lb-half.lb-l,.lb-half.lb-r{position:relative;inset:auto;width:100%;border-radius:0;background:none;padding:18px 22px}.lb-half.lb-l{flex:none;padding-bottom:8px;gap:14px}.lb-half.lb-r{flex:1 0 auto;justify-content:flex-start;overflow:visible;padding-top:14px}
.lb-pt{--mh:42vh;--c:30px;filter:none;box-shadow:0 1px 2px #3a240a88,0 7px 14px #3a240a55}.lb-two .lb-pt{--mh:24vh}.lb-pt img{border-width:7px}
.lb-half h2{font-size:33px}.lb-half .lb-y{font-size:22px}.lb-half blockquote,.lb-tp blockquote{font-size:25px}.lb-ph small,.lb-half .lb-src{font-size:18px}.lb-half .lb-after{font-size:20px}.lb-orn{height:18px;margin:9px 0 12px}.lb-half .lb-src{margin-top:.8em}.lb-half button{margin-top:18px}
.lb-tp::before{display:none}.lb-tp .lb-tree{display:none}.lb-half.lb-tp{justify-content:center}.lb-end .lb-tree{display:block;height:130px;margin:0 0 6px}
.lb-turning{position:absolute;margin:0;z-index:3;flex:none;pointer-events:none;will-change:transform}
.lb-card h2{padding-right:84px}.lb-pen{width:68px;height:68px;top:16px;right:16px}.lb-plate{height:30vh}.lb-own{padding:0}.lb-own h2{font-size:30px}}
@media(max-width:380px){.lb-nav{gap:6px}.lb-nav button{padding:8px 10px}.lb-nav>span{flex:none}}@media(max-width:350px){.lb-full{display:none}.lb-brief{display:inline}.lb-nav{gap:8px;justify-content:space-between}}
@media(orientation:portrait) and (min-width:700px){.lb-half,.lb-half.lb-l,.lb-half.lb-r{padding-left:9vw;padding-right:9vw}.lb-half h2,.lb-tp h2{font-size:52px}.lb-half .lb-y{font-size:30px}.lb-half blockquote,.lb-tp blockquote{font-size:35px}.lb-ph small,.lb-half .lb-src{font-size:21px}.lb-half .lb-after{font-size:25px}.lb-orn{height:26px}.lb-half.lb-l{padding-top:40px}.lb-tp .lb-tree{display:block;height:190px;margin:0 0 10px}.lb-half.lb-r{justify-content:center}}
@media(max-height:560px) and (orientation:landscape) and (min-width:600px){.lb-stage{flex-direction:row;align-items:flex-start}.lb-more{left:calc(40% + 7px);height:62px}.lb-half.lb-l{width:40%;position:sticky;top:0;padding:16px 8px 12px 18px;gap:12px}.lb-half.lb-r{width:60%;flex:1 1 0;min-height:100%;padding:20px 26px 20px 30px;justify-content:center}.lb-pt{--mh:54vh}.lb-two .lb-pt{--mh:27vh}.lb-plate{height:66vh}.lb-end .lb-tree{display:none}.lb-tp h2{max-width:none}.lb-orn{margin:8px 0 12px}.lb-half.lb-end button{margin-top:12px}}
@media(max-height:760px) and (min-width:761px){.lb-cap{padding:14px 24px}.lb-card{padding:22px 44px 24px}.lb-pen{top:14px}.lb-card textarea{height:128px}.lb-card label{margin-top:10px}.lb-row{margin-top:10px}}
@media(prefers-reduced-motion:reduce){.lb *,.lb,.lb-line{animation-duration:.01s!important;animation-delay:0s!important;transition-duration:.01s!important;transition-delay:0s!important}}`;
const COMPACT = '(max-width:760px),(orientation:portrait),(max-height:560px)', compact = () => matchMedia(COMPACT).matches;
const style = () => { if (!document.getElementById('lb-style')) document.head.append(h('style', {id: 'lb-style'}, CSS)); };
const leave = el => { el.classList.add('lb-out'); el.inert = true; setTimeout(() => el.remove(), matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 480); };
const trap = (el, close) => { const from = document.activeElement, k = e => { const top = el.nextElementSibling; if (top?.classList.contains('lb') && !top.classList.contains('lb-out')) return; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const f = [...el.querySelectorAll('button:not(:disabled),input,textarea')].filter(x => x.offsetParent && !x.closest('[inert]')); const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1) + f.length) % f.length]?.focus(); } else el.onkeys?.(e); }; addEventListener('keydown', k, true); return () => { removeEventListener('keydown', k, true); leave(el); from?.isConnected && from.focus({preventScroll: true}); }; };

// ---------- paper, leather, wood, copper and wax, all grown from noise the first time they are needed
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const LAT = (() => { const r = seeded(11), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
const vn = (x, y, p = 256, q = p) => { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); const X = ((xi % p) + p) % p, Y = ((yi % q) + q) % q, X1 = (X + 1) % p, Y1 = ((Y + 1) % q) * 256, Y0 = Y * 256, a = LAT[Y0 + X], b = LAT[Y0 + X1], c = LAT[Y1 + X], d = LAT[Y1 + X1]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const canvasOf = (w, hh) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; return c; };
// Painting is done in small slices so nothing on screen ever stutters. When the reader is waiting the slices get bigger.
let hurry = false, tick = 0, slice = 4;
const breathe = () => new Promise(r => { const go = ms => { slice = hurry ? 12 : ms; tick = performance.now(); r(); }; hurry ? setTimeout(go, 0, 12) : window.requestIdleCallback ? requestIdleCallback(d => go(clamp(d.timeRemaining() - 2, 2, 8)), {timeout: 700}) : setTimeout(go, 24, 4); });
const rows = async (hh, fn) => { for (let y = 0; y < hh; y++) { if (performance.now() - tick > slice) await breathe(); fn(y); } };
// height map in, lit picture out. Light falls from the upper left, like the lamp over the desk.
async function lit(w, hh, H, paint) {
  const c = canvasOf(w, hh), g = c.getContext('2d'), im = g.createImageData(w, hh), D = im.data, o = [0, 0, 0, 255], r = seeded(5);
  await rows(hh, y => { for (let x = 0, i = y * w; x < w; x++, i++) { const x0 = x ? i - 1 : i, x1 = x < w - 1 ? i + 1 : i, y0 = y ? i - w : i, y1 = y < hh - 1 ? i + w : i, nx = H ? H[x0] - H[x1] : 0, ny = H ? H[y0] - H[y1] : 0, nz = 1 / Math.sqrt(nx * nx + ny * ny + 1), n = (r() + r() - 1);
    o[3] = 255; paint(o, x, y, (nx * -.38 + ny * -.62 + .686) * nz, i, (nx * -.21 + ny * -.34 + .918) * nz); const j = i * 4; D[j] = o[0] + n; D[j + 1] = o[1] + n; D[j + 2] = o[2] + n; D[j + 3] = o[3]; } });
  g.putImageData(im, 0, 0); return c;
}
const GOLD = [[0, 38, 17, 5], [.3, 104, 62, 20], [.55, 186, 129, 53], [.78, 240, 194, 112], [1, 255, 240, 200]];
const gold = (o, l) => { l = clamp(l); let i = 1; while (i < 4 && l > GOLD[i][0]) i++; const a = GOLD[i - 1], b = GOLD[i], t = (l - a[0]) / (b[0] - a[0]); o[0] = a[1] + (b[1] - a[1]) * t; o[1] = a[2] + (b[2] - a[2]) * t; o[2] = a[3] + (b[3] - a[3]) * t; };
async function page(right) {
  const w = 720, hh = 960, c = await lit(w, hh, null, (o, x, y) => { const u = (right ? x : w - 1 - x) / w, v = y / hh, wob = vn(x / 46, y / 46) * 26 + vn(x / 13, y / 13) * 9, e = Math.min((1 - u) * w, y, hh - 1 - y) + wob - 12;
    const tone = .5 * Math.exp(-Math.max(e, 0) / 34) + .2 * (vn(x / 170 + 9, y / 210) - .5) + .10 * (vn(x / 41, y / 37 + 40) - .5), grain = (vn(x * .55, y * .55) - .5) * 5 + (vn(x * .16 + 70, y * .9) - .5) * 3.4;
    const cx = (right ? u : -u) * .9 + .04, lamp = 1.012 - .15 * sm(.35, 1.45, Math.hypot(cx, (v - .16) * 1.12)); // the lamp hangs above the spine
    const fold = 1 - .56 * Math.exp(-u / .014) - .27 * Math.exp(-u / .062) + .034 * Math.exp(-Math.pow((u - .24) / .1, 2)) - .05 * sm(.86, 1, u), k = lamp * fold * (right ? 1 : .985);
    const q = 1 - k; o[0] = (250 - 26 * tone + grain) * (1 - q * .93); o[1] = (235 - 54 * tone + grain) * (1 - q * 1.06); o[2] = (205 - 78 * tone + grain * .9) * (1 - q * 1.2); });
  const g = c.getContext('2d'), r = seeded(right ? 21 : 84);
  for (let i = 0; i < 230; i++) { const x = r() * w, y = r() * hh, a = r() * 6.3, l = 6 + r() * 22, b = (r() - .5) * 12; g.strokeStyle = r() < .55 ? 'rgba(112,72,30,' + (.05 + r() * .09) + ')' : 'rgba(255,252,240,' + (.12 + r() * .16) + ')'; g.lineWidth = .5 + r() * .6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 - Math.sin(a) * b, y + Math.sin(a) * l * .5 + Math.cos(a) * b, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 34; i++) { const edge = r() < .72, x = edge ? (r() < .5 ? w * (right ? 1 - r() * .12 : r() * .12) : r() * w) : r() * w, y = edge && r() < .6 ? (r() < .5 ? r() * 80 : hh - r() * 90) : r() * hh, s = 1.5 + r() * r() * 10, q = g.createRadialGradient(x, y, 0, x, y, s), a = .05 + r() * .13; q.addColorStop(0, 'rgba(146,88,34,' + a + ')'); q.addColorStop(.55, 'rgba(146,88,34,' + a * .55 + ')'); q.addColorStop(1, 'rgba(146,88,34,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); }
  return c;
}
const tile = async () => { const n = 320, c = await lit(n, n, null, (o, x, y) => { const g = (vn(x * .55, y * .55, 176) - .5) * 5 + (vn(x / 40, y / 40, 8) - .5) * 2.4 + (vn(x * .15, y * .75, 48, 240) - .5) * 3; o[0] = 248 + g; o[1] = 235 + g; o[2] = 207 + g * .8; }); return c; };
const pebble = (x, y, p) => { const q = s => p ? p / s : 256, wx = x + 5 * vn(x / 10, y / 10 + 7, q(10)), wy = y + 5 * vn(x / 10 + 5, y / 10, q(10)), a = 1 - Math.abs(2 * vn(wx / 4, wy / 4, q(4)) - 1), b = 1 - Math.abs(2 * vn(wx / 2 + 31, wy / 2, q(2)) - 1); return -(a * a * .62 + b * b * .3) + vn(x / 40, y / 40, q(40)) * .8; };
const hide = (o, l, s, k = 1) => { const d = (.34 + l * .92) * k, q = Math.pow(clamp(s), 26) * 26 * k; o[0] = 84 * d + q; o[1] = 30 * d + q * .62; o[2] = 22 * d + q * .42; };
const leather = async () => { const n = 320, H = new Float32Array(n * n); await rows(n, y => { for (let x = 0; x < n; x++) H[y * n + x] = pebble(x, y, n); }); return lit(n, n, H, (o, x, y, l, i, s) => hide(o, l, s)); };
const edges = () => { const r = seeded(3), rows = Array.from({length: 320}, () => r()); return lit(64, 320, null, (o, x) => { const k = .76 + .3 * rows[(x * 1.0) | 0] - (rows[x + 90] < .16 ? .2 : 0); o[0] = 226 * k; o[1] = 203 * k; o[2] = 158 * k; }); };
const desk = () => { const w = 1200, hh = 700; return lit(w, hh, null, (o, x, y) => { const warp = vn(x / 260, y / 90) * 3.2, rings = vn(x / 420 + 3, y / 26 + warp), pore = vn(x / 26, y * .9 + 60), grain = .74 + .34 * Math.sin((y / 34 + warp * 2.4 + rings * 3) * 2.1) * .5 + .3 * rings - .26 * sm(.62, .9, pore), d = Math.hypot((x / w - .5) * 1.12, (y / hh - .3) * .95), k = grain * (.09 + .95 * Math.pow(1 - sm(.1, .95, d), 1.25)); o[0] = 5 + 64 * k; o[1] = 3.5 + 34 * k; o[2] = 3 + 17 * k; }); };

// ---------- one engraved family tree, used on the cover, the title page and the wax seal
const LEAF = (x, y, a, r, f = .34) => { const c = Math.cos(a), s = Math.sin(a), p = (u, v) => (x + c * u - s * v).toFixed(1) + ' ' + (y + s * u + c * v).toFixed(1); return 'M' + p(0, 0) + 'Q' + p(r * .45, r * f) + ' ' + p(r, 0) + 'Q' + p(r * .45, -r * f) + ' ' + p(0, 0) + 'Z'; };
const TREE = (() => { const r = seeded(29), by = new Map(), leaves = []; const put = (d, w) => by.set(w, (by.get(w) || '') + d), both = (x0, y0, cx, cy, x1, y1, w) => { for (const s of [1, -1]) put('M' + (x0 * s).toFixed(1) + ' ' + y0.toFixed(1) + 'Q' + (cx * s).toFixed(1) + ' ' + cy.toFixed(1) + ' ' + (x1 * s).toFixed(1) + ' ' + y1.toFixed(1), w); };
  const grow = (x, y, a, len, n, up) => { const b = a + (r() - .5) * .3, x1 = Math.max(4, x + Math.cos(b) * len), y1 = y + Math.sin(b) * len, m = len * .55, w = [.9, 1.3, 2.1, 3.3, 5][n]; both(x, y, x + Math.cos(a) * m, y + Math.sin(a) * m, x1, y1, w); if (up && n < 3) for (let i = 0; i < 2; i++) { const t = .35 + i * .4, la = b + (i ? 1 : -1) * (.6 + r() * .3), lx = x + (x1 - x) * t, ly = y + (y1 - y) * t; if (lx > 5) leaves.push([lx, ly, la, 8 + r() * 3]); } if (!n) { if (up) leaves.push([x1, y1, b, 10 + r() * 3]); return; } const s = .36 + r() * .14, lo = up ? -1.24 : .12, hi = up ? .25 : 1.46; grow(x1, y1, clamp(b - s, lo, hi), len * .76, n - 1, up); grow(x1, y1, clamp(b + s, lo, hi), len * .76, n - 1, up); };
  grow(1.2, -42, -.98, 35, 3, true); grow(1.2, -18, -.42, 38, 3, true); put('M0-30Q1.5-70 0-126', 3); for (const [y, l] of [[-66, 15], [-84, 17], [-102, 14]]) { both(0, y, l * .3, y - l * .9, l * .55, y - l * 1.5, 1.2); leaves.push([l * .55, y - l * 1.5, -1.2, 11], [l * .3, y - l * .8, -.35, 9], [.8, y - 6, -.6, 9]); } leaves.push([.4, -124, -1.05, 11], [0, -126, -1.5708, 13]); grow(1, 6, .52, 28, 3, false); grow(.5, 10, 1.2, 25, 3, false);
  const lp = leaves.flatMap(([x, y, a, l]) => [LEAF(x, y, a, l), LEAF(-x, y, Math.PI - a, l)]).join('');
  return {strokes: [...by].map(([w, d]) => [d, w]), fill: lp + 'M-7.5 13C-4.6 2-4.4-12-2.6-36Q0-44 2.6-36C4.4-12 4.6 2 7.5 13Q0 8-7.5 13Z'}; })();
const SPRIG = (() => { let d = 'M0-5L5 0L0 5L-5 0Z', s = ''; for (const k of [1, -1]) { s += 'M' + 9 * k + ' 0C' + 30 * k + '-7 ' + 48 * k + ' 7 ' + 78 * k + ' 0'; for (let i = 0; i < 5; i++) { const x = 18 + i * 13, y = -1.8 * Math.sin((x - 9) / 69 * 6.28), l = 12 - i * 1.3; for (const v of [-1, 1]) { const a = v * .72; d += LEAF(x * k, y, k > 0 ? a : Math.PI - a, l, .3); } } d += LEAF(76 * k, 0, k > 0 ? 0 : Math.PI, 9, .3); } return {d, s}; })();
const svg = (cls, box, inner) => { const t = document.createElement('template'); t.innerHTML = '<svg class="' + cls + '" viewBox="' + box + '" aria-hidden="true" focusable="false" fill="currentColor" stroke-linecap="round"' + (cls === 'lb-rib' ? ' preserveAspectRatio="none"' : '') + '>' + inner + '</svg>'; return t.content.firstChild; };
const sprig = () => svg('lb-orn', '-88 -12 176 24', '<path d="' + SPRIG.d + '"/><path d="' + SPRIG.s + '" fill="none" stroke="currentColor" stroke-width="1.5"/>');
const treeSvg = () => svg('lb-tree', '-132 -152 264 246', TREE.strokes.map(([d, w]) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '"/>').join('') + '<path d="' + TREE.fill + '"/>');
const drawTree = (g, x, y, k, fat = 1) => { g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; for (const [d, w] of TREE.strokes) { g.lineWidth = w * fat; g.stroke(new Path2D(d)); } g.fill(new Path2D(TREE.fill)); g.restore(); };
const heights = async c => { const w = c.width, hh = c.height, D = c.getContext('2d').getImageData(0, 0, w, hh).data, A = new Float32Array(w * hh), B = new Float32Array(w * hh); for (let i = 0; i < A.length; i++) A[i] = B[i] = D[i * 4] / 255; for (let k = 0; k < 2; k++) await rows(hh, y => { if (y && y < hh - 1) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) B[i] = (B[i] * 4 + B[i - 1] + B[i + 1] + B[i - w] + B[i + w]) / 8; }); return [A, B]; };

// Any title, long or short, in any script, set in one to three lines
function stamp(g, text, x, y, wide) {
  const words = /\s/.test(text) ? text.split(/\s+/) : [text], sep = ' '; let lines, size = 92;
  const set = () => { g.font = size + 'px "IM Fell English",Georgia,serif'; const out = []; let row = ''; const put = w => { const next = row ? row + sep + w : w; if (g.measureText(next).width <= wide || !row) row = next; else { out.push(row); row = w; } };
    for (const w of words) { if (g.measureText(w).width <= wide || size > 46) { put(w); continue; } let bit = ''; for (const c of w) { if (g.measureText(bit + c).width > wide) { put(bit); bit = ''; } bit += c; } put(bit); } if (row) out.push(row); return out; };
  for (; size >= 38; size -= 4) { lines = set(); if (lines.length <= (size > 60 ? 2 : 3) && lines.every(l => g.measureText(l).width <= wide)) break; }
  size = Math.max(size, 38); if (lines.length > 3) lines = [...lines.slice(0, 2), lines[2].replace(/.{2}$/u, '') + '…'];
  // two short lines sit better than one full and one lonely word
  if (lines.length === 2 && words.length > 2) { let best = lines, gap = 1e9; for (let i = 1; i < words.length; i++) { const t = [words.slice(0, i).join(sep), words.slice(i).join(sep)], w = t.map(l => g.measureText(l).width), d = Math.abs(w[0] - w[1]); if (Math.max(...w) <= wide && d < gap) { gap = d; best = t; } } lines = best; }
  g.textAlign = 'center'; const step = size * 1.02; lines.forEach((l, i) => g.fillText(l, x, y + size * .3 + (i - (lines.length - 1) / 2) * step));
}
// the closed book: gold pressed into oxblood leather
async function cover() {
  const w = 800, hh = 1060, m = canvasOf(w, hh), g = m.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, w, hh); g.fillStyle = g.strokeStyle = '#fff';
  const x0 = 96, y0 = 44, x1 = w - 44, y1 = hh - 44, cx = (x0 + x1) / 2; g.lineWidth = 5; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.lineWidth = 1.8; g.strokeRect(x0 + 13, y0 + 13, x1 - x0 - 26, y1 - y0 - 26);
  // a leafy spray runs along both sides of every corner
  for (const [x, y, sx, sy] of [[x0 + 34, y0 + 34, 1, 1], [x1 - 34, y0 + 34, -1, 1], [x1 - 34, y1 - 34, -1, -1], [x0 + 34, y1 - 34, 1, -1]]) { g.save(); g.translate(x, y); g.scale(sx, sy); g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill(); g.lineWidth = 2.4; for (const f of [0, 1]) { g.save(); if (f) g.transform(0, 1, 1, 0, 0, 0); g.stroke(new Path2D('M12 0C44-6 74 8 118 0')); let p = LEAF(116, 0, 0, 17, .3); for (let i = 0; i < 5; i++) for (const v of [-1, 1]) p += LEAF(26 + i * 18, 1.6 * Math.sin(i * 1.4 - 1.5), v * .7, 19 - i * 1.4, .3); g.fill(new Path2D(p)); g.restore(); } g.restore(); }
  drawTree(g, cx, 470, 2.12, 1.05); stamp(g, BOOK_NAME, cx, 834, 540); g.save(); g.translate(cx, 938); g.scale(1.75, 1.75); g.fill(new Path2D(SPRIG.d)); g.lineWidth = 1.5; g.stroke(new Path2D(SPRIG.s)); g.restore();
  const [M, B] = await heights(m), H = new Float32Array(w * hh); await rows(hh, y => { for (let x = 0, i = y * w; x < w; x++, i++) { const e = Math.min(w - 1 - x, y, hh - 1 - y); H[i] = pebble(x, y, 0) * (1 - .8 * B[i]) - B[i] * 1.7 - 5 * Math.exp(-Math.pow((x - 46) / 9, 2)) - 7 * Math.exp(-e / 3.4); } });
  return lit(w, hh, H, (o, x, y, l, i, s) => { const glow = 1.16 - .5 * sm(.1, .95, Math.hypot(x / w - .42, (y / hh - .2) * 1.05)), a = M[i]; hide(o, l, s, glow); if (a > .01) { const r = o[0], q = o[1], b = o[2], wear = vn(x / 3.1, y / 3.1) * .3 + vn(x / 60, y / 60) * .22; gold(o, (.2 + l * .62 - wear * .55 + .30 * Math.pow(clamp(s), 14) + .34 * Math.exp(-Math.pow((x * .55 + y - 560 + 60 * vn(x / 160, y / 160)) / 170, 2))) * (.66 + .42 * glow)); const k = a * (.86 + .14 * (1 - wear)); o[0] = r + (o[0] - r) * k; o[1] = q + (o[1] - q) * k; o[2] = b + (o[2] - b) * k; } });
}
async function token() { // a small brass keepsake with the tree pressed into it
  const n = 240, m = canvasOf(n, n), g = m.getContext('2d', {willReadFrequently: true}), c = n / 2; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.fillStyle = g.strokeStyle = '#fff'; drawTree(g, c, c + 14, .62, 1.6); for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * 101, c + Math.sin(a) * 101, 2.3, 0, 7); g.fill(); }
  const [, B] = await heights(m), H = new Float32Array(n * n); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const r = Math.hypot(x - c + .5, y - c + .5) / c; H[i] = B[i] * 2.4 + 3.4 * sm(.9, .93, r) - 6 * sm(.97, 1, r) + vn(x / 14, y / 14) * .35; }
  return lit(n, n, H, (o, x, y, l, i, s) => { const r = Math.hypot(x - c + .5, y - c + .5), age = vn(x / 24, y / 24), k = .24 + l * 1.2 + Math.pow(clamp(s), 30) * .42; o[0] = (200 - 30 * age) * k; o[1] = (146 - 22 * age) * k; o[2] = (66 - 12 * age) * k; o[3] = 255 * clamp(c - r); });
}
async function wax() {
  const n = 260, m = canvasOf(n, n), g = m.getContext('2d', {willReadFrequently: true}), c = n / 2; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.fillStyle = g.strokeStyle = '#fff'; drawTree(g, c, c + 13, .57, 1.7); const [, B] = await heights(m), H = new Float32Array(n * n), E = new Float32Array(n * n);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const dx = x - c, dy = y - c, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), R = 112 + 7 * Math.sin(a * 3 + .7) + 4.5 * Math.sin(a * 5 + 2) + 2.5 * Math.sin(a * 8); E[i] = R - r; const rim = clamp((R - r) / 26); H[i] = 17 * Math.sqrt(1 - (1 - rim) * (1 - rim)) - 8.5 * sm(91, 82, r) + B[i] * 4.6 + 1.5 * Math.exp(-Math.pow((r - 77) / 2, 2)) + vn(x / 22, y / 22) * 2; }
  return lit(n, n, H, (o, x, y, l, i, s) => { const k = .3 + .82 * l, q = Math.pow(clamp(s), 42) * 96; o[0] = 160 * k + q; o[1] = 30 * k + q * .72; o[2] = 27 * k + q * .62; o[3] = 255 * clamp(E[i]); });
}
const made = {}; // each picture is painted once, turned into a small file in memory, and shared by every page that needs it
let line = Promise.resolve();
const paintAs = (name, fn, type) => made[name] ??= (line = line.then(async () => { if (!canPaint()) return; /* the plain colours stay */ await document.fonts.load('40px "IM Fell English"').catch(() => {}); const c = await fn(), b = await new Promise(r => c.toBlob(r, type || 'image/jpeg', .93)); if (!b) return; const u = URL.createObjectURL(b), im = new Image(); im.src = u; await im.decode().catch(() => {}); made['_' + name] = im; document.documentElement.style.setProperty('--lb-' + name, 'url(' + u + ')'); }).catch(e => console.warn(e)));
const bookMade = () => Promise.all(compact() ? [paintAs('tile', tile)] : [paintAs('desk', desk), paintAs('lea', leather), paintAs('cov', cover), paintAs('pl', () => page(false)), paintAs('pr', () => page(true)), paintAs('edge', edges, 'image/png')]);
const warm = () => { if (HAS_BOOK) { bookMade(); letterMade(); } };
const letterMade = () => Promise.all([paintAs('tile', tile), paintAs('pen', token, 'image/png'), paintAs('wax', wax, 'image/png'), compact() || paintAs('desk', desk)]);

// ---------- the dedication: a gold frame, and a lantern that rises beside it
const VS = '#version 300 es\nprecision highp float;in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `#version 300 es
precision highp float;
uniform vec2 R,C,A;uniform float F,T,I,O,U,X;uniform vec3 L;uniform vec2 E;out vec4 o;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float oval(vec2 p){float k=length(p/A),m=length(p/(A*A));return k*(k-1.)/max(m,1e-6);}
float dome(vec2 q){return sqrt(max(0.,1.-dot(q,q)));}
float relief(vec2 p){
 float d=oval(p),q=d/F;vec2 n=normalize(p/(A*A)),b=(p-n*d)/A;float t=atan(b.y,b.x),e=(A.y-A.x)/(A.y+A.x),s=(t+e*.5*sin(2.*t))/6.2831853;
 float z=.10*sqrt(max(0.,1.-pow((q-.05)/.05,2.)));
 vec2 c=vec2((fract(s*84.)-.5)*2.,(q-.165)/.058);z=max(z,.085*dome(c*vec2(1.04,1.)));
 z=max(z,.07*sqrt(max(0.,1.-pow((q-.255)/.024,2.))));
 float k=clamp((q-.28)/.44,0.,1.),cove=.05+.13*k*k;
 float u=fract(s*36.)-.5,w=.47*pow(sin(3.14159*pow(clamp(k*1.02,0.,1.),.62)),.75),leaf=smoothstep(w,w-.13,abs(u));
 float vein=.5+.5*cos((k*7.-abs(u)*9.)*3.14159);
 float u2=fract(s*36.+.5)-.5,w2=.34*smoothstep(.45,1.,k)*(1.-smoothstep(.93,1.,k)*.4),tip=smoothstep(w2,w2-.12,abs(u2))*(1.-leaf);
 float body=cove+leaf*(.062+.026*vein*(1.-k*.4)-.028*smoothstep(.05,.0,abs(u)))+tip*.045;
 if(q>.28&&q<.72)z=max(z,body);
 z=max(z,.21*sqrt(max(0.,1.-pow((q-.765)/.045,2.))));
 float r=(q-.905)/.095,rope=.21*sqrt(max(0.,1.-r*r));if(abs(r)<1.)z=max(z,rope*(.80+.20*sqrt(abs(sin(3.14159*(s*132.+r*.55))))));
 return z*F;}
void main(){
 vec2 g=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),p=g-C;float d=oval(p),z=1./U;
 vec2 lp=L.xy;vec2 toL=p-lp;float far=length(toL)/(A.y*2.35);
 // the wall behind, barely there, lit by the lantern
 float n=noise(g*z*.012)*.6+noise(g*z*.045)*.28+noise(g*z*.4)*.12;
 float pool=exp(-far*far*1.25)*.15+exp(-far*1.4)*.062;
 float sh=smoothstep(-.1*F,1.5*F,oval(p-vec2(-lp.x,-lp.y)*.055-vec2(0.,.22*F))-F);
 vec3 wall=vec3(1.,.56,.235)*pool*(.72+.56*n)*mix(.12,1.,sh)*I;
 vec3 col=vec3(.0157,.0196,.0235)+wall;float a=1.;
 float fr=smoothstep(-z,z,d)*(1.-smoothstep(F-z,F+z,d));
 if(d>-2.*z&&d<F+2.*z){
  float h=relief(p);vec3 N=normalize(vec3(h-relief(p+vec2(z,0.)),h-relief(p+vec2(0.,z)),z*1.02));
  vec3 P=vec3(p,h),l=vec3(lp,L.z)-P;float D=length(l);l/=D;vec3 H=normalize(l+vec3(0.,0.,1.));
  float at=1.35/(1.+pow(D/(A.y*2.9),2.)),nl=max(0.,dot(N,l)),nh=max(0.,dot(N,H)),q=d/F;
  float deep=smoothstep(.02,.17,h/F+smoothstep(.62,.8,q)*.1),sky=.5-.5*N.y;
  vec3 gold=vec3(.93,.60,.225);
  vec3 m=gold*(.05+.16*sky)+gold*nl*.66*at+vec3(1.,.80,.44)*(pow(nh,8.)*.50+pow(nh,60.)*1.5)*at;
  m*=mix(.36,1.,deep)*(.86+.28*noise(p*z*.09+7.));
  m=m*I+gold*.012;m=m/(1.+.18*m);col=mix(col,m,fr);
 }
 // inside the oval only the soft shadow of the frame falls; the picture itself is never touched
 float inn=1.-smoothstep(-z,z,d);if(inn>0.){float lip=smoothstep(-.16*F,0.,oval(p+vec2(lp.x,lp.y)*.02));float k=max(.88*exp(d/(.05*F)),(.22+.3*lip)*exp(d/(.26*F)));col=mix(col,vec3(.02,.008,0.)*k,inn);a=mix(1.,k,inn);}
 // the light draws in to one small ember, just where the next screen begins
 if(O>0.){vec2 e=g-E;float r=length(e)*X,b=smoothstep(0.,1.,O);col=mix(col,vec3(.0157,.0235,.0275),b);a=mix(a,1.,b);float s=smoothstep(.25,1.,O),w=mix(2.4,1.,s);
  col+=s*(vec3(.85,.42,.17)*.2*max(0.,1.-r/(330.*w))*max(0.,1.-r/(330.*w))+vec3(1.,.63,.29)*.42*pow(max(0.,1.-r/(120.*w)),2.2)+vec3(1.,.84,.59)*.8*pow(max(0.,1.-r/34.),2.4)+vec3(1.,.96,.86)*.9*pow(max(0.,1.-r/11.),1.8));}
 col+=(hash(g+fract(T)*61.)+hash(g+17.3)-1.)/255.;o=vec4(max(col,0.),a);}`;
const PV = `#version 300 es
precision highp float;
uniform vec2 R,C,A;uniform float T,I,O,U,F;out float v;
float h(float n){return fract(sin(n*91.345)*47453.5453);}
void main(){float i=float(gl_VertexID),r=h(i+1.),r2=h(i+37.),r3=h(i+71.),life=9.+r*8.,t=fract(T/life+r2),side=mod(i,2.)<.5?-1.:1.;
 vec2 p=C+vec2(side*(A.x*(.35+2.6*r3)+sin(T*(.35+r*.4)+r2*6.28)*A.x*.16+t*side*A.x*.25),A.y*(2.6-4.9*t));
 float k=length((p-C)/(A+F*1.15));v=smoothstep(0.,.14,t)*smoothstep(1.,.55,t)*(.35+.65*r2)*I*(1.-O)*smoothstep(1.,1.25,k)*(.82+.18*sin(T*(1.3+r)+r3*6.));
 gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);gl_PointSize=(7.+13.*r*r)*U*A.y/200.;}`;
const PF = `#version 300 es
precision highp float;in float v;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.,c=max(0.,1.-r);o=vec4((vec3(1.,.50,.17)*c*c*.42+vec3(1.,.86,.60)*smoothstep(.30,.05,r))*v,0.);}`;
function lantern(canvas, img, calm) {
  const gl = canvas.getContext('webgl2', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false}); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(q)); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; const at = {}; return {use: () => gl.useProgram(p), set: (n, ...x) => { const l = at[n] ??= gl.getUniformLocation(p, n); l && gl['uniform' + x.length + 'f'](l, ...x); }}; };
  const main = prog(VS, FS), dots = prog(PV, PF); if (!main || !dots) return null;
  const quad = gl.createVertexArray(), none = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  let raf = 0, t0 = 0, out = 0, w, hh, d, box; const small = Math.min(innerWidth, innerHeight) < 560;
  const fit = () => { w = innerWidth; hh = innerHeight; d = small ? Math.min(devicePixelRatio || 1, 2) : Math.min(2, Math.max(devicePixelRatio || 1, w * hh > 2.4e6 ? 1 : 1.5)); canvas.width = Math.round(w * d); canvas.height = Math.round(hh * d); box = img.getBoundingClientRect(); };
  const ease = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const draw = now => {
    t0 ||= now; const t = calm ? 9 : (now - t0) / 1000, up = calm ? 1 : ease((t - .2) / 4.2), off = out ? clamp((now - out) / (calm ? 1 : 1150)) : 0, a = box.width / 2 * d, b = box.height / 2 * d, F = box.width * .185 * d;
    const flick = calm ? 1 : 1 + .035 * Math.sin(t * 1.9) + .022 * Math.sin(t * 4.7 + 1) + .012 * Math.sin(t * 9.1), I = up * flick, sway = calm ? 0 : Math.sin(t * .8) * .10 + Math.sin(t * .37) * .08;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.bindVertexArray(quad); main.use();
    const both = p => { p.set('R', canvas.width, canvas.height); p.set('C', (box.left + box.width / 2) * d, (box.top + box.height / 2) * d); p.set('A', a, b); p.set('F', F); p.set('T', t); p.set('I', I); p.set('O', off); p.set('U', d); };
    both(main); main.set('E', w * .5 * d, hh * .4 * d); main.set('X', 900 / Math.min(w, hh) / d); main.set('L', (-1.35 + 1.0 * up + sway) * a, (2.3 - 3.75 * up) * b, a * (.85 + .55 * up)); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!calm && off < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(none); dots.use(); both(dots); gl.drawArrays(gl.POINTS, 0, small ? 16 : 26); }
    raf = calm ? 0 : requestAnimationFrame(draw);
  };
  const again = () => { fit(); if (calm) draw(performance.now()); }; fit(); document.fonts?.ready.then(again); if (!img.complete) img.onload = again; addEventListener('resize', again); raf = requestAnimationFrame(draw);
  return {end() { out = performance.now(); }, stop() { cancelAnimationFrame(raf); removeEventListener('resize', again); gl.getExtension('WEBGL_lose_context')?.loseContext(); }};
}
// With no photo, the frame holds a small gold tree on a dark ground.
function cameo() {
  const w = 640, hh = 800, c = canvasOf(w, hh), g = c.getContext('2d'), r = seeded(17), sky = g.createRadialGradient(w * .5, hh * .46, 20, w * .5, hh * .5, hh * .62); sky.addColorStop(0, '#3a2a16'); sky.addColorStop(.5, '#1b1710'); sky.addColorStop(1, '#0a0c0c'); g.fillStyle = sky; g.fillRect(0, 0, w, hh);
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * hh * .9, s = 1 + r() * r() * 7, q = g.createRadialGradient(x, y, 0, x, y, s * 2.4); q.addColorStop(0, 'rgba(255,214,140,' + (.1 + r() * .4) + ')'); q.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = q; g.fillRect(x - s * 3, y - s * 3, s * 6, s * 6); }
  const leaf = g.createLinearGradient(-60, -150, 60, 90); leaf.addColorStop(0, '#ffe9b4'); leaf.addColorStop(.45, '#e6b45f'); leaf.addColorStop(1, '#8a5a24'); g.fillStyle = g.strokeStyle = leaf; g.shadowColor = 'rgba(255,176,80,.55)'; g.shadowBlur = 26; drawTree(g, w / 2, hh * .56, 1.86, 1); return c.toDataURL('image/jpeg', .92);
}
// The first words of the whole thing. Resolves when it begins to fade, or at once when the family wrote none.
export function dedication(calm) {
  const raw = CONFIG.dedication, d = typeof raw === 'string' ? {to: raw} : raw || {}, to = str(d.to), line = str(d.line); if (!to && !line) return Promise.resolve();
  const head = !to ? line : /^(for|to|in|with)\s/i.test(to) ? to : 'For ' + to, under = to ? line : '', face = picture(d.photo);
  style();
  return new Promise(ok => { let done = false, glow = null, resting = false; const rest = setTimeout(() => { resting = true; window.__app?.engine?.pause?.(); }, 700); const img = h('img', {src: face ? face.src : cameo(), alt: face ? str(face.caption) || to : ''}), pane = h('canvas', {'aria-hidden': 'true'}), title = h('h2', {class: 'lb-wipe'}, head), el = h('div', {class: 'lb lb-ded', role: 'button', tabindex: '0', 'aria-label': (head + (under ? ', ' + under : '')).replace(/[.\s]*$/, '') + '. Continue.'}, img, pane, title, under && h('p', null, under));
    // long names and long lines are set smaller until everything is on the screen
    const fit = () => { for (let k = 1; k > .34; k -= .06) { el.style.setProperty('--k', k.toFixed(2)); const last = el.lastElementChild; if (last.offsetTop + last.offsetHeight - img.offsetTop + img.offsetWidth * .38 <= innerHeight - 24) break; } };
    const end = () => { if (done) return; done = true; clearTimeout(rest); if (resting) window.__app?.engine?.resume?.(); setTimeout(warm, 2600); removeEventListener('keydown', key, true); ok(); for (const c of el.querySelectorAll('img,p')) c.style.opacity = getComputedStyle(c).opacity; el.classList.add('lb-off'); glow?.end(); setTimeout(() => { glow?.stop(); removeEventListener('resize', fit); el.remove(); }, calm ? 60 : 1950); }, key = e => { if (['Enter', ' ', 'Escape', 'ArrowRight'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); end(); } };
    addEventListener('keydown', key, true); el.addEventListener('click', end); document.body.append(el); fit(); document.fonts?.ready.then(fit); addEventListener('resize', fit); el.focus({preventScroll: true}); try { glow = lantern(pane, img, calm); } catch (e) { console.warn(e); } if (!glow) { el.classList.add('lb-nogl'); pane.remove(); } setTimeout(end, (calm ? 6000 : 9500) + clamp((head + under).length - 70, 0, 140) * 50); });
}

const mounted = g => { const w = +g.w > 0 ? +g.w : 0, t = +g.h > 0 ? +g.h : 0, box = h('div', {class: 'lb-pt', style: '--r:' + (w && t ? w / t : 1).toFixed(4) + ';--mw:' + (w ? Math.round(w * 1.35) : 900) + 'px'}), img = h('img', {src: g.src, alt: str(g.caption), decoding: 'sync'}); if (!w || !t) img.onload = () => box.style.setProperty('--r', (img.naturalWidth / img.naturalHeight || 1).toFixed(4)); box.append(img, h('i'), h('i'), h('i'), h('i')); return box; };
// A page with no photo gets an engraved plate: the first letter of its title inside a wreath. Three kinds, so they do not all look the same.
const WREATHS = [0, 1, 2].map(kind => { const r = seeded(40 + kind); let d = '', s = ''; const n = kind === 1 ? 30 : 13;
  if (kind === 1) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * 104, y = Math.sin(a) * 104; d += LEAF(x, y, a + 1.57 + .62, 25 + r() * 7, .3) + LEAF(x, y, a + 1.57 - .62, 23 + r() * 7, .3); }
  else for (const k of [1, -1]) for (let i = 0; i < n; i++) { const a = 1.44 - i * (kind ? .165 : .205), R = 106 + (kind ? 5 * Math.sin(i) : 0), x = k * Math.cos(a) * R, y = Math.sin(a) * R, t = k > 0 ? a - 1.57 : Math.PI - a + 1.57, l = 33 - i * .9; d += LEAF(x, y, t + .5 * k, l, .27) + LEAF(x, y, t - .5 * k, l, .27); if (kind && i % 3 === 1) d += 'M' + (x * .84 - 4).toFixed(1) + ' ' + (y * .84).toFixed(1) + 'a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z'; }
  s = kind === 1 ? 'M104 0A104 104 0 1 1-104 0A104 104 0 1 1 104 0' : 'M' + (Math.cos(1.44) * 106).toFixed(1) + ' ' + (Math.sin(1.44) * 106).toFixed(1) + 'A106 106 0 0 0 78-72M' + (-Math.cos(1.44) * 106).toFixed(1) + ' ' + (Math.sin(1.44) * 106).toFixed(1) + 'A106 106 0 0 1-78-72'; return {d, s}; });
const CORNER = (() => { let d = 'M-4 0A4 4 0 1 0 4 0A4 4 0 1 0-4 0Z'; for (let i = 0; i < 4; i++) for (const v of [-1, 1]) d += LEAF(12 + i * 13, 0, v * .7, 14 - i, .3); return d + LEAF(62, 0, 0, 12, .3); })();
const esc = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const wordy = s => s.length > 46 || s.split(/[\s-]+/).some(w => w.length > 15) ? ' lb-wide' : ''; // long names are set smaller
function plateOf(p) {
  const words = (p.title || p.year || p.quote || p.text || str(CONFIG.family)).replace(/^(the|a|an)\s+/i, ''), first = (words.match(/\p{L}\p{M}*|\p{N}/u) || [''])[0], letter = [...first.toLocaleUpperCase()].length > [...first].length ? first : first.toLocaleUpperCase(), i = Math.max(0, BOOK.indexOf(p)), W = WREATHS[i % 3], line = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '"/>';
  const corners = [[-164, -214, 1, 1], [164, -214, -1, 1], [164, 214, -1, -1], [-164, 214, 1, -1]].map(([x, y, a, c]) => '<g transform="translate(' + x + ' ' + y + ') scale(' + a + ' ' + c + ')"><path d="' + CORNER + '"/><path d="' + CORNER + '" transform="matrix(0 1 1 0 0 0)"/></g>').join(''), ornament = '<g transform="translate(0 176)"><path d="' + SPRIG.d + '"/>' + line(SPRIG.s, 1.5) + '</g><g transform="translate(0 -176)"><path d="' + SPRIG.d + '"/>' + line(SPRIG.s, 1.5) + '</g>';
  const inner = p.kind || !letter ? '<g transform="translate(0 24) scale(1.12)">' + TREE.strokes.map(([d, w]) => line(d, w)).join('') + '<path d="' + TREE.fill + '"/></g>' : '<path d="' + W.d + '"/>' + line(W.s, 1.6) + '<text x="0" y="0" dy=".34em" text-anchor="middle" font-size="142">' + esc(letter) + '</text>';
  return svg('lb-plate', '-190 -240 380 480', line('M-186-236H186V236H-186Z', 3) + line('M-178-228H178V228H-178Z', 1) + corners + ornament + inner);
}
function leftPage(p) { const [a, b] = p.pics, words = p.caption || [a, b].map(g => str(g?.caption)).filter(Boolean).join(' '); return h('div', {class: 'lb-half lb-l lb-ph' + (b ? ' lb-two' : '') + (!a && p.kind === 'title' ? wordy(str(CONFIG.family)) : '')}, a ? mounted(a) : p.kind === 'title' ? belongs() : plateOf(p), b && mounted(b), (a || p.caption) && words && h('small', null, words)); }
// the inside of the cover, when there is no picture for it
const belongs = () => h('div', {class: 'lb-own'}, sprig(), h('p', null, 'This book belongs to'), h('h2', null, str(CONFIG.family) || 'Our family'), sprig());
function rightPage(p, act) {
  const size = (p.quote + p.quote2 + p.text + p.after).length, r = h('div', {class: 'lb-half lb-r' + (size > 620 ? ' lb-longer' : size > 360 ? ' lb-long' : '') + wordy(p.title) + (p.kind ? ' lb-tp' + (p.kind === 'end' ? ' lb-end' : '') : '')}, p.kind && treeSvg(), p.title && h('h2', {dir: 'auto'}, p.title), p.year && h('p', {class: 'lb-y', dir: 'auto'}, p.year), (p.title || p.year) && sprig(), p.quote && (/^[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u.test(p.quote) ? h('blockquote', {class: 'lb-q'}, h('span', {class: 'lb-oq'}, '“'), p.quote + '”') : h('blockquote', {dir: 'auto'}, '“' + p.quote + '”')), p.quote2 && h('blockquote', {dir: 'auto'}, '“' + p.quote2 + '”'), p.text.split(/\n+/).filter(t => t.trim()).map(t => h('blockquote', {dir: 'auto'}, t)), p.after && h('p', {class: 'lb-after', dir: 'auto'}, p.after), p.source && h('p', {class: 'lb-src'}, p.source));
  if (p.capsule && !forgets && p.kind !== 'end') r.append(h('button', {type: 'button', onclick: act.capsule}, 'Leave your own note'));
  if (p.kind === 'end') r.append(act.tree ? h('button', {type: 'button', onclick: act.tree}, 'See the whole tree') : '', hasCapsule() ? h('button', {type: 'button', onclick: act.capsule}, 'Open the time capsule') : '');
  return r;
}
// A sheet of paper turning: it is cut into narrow upright strips, each one follows the curve of the sheet, and light and shade follow the curve too.
const STRIPS = 14, FRAMES = 46, TURN = 1180, LEAD = .36;
function bend(W, d) {
  const w = W / STRIPS, T = Array.from({length: STRIPS}, () => []), S = Array.from({length: STRIPS}, () => [[], [], [], []]), R = [], L = [];
  // a side that is turned away gets no shade, because Safari lets it show through
  const dark = (a, back) => { const c = back ? -Math.cos(a) : Math.cos(a), s = Math.sin(a); if (c < -.25) return '0'; const n = Math.max(0, .95 * c + .34 * c * s); return clamp((1 - Math.min(1, n / .95)) * .62, 0, .58).toFixed(3); };
  for (let f = 0; f <= FRAMES; f++) {
    const t = f / FRAMES, A = []; let x = 0, z = .4;
    for (let i = 0; i < STRIPS; i++) { const p = clamp((t - LEAD * (1 - (i + .5) / STRIPS)) / (1 - LEAD)), e = p * p * p * (p * (p * 6 - 15) + 10), k = .55 * e + .45 * (p * p * (3 - 2 * p)); A.push(Math.PI * (d > 0 ? k : 1 - k)); }
    for (let i = 0; i < STRIPS; i++) { const a = A[i]; T[i].push({transform: 'translate3d(' + x.toFixed(2) + 'px,0,' + z.toFixed(2) + 'px) rotateY(' + (-a).toFixed(4) + 'rad)'}); const a0 = i ? (A[i - 1] + a) / 2 : a, a1 = i < STRIPS - 1 ? (A[i + 1] + a) / 2 : a; S[i][0].push(dark(a0)); S[i][1].push(dark(a1)); S[i][2].push(dark(a1, 1)); S[i][3].push(dark(a0, 1)); x += Math.cos(a) * w; z += Math.sin(a) * w; }
    const lift = clamp(z / (.16 * W)), cast = (e, fade) => ({transform: 'scaleX(' + clamp((Math.max(e, 0) + .62 * z) / W + .10 * lift, .02, 1.9).toFixed(4) + ')', opacity: (.5 * lift * clamp(fade)).toFixed(3)});
    R.push(cast(x, (x + .62 * W) / (.75 * W))); L.push(cast(-x, (.62 * W - x) / (.75 * W)));
  }
  return {T, S, R, L};
}
// Everyone lights up, from the oldest root to the newest leaf, then the whole tree comes back.
function wave(app) {
  const e = app.engine, ids = everyone().sort((a, b) => a.year - b.year).map(p => p.id), steps = 26; let k = 0, over = false;
  const line = h('div', {class: 'lb-line lb-wipe', role: 'status'}, 'Every light is someone in your family.'); document.body.append(line);
  const stop = clear => { if (over) return; over = true; clearInterval(t); off.forEach(f => f?.()); line.classList.add('lb-out'); setTimeout(() => line.remove(), clear ? 1150 : 0); if (clear) { e.highlight(null); e.setLabels('auto'); } }, off = [app.bus.on('select', () => stop(false)), app.bus.on('mode', () => stop(true)), app.bus.on('kin', () => stop(false))];
  e.setLabels('none'); e.shot('overview', {duration: 3}); const t = setInterval(() => { k++; if (k <= steps) e.highlight(ids.slice(0, Math.ceil(ids.length * k / steps)), {deep: true}); else if (k === steps + 22) stop(true); }, 260);
}
export function openBook(app) {
  if (!HAS_BOOK) return; style(); let at = 0, busy = false, want = 0, shutting = false, opening = null; const calm = app.bus.state.reduced, stage = h('div', {class: 'lb-stage lb-wait', 'aria-live': 'polite'});
  const more = h('div', {class: 'lb-more', 'aria-hidden': 'true', onclick: () => stage.scrollBy({top: stage.clientHeight * .7, behavior: calm ? 'auto' : 'smooth'})}, svg('lb-down', '0 0 28 16', '<path d="M3 3L14 13L25 3" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>'));
  const seeMore = () => more.classList.toggle('lb-on', !busy && compact() && stage.scrollHeight - stage.clientHeight - stage.scrollTop > 14);
  const act = {capsule: () => openCapsule(app), tree: app.engine && (() => { shut(); wave(app); })};
  const count = h('span', null), back = h('button', {type: 'button', onclick: () => turn(-1)}, 'Back'), next = h('button', {type: 'button', class: 'lb-gold', 'aria-label': 'Turn the page', onclick: () => turn(1)}, h('span', {class: 'lb-full'}, 'Turn the page'), h('span', {class: 'lb-brief'}, 'Next'));
  const el = h('div', {class: 'lb lb-bk', role: 'dialog', 'aria-modal': 'true', 'aria-label': BOOK_NAME}, stage, h('div', {class: 'lb-nav'}, more, back, count, next, h('button', {type: 'button', onclick: () => shut()}, 'Close'))), free = trap(el, () => shut());
  // the desk hides the tree completely, so the tree may rest while someone reads
  const rest = setTimeout(() => { if (app.bus.state.mode === 'explore') { app.engine?.pause?.(); resting = true; } }, 900); let resting = false;
  const shut = () => { if (shutting) return; shutting = true; clearTimeout(rest); if (resting && app.bus.state.mode !== 'journeys') app.engine?.resume?.(); wide.removeEventListener('change', refit); removeEventListener('resize', fitPage); free(); };
  const wide = matchMedia(COMPACT), refit = () => { opening?.(); hurry = true; bookMade(); }; wide.addEventListener('change', refit); addEventListener('resize', fitPage); stage.addEventListener('scroll', () => seeMore(), {passive: true});
  const thick = n => { const l = 1.5 + 7.5 * n / Math.max(1, BOOK.length - 1); return [l, 10.5 - l]; };
  const shell = (l, r, n) => { const [a, b] = thick(n); return [h('div', {class: 'lb-cv lb-cl'}), h('div', {class: 'lb-cv lb-cr'}), h('div', {class: 'lb-edge lb-el', style: '--t:' + a + 'px'}), h('div', {class: 'lb-edge lb-er', style: '--t:' + b + 'px'}), l, r, svg('lb-rib', '0 0 70 800', '<defs><linearGradient id="lbRib" x1="0" x2="1"><stop offset="0" stop-color="#5e120f"/><stop offset=".35" stop-color="#b3352a"/><stop offset=".6" stop-color="#8f211b"/><stop offset="1" stop-color="#4f0d0c"/></linearGradient></defs><path d="M1 20C1 300 0 520 5 640C9 712 24 744 25 800L33 790L42 799C41 738 24 706 19 638C13 520 13 300 13 20Z" fill="url(#lbRib)"/>')]; };
  function paint() { stage.replaceChildren(...shell(leftPage(BOOK[at]), rightPage(BOOK[at], act), at)); count.textContent = (at + 1) + ' of ' + BOOK.length; back.disabled = !at; next.disabled = at === BOOK.length - 1; stage.scrollTop = 0; fitPage(); }
  // On an upright phone the picture gives up a little room so the whole page can be seen. Where the words still run on, the paper fades and an arrow says so.
  function fitPage() {
    const pts = [...stage.querySelectorAll('.lb-l .lb-pt')]; pts.forEach(p => p.style.removeProperty('--mh'));
    if (pts.length && compact() && getComputedStyle(stage).flexDirection === 'column') { const over = stage.scrollHeight - stage.clientHeight, H = pts.map(p => p.offsetHeight), all = H.reduce((a, b) => a + b, 0); if (over > 0 && all) { const fits = all - over - 3, k = fits >= innerHeight * .25 ? fits / all : Math.min(1, innerHeight * .36 / all); pts.forEach((p, i) => p.style.setProperty('--mh', (H[i] * k).toFixed(1) + 'px')); } }
    seeMore();
  }
  // each turn ends once, and only itself; one press made during a turn is kept for when the page lands
  const landed = () => { busy = false; seeMore(); const d = want; want = 0; if (d && !shutting) turn(d); };
  function turn(d) {
    opening?.(); const to = at + d; if (busy) { want = d; return; } if (shutting || !BOOK[to]) return; app.sound?.chime?.(d > 0 ? 1 : 0);
    if (calm) { at = to; paint(); return; }
    if (compact()) { // on a phone the whole page lifts away from its left edge, or comes back down
      const from = stage.scrollTop, box = [stage.offsetLeft, stage.offsetTop, stage.offsetWidth, stage.offsetHeight], old = stage.cloneNode(true); busy = true; at = to; paint(); let sheet = old; if (d < 0) { sheet = stage.cloneNode(true); stage.replaceChildren(...old.childNodes); }
      sheet.classList.add('lb-turning'); sheet.inert = true; sheet.removeAttribute('aria-live'); sheet.setAttribute('aria-hidden', 'true'); sheet.style.cssText = 'left:' + box[0] + 'px;top:' + box[1] + 'px;width:' + box[2] + 'px;height:' + box[3] + 'px'; el.append(sheet); (d > 0 ? sheet : stage).scrollTop = from;
      const K = [{transform: 'rotateY(0deg)', opacity: 1}, {opacity: 1, offset: .7}, {transform: 'rotateY(-96deg)', opacity: 0}], done = () => { if (over) return; over = true; clearTimeout(late); if (d < 0) { paint(); } sheet.remove(); landed(); }; let over = false; const late = setTimeout(done, 1100); sheet.animate(K, {duration: 520, easing: 'cubic-bezier(.45,.05,.55,.95)', direction: d > 0 ? 'normal' : 'reverse', fill: 'both'}).onfinish = done; return;
    }
    busy = true; const a = BOOK[d > 0 ? at : to], b = BOOK[d > 0 ? to : at], left = leftPage(a), right = rightPage(b, act), front = rightPage(a, act), rear = leftPage(b);
    const kr = h('div', {class: 'lb-cast lb-kr'}, h('i')), kl = h('div', {class: 'lb-cast lb-kl'}, h('i')), leaf = h('div', {class: 'lb-leaf', 'aria-hidden': 'true'}); leaf.inert = true;
    const old = stage.querySelector('.lb-half.lb-l'), W = old.getBoundingClientRect().width, w = W / STRIPS, strips = [];
    for (let i = 0; i < STRIPS; i++) { const over = i < STRIPS - 1 ? 1 : 0, f = i ? front.cloneNode(true) : front, r = i ? rear.cloneNode(true) : rear; f.style.cssText = 'left:' + (-i * w) + 'px;width:' + W + 'px'; r.style.cssText = 'left:' + (-(W - (i + 1) * w) + over) + 'px;width:' + W + 'px'; const s = h('div', {class: 'lb-st', style: 'width:' + (w + over) + 'px'}, h('div', {class: 'lb-fc'}, f, h('i'), h('i')), h('div', {class: 'lb-fc lb-bf'}, r, h('i'), h('i'))); strips.push(s); }
    leaf.append(...strips); stage.replaceChildren(...shell(left, right, d > 0 ? at : to), kl, kr, leaf); const M = bend(W, d), opt = {duration: TURN, fill: 'both', easing: 'linear'}, runs = [];
    // everything is laid out flat first, then it moves
    strips.forEach((s, i) => { runs.push(s.animate(M.T[i], opt)); s.querySelectorAll('.lb-fc>i').forEach((n, j) => runs.push(n.animate({opacity: M.S[i][j]}, opt))); }); runs.push(kr.firstChild.animate(M.R, opt), kl.firstChild.animate(M.L, opt)); runs.forEach(r => r.pause());
    let over = false; const fin = () => { if (over) return; over = true; clearTimeout(late); at = to; const keep = document.activeElement; paint(); if (keep && !keep.isConnected) next.disabled ? back.focus() : next.focus(); landed(); }, late = setTimeout(fin, TURN + 700);
    requestAnimationFrame(() => requestAnimationFrame(() => { runs.forEach(r => r.play()); runs[0].onfinish = fin; }));
  }
  // the closed book lies on the desk for a moment, then opens by itself
  async function begin() {
    hurry = true; const all = bookMade(); all.then(() => { hurry = false; }); await Promise.race([all, new Promise(r => setTimeout(r, 4000))]).catch(() => {}); if (shutting) return;
    if (calm || compact() || at) { stage.classList.remove('lb-wait'); return; }
    const inside = h('div', {class: 'lb-inside'}, h('div', {class: 'lb-cv lb-cl'}), h('div', {class: 'lb-edge lb-el', style: '--t:' + thick(0)[0] + 'px'}), leftPage(BOOK[0])), board = h('div', {class: 'lb-board', 'aria-hidden': 'true'}, h('div', {class: 'lb-front'}), inside), kr = h('div', {class: 'lb-cast lb-kr'}, h('i')); board.inert = true;
    stage.classList.add('lb-shut'); stage.append(kr, board); const o = {duration: 1750, delay: 1150, easing: 'cubic-bezier(.5,.02,.22,1)', fill: 'both'};
    const runs = [stage.animate([{transform: 'translateX(-25%)'}, {transform: 'none'}], o), board.animate([{transform: 'translateZ(.5px) rotateY(0deg)'}, {transform: 'translateZ(.5px) rotateY(-180deg)'}], o), kr.firstChild.animate([{opacity: .62, transform: 'scaleX(1.7)'}, {opacity: .4, transform: 'scaleX(1.1)', offset: .4}, {opacity: 0, transform: 'scaleX(.1)', offset: .8}, {opacity: 0, transform: 'scaleX(.1)'}], o)];
    opening = () => { opening = null; runs.forEach(r => r.cancel()); board.remove(); kr.remove(); stage.classList.remove('lb-shut', 'lb-wait'); }; runs[1].onfinish = () => opening?.(); setTimeout(() => opening?.(), 3600);
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('lb-wait')));
  }
  // the page itself cannot be reached with Tab, so the scroll keys always move it
  const move = e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const box = compact() ? stage : stage.querySelector(':scope>.lb-r'), H = box?.clientHeight, by = {ArrowDown: 60, ArrowUp: -60, PageDown: H * .85, PageUp: -H * .85, Home: -1e6, End: 1e6}[e.key]; if (!by) return; e.preventDefault(); box.scrollBy({top: by, behavior: calm || e.repeat ? 'auto' : 'smooth'}); };
  el.onkeys = e => { if (e.key === 'ArrowRight') turn(1); else if (e.key === 'ArrowLeft') turn(-1); else move(e); };
  let x0 = null; stage.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, {passive: true}); stage.addEventListener('touchend', e => { if (!x0) return; const dx = e.changedTouches[0].clientX - x0[0], dy = e.changedTouches[0].clientY - x0[1]; x0 = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) turn(dx < 0 ? 1 : -1); });
  stage.addEventListener('click', e => { if (opening && !e.target.closest('button')) opening(); });
  document.body.append(el); paint(); document.fonts?.ready.then(() => { if (!shutting && !busy) fitPage(); }); next.focus({preventScroll: true}); begin();
}

// A note waits a hundred years from the day it is sealed.
const WAIT = 100, UNTIL = Math.max(NOW, new Date().getFullYear()) + WAIT;
const opens = n => { const d = new Date(n.date); if (isNaN(d)) return new Date(UNTIL, 0, 1); d.setFullYear(d.getFullYear() + WAIT); return d; };
export const hasCapsule = () => !forgets || store.notes().length > 0; // where nothing can be kept, letters can only be read
let draft = {who: '', note: ''}; // an unsealed letter is kept if the capsule is closed by accident
export function openCapsule(app) {
  style(); hurry = true; letterMade().then(() => { hurry = false; }); const calm = app.bus.state.reduced, list = h('ul', {class: 'lb-notes'}), who = h('input', {maxlength: 60, autocomplete: 'off'}), note = h('textarea', {maxlength: 2000}), say = h('p', {role: 'status', class: 'lb-say'});
  const paint = () => list.replaceChildren(...store.notes().map(n => { const text = h('p', {style: 'white-space:pre-wrap;margin:10px 0 0', hidden: new Date() < opens(n)}, n.text); return h('li', null, h('span', {class: 'lb-wax', 'aria-hidden': 'true'}), h('b', null, 'From ' + n.from), ', sealed ' + n.date + ', to open in ' + opens(n).getFullYear(), h('br'), h('button', {type: 'button', onclick: e => { text.hidden = !text.hidden; e.target.textContent = text.hidden ? 'Open early' : 'Seal it again'; }}, text.hidden ? 'Open early' : 'Seal it again'), !forgets && h('button', {type: 'button', onclick: e => { if (e.target.dataset.sure) { store.dropNote(n.id); paint(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to remove'; } }}, 'Remove'), text); }));
  const sheet = h('label', null, 'Your note', note);
  // the letter folds itself up and a wax seal is pressed on it
  const press = () => { if (calm) return; sheet.querySelector('.lb-fold')?.remove(); const a = h('b'), b = h('b'), s = h('span', {class: 'lb-wax'}), f = h('div', {class: 'lb-fold', 'aria-hidden': 'true', style: 'height:' + note.offsetHeight + 'px'}, a, b, s); sheet.append(f); const e = 'cubic-bezier(.4,0,.2,1)';
    a.animate([{transform: 'rotateX(92deg)', opacity: 0}, {opacity: 1, offset: .12}, {transform: 'none', opacity: 1}], {duration: 520, easing: e, fill: 'both'}); b.animate([{transform: 'rotateX(-92deg)', opacity: 0}, {opacity: 1, offset: .12}, {transform: 'none', opacity: 1}], {duration: 560, delay: 380, easing: e, fill: 'both'});
    s.animate([{transform: 'translateY(-46px) scale(1.9)', opacity: 0}, {transform: 'none', opacity: 1, offset: .62}, {transform: 'scale(.965)', opacity: 1, offset: .78}, {transform: 'none', opacity: 1}], {duration: 620, delay: 900, easing: 'cubic-bezier(.5,0,.7,.6)', fill: 'both'}); setTimeout(() => app.sound?.chime?.(4), 1290);
    f.animate([{opacity: 1, transform: 'none'}, {opacity: 0, transform: 'translateY(26px)'}], {duration: 600, delay: 2900, easing: 'ease-in', fill: 'forwards'}).onfinish = () => f.remove(); };
  const seal = () => { const f = who.value.trim(), t = note.value.trim(); if (!t || !f) { say.textContent = f ? 'Write a note first.' : 'Add your name first.'; (f ? note : who).focus(); return; } const kept = store.addNote(f, t); note.value = draft.note = ''; paint(); if (calm) app.sound?.chime?.(4); press(); say.textContent = kept ? 'Sealed until ' + UNTIL + (family.on ? '. Save your tree so your note stays with it.' : '. Save a copy so your note travels with the tree.') : 'Sealed, but this browser cannot remember it. Save a copy now to keep it.'; };
  const el = h('div', {class: 'lb lb-cap', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'The time capsule'}, h('div', {class: 'lb-card'}, h('h2', null, 'The time capsule'), h('div', {class: 'lb-pen', 'aria-hidden': 'true'}), forgets ? h('p', null, 'Letters to the family who will come after you. Each one is sealed for a hundred years.') : [h('p', null, 'Write to the family who will come after you. Tell them something small and true about today. Your note is sealed for a hundred years, until ' + UNTIL + '.'), h('label', null, 'Your name', who), sheet, say],
    h('div', {class: 'lb-row'}, !forgets && h('button', {type: 'button', class: 'lb-gold', onclick: seal}, 'Seal my note'), !forgets && !family.on && h('button', {type: 'button', onclick: () => store.saveCopy()}, 'Save a copy for the family'), h('button', {type: 'button', class: 'lb-close', onclick: () => shut()}, 'Close')), list)), shut = trap(el, () => shut());
  who.value = draft.who; note.value = draft.note; who.oninput = () => { draft.who = who.value; }; note.oninput = () => { draft.note = note.value; };
  document.body.append(el); paint(); (forgets ? el.querySelector('.lb-close') : who).focus();
}
