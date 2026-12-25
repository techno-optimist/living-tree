import './fonts.css';import './fresh.js'; // first, before the page is read
import * as bus from './bus.js';import * as data from './data.js';
import {createEngine} from './engine.js';import {createUI} from './ui.js';import {createIntro,createFilm} from './story.js';import {createSound} from './sound.js';import {createJourneys} from './journeys.js';import * as kin from './kin.js';import {dedication,openBook} from './book.js';
import {createPlain} from './ui/plain.js';import {openMaker} from './ui/make.js';import {watchBack} from './back.js';
const $=i=>document.getElementById(i),{CONFIG,NOW,PEOPLE}=data,app=window.__app={bus,data,kin};
document.title=CONFIG.title;$('boot').textContent='Lighting the lanterns'+(CONFIG.family?' for '+String(CONFIG.family).replace(/^(The|Our|My) /,m=>m.toLowerCase()):'');
const wantsMaker=()=>location.hash==='#make'&&openMaker(app);
addEventListener('hashchange',wantsMaker);
async function start(){
 await new Promise(r=>{requestAnimationFrame(()=>setTimeout(r));setTimeout(r,200)}); // let the first words show before the hard work
 app.sound=createSound();bus.on('sound',v=>{bus.state.sound=v;v?app.sound.start():app.sound.stop()});
 if(!PEOPLE.length)return plain();
 app.engine=await createEngine($('stage'));
 let jp;app.journeys={};for(const k of['show','hide','play','pause','resume'])app.journeys[k]=async(...a)=>{jp??=createJourneys($('journeys'));const j=await jp;return j[k](...a)};
 app.film=createFilm($('film'),app);
 app.ui=createUI($('ui'),app);
 bus.on('mode',({mode,from})=>{
  $('ui').style.display=mode==='explore'||mode==='journeys'?'':'none';
  if(mode==='journeys'){$('journeys').style.visibility='visible';app.engine.pause();app.journeys.show()}
  if(from==='journeys'){app.journeys.hide();$('journeys').style.visibility='hidden';app.engine.resume()}
  if(from==='film'){app.film.stop();$('journeys').style.visibility='hidden';app.engine.resume();app.engine.setYear(NOW);app.engine.highlight(null)}
  if(mode==='film')app.film.play();
  if(mode==='explore'){app.sound.setMood('crown');app.engine.setInteractive(true);app.engine.setLabels('auto')}});
 $('ui').style.display='none';
 const enter=m=>{$('intro').replaceChildren();bus.setMode(m==='book'||m==='make'||(m==='journeys'&&!app.ui.hasJourneys)?'explore':m||'explore');if(m==='book')app.ui.openBook();if(m==='make')openMaker(app)};
 lit();
 const h=location.hash.slice(1);
 if(['explore','film','journeys','book','make'].includes(h)){app.engine.setYear(NOW);if(h==='film'||h==='journeys'&&app.ui.hasJourneys)bus.state.mode='explore',$('ui').style.display='';enter(h)}
 else dedication(bus.state.reduced).then(()=>{app.intro=createIntro($('intro'),{...app,enter})});
 watchBack($('ui').firstChild);window.__ready=true;
}
const lit=()=>{const b=$('boot');if(b){b.style.opacity=0;setTimeout(()=>b.remove(),1000)}};
// No drawing here: nobody in the tree yet, or a device that cannot do it. Everyone can still be read by name.
function plain(){
 for(const i of['stage','journeys','film','intro'])$(i)?.replaceChildren();if($('journeys'))$('journeys').style.visibility='hidden';
 bus.state.mode='plain';app.engine=null;app.ui=createPlain($('ui'),app,openBook);lit();wantsMaker();watchBack($('ui').firstChild);window.__ready=true;
}
start().catch(e=>{console.error(e);try{plain()}catch(x){console.error(x);$('boot').textContent='This page could not open here. Please try a newer phone or computer.';window.__ready=true}});
