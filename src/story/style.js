const CSS = `
.st{--text:#f4ecdc;--mute:#c2bdab;--gold:#ffc46b;--low:20vh;--r:12px;--ease:cubic-bezier(.22,.8,.24,1);--edge:inset 0 1px 0 rgba(255,252,238,.8),inset 0 -1px 0 rgba(120,64,10,.4),0 0 0 1px rgba(66,36,8,.55);--top:6vh;--side:max(6vw,24px,env(safe-area-inset-left));position:absolute;inset:0;overflow:hidden;color:var(--text);font:20px/1.45 "Atkinson Hyperlegible",Verdana,sans-serif;-webkit-user-select:none;user-select:none}
.st *{box-sizing:border-box}.st p,.st h1,.st h2,.st figure,.st blockquote{margin:0}
.st-fell{font-family:"IM Fell English",Georgia,serif;font-weight:400}
.st-i{display:inline-grid;flex:none}.st-i svg{display:block}
.st :focus-visible{outline:3px solid var(--gold);outline-offset:4px}
/* one line of light: starlight at the crown, gold at the root */
.st-ray{background:linear-gradient(178deg,#f2fbf3 8%,#fbf0da 38%,#ffd795 70%,#f7ac52 98%);-webkit-background-clip:text;background-clip:text;color:transparent}
.st-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;min-width:48px;padding:8px 16px;border:0;border-radius:var(--r);background:none;color:var(--text);cursor:pointer;font:inherit;font-size:18px;transition:color .22s,background-color .22s,box-shadow .28s,transform .22s var(--ease),opacity .4s}
.st-btn:hover{color:#ffd695}.st-btn:active{transform:translateY(1px) scale(.985)}
.st-big{min-height:72px;padding:14px 26px;font-size:clamp(20px,1.5vw,27px);line-height:1.2;text-align:left;justify-content:flex-start;background:linear-gradient(180deg,rgba(43,41,33,.86),rgba(12,16,17,.92));box-shadow:inset 0 0 0 1px rgba(255,205,130,.4),inset 0 2px 0 -1px rgba(255,238,205,.13),0 14px 34px -14px rgba(0,0,0,.9)}
.st-big::after{content:"";position:absolute;inset:0;border-radius:inherit;opacity:0;transition:opacity .28s;pointer-events:none;background:radial-gradient(75% 110% at 50% 115%,rgba(255,186,96,.24),rgba(255,186,96,0) 75%);box-shadow:inset 0 0 0 1px rgba(255,205,130,.75)}.st-big:hover::after{opacity:1}.st-big>*{position:relative;z-index:1}
.st-big small{display:block;font-size:.76em;color:var(--mute);margin-top:3px}
.st-gold{background:linear-gradient(180deg,#ffe3ab,#ffcb78 42%,#f0ab4b);color:#1a1106;font-weight:700;box-shadow:var(--edge),0 14px 44px -12px rgba(255,170,70,.6)}.st-gold small{color:#432c0c;font-weight:400}.st-gold:hover{color:#1a1106;box-shadow:var(--edge),0 14px 54px -8px rgba(255,180,85,.85)}.st-gold::after{background:radial-gradient(90% 130% at 50% 0,rgba(255,253,240,.62),rgba(255,240,205,0) 76%);box-shadow:none}
.st-gold .st-i{width:46px;height:46px;margin-right:6px;place-items:center;border-radius:50%;background:rgba(48,26,4,.92);color:#ffd48a;box-shadow:inset 0 1px 3px rgba(0,0,0,.6),0 1px 0 rgba(255,250,230,.6)}.st-gold .st-i svg{width:21px;height:21px;margin-left:2px;fill:currentColor}

/* the film */
.st-film{outline:none}.st-film.st-idle{cursor:none}
.st-bar{position:absolute;left:0;right:0;background:#030506;transition:transform 1.4s cubic-bezier(.3,0,.1,1)}
.st-bar-top{top:0;height:var(--top);transform:translateY(-100%)}.st-bar-low{bottom:0;height:var(--low);transform:translateY(100%)}
.st-open .st-bar{transform:none}
.st-scene{position:absolute;inset:var(--top) 0 var(--low);overflow:hidden;transition:opacity .7s;pointer-events:none}.st-scene.st-out{opacity:0}
.st-card{position:absolute;left:var(--side);bottom:7vh;right:var(--side);opacity:0;transition:opacity 1s;text-shadow:0 0 30px #05080a,0 2px 14px #05080a}
.st-card.st-on{opacity:1}.st-card b{display:block;font-size:clamp(84px,15vh + 3vw,250px);line-height:.86;color:var(--gold);letter-spacing:-.01em;transform:translateY(24px);transition:transform 3.4s cubic-bezier(.1,.7,.2,1);text-shadow:0 0 60px rgba(255,160,60,.28),0 2px 14px #05080a}
.st-card b.st-wordy{font-size:clamp(46px,6.4vw + 2vh,120px);line-height:1}.st-card.st-on b,.st-card.st-on h2{transform:none}.st-card h2{font-size:clamp(38px,5.4vw,96px);line-height:1.05;margin-top:.22em;text-wrap:balance;transform:translateY(34px);transition:transform 3.8s cubic-bezier(.1,.7,.2,1)}
.st-card::before{content:"";position:absolute;z-index:-1;inset:-34vh -10vw -12vh calc(var(--side)*-1.2);background:radial-gradient(64% 62% at 24% 62%,rgba(4,7,8,.86),rgba(4,7,8,.66) 34%,rgba(4,7,8,.3) 66%,rgba(4,7,8,.08) 88%,rgba(4,7,8,0))}
.st-tag{position:absolute;left:var(--side);top:calc(var(--top) + 2.6vh);display:flex;align-items:center;gap:.7em;font-size:clamp(22px,1.75vw,34px);line-height:1.2;opacity:0;transform:translateX(-10px);transition:opacity .8s,transform .9s var(--ease);text-shadow:0 0 12px #05080a,0 0 4px #05080a,0 1px 5px #05080a;pointer-events:none}
.st-tag::before{content:"";position:absolute;z-index:-1;inset:-2.6em -5em -2.4em calc(var(--side)*-1);background:radial-gradient(75% 60% at 34% 46%,rgba(4,7,8,.66),rgba(4,7,8,.4) 45%,rgba(4,7,8,.1) 80%,rgba(4,7,8,0))}.st-tag.st-on{opacity:1;transform:none}.st-tag b{color:var(--gold);font-size:1.3em;font-weight:400;white-space:nowrap}.st-tag.st-long b{min-width:2.1em}.st-tag b:empty{display:none}.st-tag b:empty+span{padding-left:0}.st-tag b:empty+span::before{display:none}.st-tag span{position:relative;padding-left:.75em}.st-tag span::before{content:"";position:absolute;left:0;top:.02em;bottom:-.02em;width:1.5px;background:linear-gradient(rgba(255,205,130,.1),#ffcd82,rgba(255,205,130,.1))}
.st-cap{position:absolute;left:0;right:0;bottom:calc(var(--low) - 2.2vh);transform:translateY(100%);padding:0 var(--side);text-align:center;pointer-events:none}
.st-cap p{position:absolute;left:var(--side);right:var(--side);top:0;margin:0 auto;max-width:33em;font-size:clamp(24px,2.12vw,40px);line-height:1.36;text-wrap:balance;opacity:0;transform:translateY(9px);transition:opacity .45s,transform .7s var(--ease)}
.st-cap p.st-bigcap{font-size:clamp(34px,3.5vw,68px);line-height:1.15;color:#ffe2ac}.st-word{white-space:nowrap}.st-cap p.st-on{opacity:1;transform:none;transition-delay:.18s}.st-cap p.st-bigcap{text-shadow:0 0 50px rgba(255,170,75,.35)}
.st-pics{position:absolute;inset:0;display:flex;align-items:center;justify-content:flex-end;gap:2.6vw;padding:0 var(--side);opacity:0;transition:opacity 1.1s}
.st-pics.st-on{opacity:1}.st-pics::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,7,8,0) 20%,rgba(4,7,8,.24) 38%,rgba(4,7,8,.66) 54%,rgba(4,7,8,.86) 72%)}
.st-pic{position:relative;flex:none;animation:st-drift 22s linear both}.st-pics:nth-of-type(even)>:only-of-type{animation-name:st-drift2}
.st-print{position:relative;display:block;transform:rotate(-.7deg) translateY(16px);transition:transform 1.5s cubic-bezier(.15,.7,.2,1)}.st-pic:nth-child(even) .st-print{transform:rotate(.6deg) translateY(24px)}.st-on>.st-pic .st-print{transform:rotate(-.7deg)}.st-on>.st-pic:nth-child(even) .st-print{transform:rotate(.6deg)}
.st-pic img{--m:clamp(7px,.78vw,16px);display:block;width:100%;height:auto;padding:var(--m);border-radius:2px;background:linear-gradient(140deg,#fbf5e7,#efe4cb 55%,#dccdab);box-shadow:0 1px 2px rgba(0,0,0,.6),0 6px 14px rgba(0,0,0,.45),0 34px 70px -8px rgba(0,0,0,.85),0 0 130px rgba(255,179,92,.16)}
.st-print::after{content:"";position:absolute;inset:clamp(7px,.78vw,16px);box-shadow:inset 0 0 0 1px rgba(52,32,10,.35),0 0 0 1px rgba(255,255,255,.4);pointer-events:none}
.st-pic figcaption{position:relative;z-index:1;margin-top:18px;font-size:clamp(17px,1.2vw,23px);line-height:1.35;color:#e6dfcb;text-shadow:0 0 8px #05080a,0 1px 3px #05080a;text-align:center;text-wrap:balance}
@keyframes st-drift{from{transform:translate(12px,7px) scale(.97)}to{transform:translate(-9px,-7px) scale(1.03)}}
@keyframes st-drift2{from{transform:translate(-9px,-6px) scale(1.02)}to{transform:translate(9px,7px) scale(.97)}}
.st-paused .st-pic{animation-play-state:paused}
.st-quote{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:1.1em;padding:0 max(10vw,26px);text-align:center;background:radial-gradient(80% 90% at 50% 48%,rgba(4,7,8,.9),rgba(4,7,8,.78) 60%,rgba(4,7,8,.66));opacity:0;transition:opacity 1.1s}
.st-quote.st-on{opacity:1}.st-quote blockquote{font-size:clamp(31px,3.9vw,76px);line-height:1.2;font-style:italic;max-width:19em;text-wrap:balance;color:#fff1d6;transform:translateY(22px);transition:transform 2.6s cubic-bezier(.12,.7,.2,1);text-shadow:0 0 60px rgba(255,170,75,.26)}.st-quote p{display:flex;align-items:center;gap:1.1em;font-size:clamp(19px,1.5vw,28px);color:#d6cfba;text-wrap:balance;opacity:0;transition:opacity 1.2s}.st-quote.st-on blockquote{transform:none}.st-quote.st-on p{opacity:1;transition-delay:.7s}.st-quote p::before,.st-quote p::after{content:"";flex:none;width:clamp(26px,5vw,90px);height:1px;background:linear-gradient(90deg,transparent,rgba(255,205,130,.8))}.st-quote p::after{transform:scaleX(-1)}
.st-quote blockquote.st-long{font-size:clamp(25px,2.9vw,56px);line-height:1.28;max-width:25em}
.st-time{position:absolute;left:0;right:0;bottom:var(--low);height:0;z-index:3;transition:bottom 1.2s cubic-bezier(.3,0,.1,1)}
.st-line{position:absolute;left:0;right:0;top:-1px;height:2px;background:rgba(255,196,107,.16)}.st-line i{display:block;height:100%;width:100%;transform-origin:0 50%;transform:scaleX(0);background:linear-gradient(90deg,#d97a35,#ffc46b 55%,#ffe6b3);box-shadow:0 0 14px rgba(255,180,85,.5)}
.st-ticks{position:absolute;left:0;right:0;bottom:-10px;display:flex;opacity:0;transition:opacity .45s;background:linear-gradient(transparent,rgba(4,7,8,.4) 26%,rgba(4,7,8,.86) 62%)}
.st-ticks button{position:relative;flex:1;min-width:0;height:62px;padding:0 0 26px;border:0;background:none;color:#d0c9b4;font:400 clamp(17px,1.25vw,24px)/1 "IM Fell English",Georgia,serif;cursor:pointer;transition:color .2s}
.st-ticks button::after{content:"";position:absolute;left:50%;bottom:6px;width:9px;height:9px;margin-left:-4.5px;border-radius:50%;background:#7a643f;box-shadow:0 0 0 3px #05080a;transition:background-color .25s,transform .3s var(--ease),box-shadow .3s}
.st-ticks button:hover,.st-ticks button[aria-current]{color:#fff1d6}.st-ticks button:hover::after{background:var(--gold)}.st-ticks .st-was::after{background:var(--gold)}.st-ticks button[aria-current]::after{background:radial-gradient(#fffaf0 25%,#ffd282 65%,#ffb452);transform:scale(1.5);box-shadow:0 0 0 2.5px #14110b,0 0 0 3.6px #f3c67d,0 0 20px 7px rgba(255,176,84,.5)}
.st-ctl{position:absolute;left:0;right:0;bottom:max(1.6vh,env(safe-area-inset-bottom));display:flex;justify-content:center;align-items:center;gap:14px;opacity:0;transform:translateY(6px);transition:opacity .4s,transform .45s var(--ease);z-index:3}.st-ctl .st-btn{min-width:112px}.st-ctl .st-btn:nth-child(2){border-radius:26px;background:linear-gradient(180deg,rgba(43,41,33,.8),rgba(12,16,17,.9));box-shadow:inset 0 0 0 1px rgba(255,205,130,.5),inset 0 2px 0 -1px rgba(255,238,205,.13)}.st-ctl .st-btn:nth-child(2):hover{box-shadow:inset 0 0 0 1px var(--gold),0 0 30px rgba(255,170,75,.3)}.st-ctl .st-i{color:var(--gold)}
.st-corner .st-i{color:var(--gold)}.st-corner{position:absolute;right:max(1.6vw,8px,env(safe-area-inset-right));top:calc(var(--top) + 1.2vh);display:flex;gap:4px;opacity:0;transition:opacity .45s;z-index:4;text-shadow:0 0 8px #05080a}
.st-awake .st-ctl,.st-awake .st-corner,.st-awake .st-ticks{opacity:1;transform:none}.st-film:not(.st-awake) :is(.st-ctl,.st-corner,.st-ticks) button{pointer-events:none}
.st-ctl .st-btn[disabled]{opacity:.35;cursor:default}
.st-done{--low:104px}.st-done .st-bar-top{transform:translateY(-100%)}.st-done .st-bar-low{transform:translateY(100%)}.st-done .st-ctl [disabled]{display:none}.st-done .st-line{opacity:.8}.st-done .st-scene{inset:0}.st-done .st-corner{top:max(1.4vh,env(safe-area-inset-top))}
.st-end{position:absolute;left:var(--side);top:calc(50% - 56px);transform:translateY(-50%);width:min(34vw,560px);opacity:0;transition:opacity 1.6s;pointer-events:auto}.st-end.st-on{opacity:1}
.st-end::before{content:"";position:absolute;z-index:-1;inset:-40vh -16vw -40vh calc(var(--side)*-1);background:linear-gradient(90deg,rgba(4,7,8,.84),rgba(4,7,8,.68) 40%,rgba(4,7,8,.26) 74%,rgba(4,7,8,0));pointer-events:none}
.st-end>*{animation:st-rise 1.4s calc(.25s + var(--i,0)*.18s) cubic-bezier(.15,.7,.2,1) both}.st-end p{--i:1.5}.st-end div{--i:2.6}
.st-end h2{font-size:clamp(46px,min(6.6vw,13.5vh),132px);line-height:.96;text-wrap:balance;padding-bottom:.2em}.st-end p{text-wrap:balance;margin:.5em 0 1.4em;font-size:clamp(20px,1.6vw,31px);color:#e6dfcb}.st-end div{display:grid;gap:14px;justify-items:stretch}.st-end h2+div{margin-top:18px}
@media (min-aspect-ratio:1/1){.st-end{width:min(42vw,660px)}.st-end div{grid-template-columns:1fr 1fr}.st-end .st-big{min-height:64px;padding:10px 22px}}
@media (min-aspect-ratio:1/1) and (max-height:700px){.st-end h2{font-size:clamp(30px,11vh,72px)}.st-end p{margin:.1em 0 .7em;font-size:20px}.st-end div{gap:10px}.st-done{--low:84px}.st-end .st-big{min-height:48px;padding:6px 14px;font-size:18px}}

/* the opening */
.st-intro{background:#040607;transition:background-color 2.4s}.st-intro.st-lit{background:rgba(4,6,7,0)}
.st-intro canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.st-gate{position:absolute;inset:0;display:grid;justify-items:center;align-content:end;gap:26px;padding:0 24px max(10vh,30px);text-align:center;border:0;background:none;transition:opacity .8s}.st-gone{opacity:0;pointer-events:none}
.st-gate h1{font-size:clamp(34px,3.9vw,72px);line-height:1.15;text-wrap:balance;opacity:0;animation:st-rise 2.4s .5s cubic-bezier(.1,.7,.2,1) both;color:#fbf0da;text-shadow:0 0 60px rgba(255,160,60,.3)}
.st-gate .st-btn{opacity:0;animation:st-rise 1.8s 1.500s cubic-bezier(.1,.7,.2,1) both;font-size:clamp(21px,1.6vw,30px);padding:14px 40px;min-height:68px}.st-gate p{color:#fbf0da;font-size:clamp(20px,1.5vw,34px);text-wrap:balance;animation:st-rise 1.8s 1.500s cubic-bezier(.1,.7,.2,1) both}
@keyframes st-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.st-skip{position:absolute;right:max(1.6vw,10px,env(safe-area-inset-right));bottom:max(2vh,env(safe-area-inset-bottom));color:var(--mute)}
.st-count{position:absolute;left:var(--side);bottom:8vh;opacity:0;transition:opacity 1.2s;text-shadow:0 0 34px #05080a,0 2px 12px #05080a;pointer-events:none}.st-count.st-on{opacity:1}
.st-count b{display:block;font-size:clamp(96px,19vh + 3vw,300px);line-height:.85;letter-spacing:-.01em;font-variant-numeric:tabular-nums}.st-count::before{content:"";position:absolute;z-index:-1;inset:-20vh -22vw -10vh calc(var(--side)*-1.2);background:radial-gradient(60% 60% at 26% 62%,rgba(4,6,7,.62),rgba(4,6,7,.42) 38%,rgba(4,6,7,.14) 74%,rgba(4,6,7,0))}
.st-count span{position:relative;display:block;height:1.3em;margin-top:.36em;font-size:clamp(30px,3.1vw,60px);line-height:1.2}.st-count em{position:absolute;left:0;top:0;white-space:nowrap;font-style:normal;opacity:0;transform:translateY(8px);transition:opacity .25s,transform 0s .25s}.st-count em.st-on{opacity:1;transform:none;transition:opacity .35s .3s,transform .7s .3s var(--ease)}
.st-title{position:absolute;left:var(--side);top:50%;transform:translateY(-50%);width:min(42vw,1000px);opacity:0;visibility:hidden;transition:opacity .5s,visibility 0s .5s}.st-title.st-on{opacity:1;visibility:visible;transition:opacity 1.4s}
.st-title>*{opacity:0}.st-title.st-on>*,.st-title:not(.st-on)>*{animation:st-rise 1.7s calc(.15s + var(--i,0)*.2s) cubic-bezier(.15,.7,.2,1) both}.st-title:not(.st-on)>*{animation-play-state:paused}.st-title p{--i:2}.st-picks{--i:3.4}
.st-title h1{font-size:calc(var(--k,1)*clamp(66px,min(12vw,20.5vh),236px));line-height:.95;letter-spacing:-.018em;overflow-wrap:anywhere;padding:0 .1em .2em 0;margin-bottom:-.06em}.st-title h1 span{display:block}.st-title h1 .st-the{font-style:italic;font-size:.44em;line-height:1;letter-spacing:0;padding-left:.12em;margin-bottom:.06em}
/* three words are three lines */
@media (min-aspect-ratio:1/1){.st-title h1.st-three-up{font-size:calc(var(--k,1)*var(--m,.72)*clamp(66px,min(12vw,20.5vh),236px))}.st-title h1.st-deep{--m:.62}}
.st-title.st-over{max-height:100%;overflow:auto;scrollbar-width:thin}
.st-title h1.st-wide{line-height:1.02}.st-title h1.st-deep{line-height:1.12}
.st-title p{margin:.12em 0 1.4em;font-size:clamp(21px,1.75vw,34px);line-height:1.38;color:#ede5d1;text-shadow:0 0 12px #05080a,0 1px 4px #05080a}.st-title p span{display:block}
.st-picks>:first-child{grid-column:1/-1}.st-picks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.st-picks .st-big{padding:14px 20px}.st-picks.st-even>:last-child:nth-child(even){grid-column:1/-1}
.st-veil{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 1.8s;background:linear-gradient(90deg,rgba(4,7,8,.86),rgba(4,7,8,.7) 20%,rgba(4,7,8,.36) 40%,rgba(4,7,8,.1) 56%,rgba(4,7,8,0) 66%)}.st-veil.st-on{opacity:1}

.st-end .st-three>:first-child{grid-column:1/-1}
@media (max-height:700px) and (min-aspect-ratio:1/1){.st-title p{margin-bottom:.8em}.st-picks{gap:10px}.st-picks .st-big{min-height:64px;padding:10px 20px}}
@media (max-width:1240px) and (min-aspect-ratio:1/1){.st-picks{grid-template-columns:1fr;gap:10px}.st-picks .st-big{min-height:62px;padding:8px 18px}.st-title{width:44vw}}
@media (max-width:1240px) and (max-height:700px) and (min-aspect-ratio:1/1){.st-title h1:not(.st-three-up){font-size:calc(var(--k,1)*clamp(60px,min(12vw,15vh),110px))}}
@media (max-aspect-ratio:1/1){
 .st{--low:29vh;--top:5vh;--side:22px}.st-card{bottom:max(7vh,58px)}.st-cap p{font-size:clamp(20px,5.300vw,34px);line-height:1.34}
 .st-pics{padding:46px 18px 8px;justify-content:center;gap:22px}.st-awake .st-tag.st-on{opacity:0}.st-pics::before{background:rgba(4,7,8,.72)}
 .st-ticks button{font-size:0}.st-ticks{pointer-events:none}.st-ticks button::after{width:6px;height:6px;margin-left:-3px}.st-ticks button[aria-current]{font-size:19px;overflow:visible;white-space:nowrap}.st-ticks button:first-child{text-align:left;text-indent:8px}.st-ticks button:last-child{direction:rtl;text-align:right;text-indent:8px}
 .st-done .st-time{display:none}.st-done .st-scene{bottom:0;z-index:2}
 .st-end{width:auto;right:var(--side);top:auto;bottom:max(76px,9vh);transform:none;text-align:center}.st-end p{margin:.5em 0 1em}.st-end h2{font-size:clamp(40px,11vw,80px)}
 .st-title{width:auto;right:var(--side);top:max(6vh,env(safe-area-inset-top));bottom:max(3vh,env(safe-area-inset-bottom));transform:none;display:flex;flex-direction:column;text-align:center}.st-title h1{font-size:calc(var(--k,1)*clamp(56px,17.5vw,130px));line-height:.9;padding:0 0 .2em}.st-title h1 span{display:inline}.st-title h1 .st-the{font-size:1em;font-style:normal;padding:0}.st-title h1 span:last-child{display:block}.st-title p{margin:.3em 0 auto}
 .st-picks{grid-template-columns:1fr;gap:11px}.st-big,.st-picks .st-big{justify-content:center;text-align:center;min-height:62px;padding:9px 20px}.st-gold .st-i{position:absolute;left:12px;width:42px;height:42px;margin:0}.st-ctl .st-btn{min-width:100px}
 .st-end::before{inset:-90px -22px -90px;background:linear-gradient(rgba(4,7,8,0),rgba(4,7,8,.85) 90px)}
 .st-veil{background:linear-gradient(rgba(4,7,8,.82),rgba(4,7,8,0) 32%,rgba(4,7,8,0) 66%,rgba(4,7,8,.8))}
 .st-count{bottom:12vh}.st-quote p::before,.st-quote p::after{display:none}
}
@media (max-height:560px) and (min-aspect-ratio:1/1){.st-title{width:47vw}.st-title h1.st-wide{font-size:clamp(22px,min(4vw,8.4vh),40px)}.st-title h1:not(.st-wide){font-size:min(clamp(40px,min(6.7vw,15vh),70px),var(--k,1)*12vw)}.st-title h1{padding-bottom:.24em}.st-title h1 span,.st-title h1 .st-the{display:inline;font-size:1em;font-style:normal;padding:0}.st-title p{margin:0 0 .7em;font-size:19px;line-height:1.3}.st-picks{gap:8px}.st-picks .st-big{min-height:50px;padding:6px 14px}.st-picks .st-big{font-size:18.5px;line-height:1.12;padding:4px 14px}.st-big small{margin:1px 0 0;font-size:15.5px;line-height:1.15}.st-gold .st-i{width:36px;height:36px;margin-right:0}.st-gate h1{margin-top:0}.st-end{top:calc(50% - 62px);width:50vw}.st-end h2{font-size:clamp(28px,8.4vh,48px)}.st-end p{margin:0 0 .7em;font-size:19px}.st-end .st-big{white-space:nowrap;padding:6px 13px}.st-corner .st-btn span:not(.st-i){display:none}}
@media (max-height:400px) and (min-aspect-ratio:1/1){.st-title h1.st-three-up{font-size:clamp(28px,min(4.500vw,11vh),44px)}.st-picks{gap:6px}.st-picks .st-big{min-height:44px;padding:2px 14px}}
@media (max-height:600px) and (max-aspect-ratio:1/1){.st-title h1.st-three-up{font-size:calc(var(--k,1)*clamp(44px,14vw,130px))}}
@media (max-height:560px) and (min-aspect-ratio:1/1){.st-card{bottom:46px}.st-card b{font-size:clamp(64px,22vh,96px)}.st-pic figcaption{margin:9px -12px 0;line-height:1.25}}
@media (max-height:560px) and (min-aspect-ratio:1/1){.st-film:not(.st-done){--low:31vh}}
@media (max-height:560px){.st-ticks button{height:50px}.st-cap p{font-size:20px}.st-btn{min-height:44px}.st-ctl{bottom:0}.st-gate{gap:10px;padding-bottom:14px}}
@media (max-width:480px){.st-ctl{gap:2px}.st-tag{font-size:20px}.st-corner .st-btn span:not(.st-i){display:none}}
@media (prefers-reduced-motion:reduce){.st-film .st-pics .st-pic{animation:none}.st-bar{transition:none}.st-card b,.st-card h2{transform:none;transition:none}.st-gate>*,.st-title>*,.st-end>*{animation-duration:.01s!important;animation-delay:0s!important}.st-print,.st-quote blockquote,.st-cap p,.st-tag{transition-duration:.01s!important}}
`;
export function addStyle() { if (document.getElementById('st-style')) return; const s = document.createElement('style'); s.id = 'st-style'; s.textContent = CSS; document.head.append(s); }
