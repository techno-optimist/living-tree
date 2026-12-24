// The night valley: sky, moon, ranges, forest, snow, soil, mist, embers and the faint rings of the years.
import * as THREE from 'three';
import {yOf,surf,ringR} from './layout.js';
import {drawn,tidyYears,START,LAST} from './time.js';
// value noise read from one small table, which is far kinder to a big screen than hashing every pixel.
// vn repeats every 256 cells, so anything laid round the horizon in 256 or 512 cells closes without a seam
// (cell folds back into the table past 256: reading outside it gives zeros, which once drew a grid of identical grains)
const NOISE=`uniform highp sampler2D tN;vec4 cell(vec2 p,float P){return texelFetch(tN,ivec2(int(mod(p.x,P))&255,int(mod(p.y,256.))),0);}
 float sq(float x){return x*x;}
 float vn(vec2 p){vec2 i=floor(p),f=p-i;return texture2D(tN,(mod(i,256.)+f*f*(3.-2.*f)+.5)/256.).r;}
 float fb3(vec2 p){return(vn(p)*.5+vn(p*2.03+17.1)*.25+vn(p*4.12+51.8)*.125)*1.107;}
 float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s*(OCT<5?1.107:1.);}
 float fp(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*vn(p);p=p*2.+vec2(0.,17.3);a*=.5;}return s*(OCT<5?1.107:1.);}`;
// the lie of the snow, shared by the field and by the lip where the ground is cut open
const DRIFT=`float drift(vec2 p){float r=length(p);float k=clamp((r-6.)/26.,0.,1.);return((sin(p.x*.09+1.)*cos(p.y*.075)+sin(p.x*.031+p.y*.05)*1.3)*.5+sin(p.x*.21+p.y*.10+sin(p.y*.16)*1.3)*.30+sin(p.y*.29-p.x*.18+1.7)*.20)*k+1.5*exp(-r*r/70.)-.35;}
 float cut(vec2 p,vec3 cd,float g){float s=dot(p,vec2(-cd.z,cd.x));return g+min(s*s*.0042,g*1.1);}`;
const HAZE='vec3(.0070,.0136,.0200)',TAU=Math.PI*2;
// a full moon. It stands just to the right of the crown when the tree first comes into view.
const AZ=-74.5*Math.PI/180,EL=7.5*Math.PI/180,MOON=[Math.cos(EL)*Math.cos(AZ),Math.sin(EL),Math.cos(EL)*Math.sin(AZ)],v3=a=>`vec3(${a.map(x=>x.toFixed(5)).join(',')})`;
// nothing broken may leave these shaders: one bad pixel is spread over the whole picture by the bloom. The test is on the
// bits, because a fast-math compiler may throw away isnan() and x!=x
const guard=m=>{const f=m.fragmentShader,k=f.lastIndexOf('}');m.fragmentShader='vec4 sound(vec4 c){return any(equal(floatBitsToUint(c)&0x7f800000u,uvec4(0x7f800000u)))?vec4(0.):clamp(c,0.,8.);}'+f.slice(0,k)+'gl_FragColor=sound(gl_FragColor);}';return m};
// below ground the wall and the roof of the earth both dissolve into this, which depends only on where you look, so no edge can show where they meet
const DEEP=`vec3 deep(vec3 v,vec3 cd,float yr,float hush){v=normalize(v);vec2 h=v.xz/max(length(v.xz),1e-4);float s=acos(clamp(-dot(h,cd.xz),-1.,1.));float n=vn(h*5.+vec2(v.y*3.,40.))*.6+vn(h*11.+vec2(20.,v.y*9.))*.4;
  float w=smoothstep(1600.,1860.,yr)*(1.-.6*hush);return vec3(.0128,.0074,.0043)*(.72+.56*n)*(1.+vec3(1.9,1.35,.85)*w*exp(-s*s*5.))*mix(.62,1.,exp(-s*s*1.6))*mix(1.,.62,smoothstep(.0,.55,v.y));}`;
export function makeWorld(U,q,rand){const G=new THREE.Group(),own=[];const nd=new Uint16Array(65536*4);for(let i=0;i<nd.length;i++)nd[i]=THREE.DataUtils.toHalfFloat(rand());const noise=new THREE.DataTexture(nd,256,256,THREE.RGBAFormat,THREE.HalfFloatType);noise.wrapS=noise.wrapT=THREE.RepeatWrapping;noise.minFilter=noise.magFilter=THREE.LinearFilter;noise.needsUpdate=true;own.push(noise);const tN={value:noise};
 const add=(g,m,order)=>{guard(m);m.defines={OCT:q.low?3:4,...m.defines};m.uniforms={...m.uniforms,tN};const o=new THREE.Mesh(g,m);o.renderOrder=order;o.frustumCulled=false;own.push(g,m);G.add(o);return o};
 // sky: deep blue night, the Milky Way, the moon, and curtains of northern light
 const mwA=-98*Math.PI/180,mwT=[Math.cos(mwA),0,Math.sin(mwA)],lean=[-Math.sin(mwA)*.5,.866,Math.cos(mwA)*.5],mwN=[mwT[1]*lean[2]-mwT[2]*lean[1],mwT[2]*lean[0]-mwT[0]*lean[2],mwT[0]*lean[1]-mwT[1]*lean[0]];
 add(new THREE.SphereGeometry(900,48,24),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,depthTest:false,defines:{BANDS:q.low?1:2},vertexShader:'varying vec3 vD,vN;varying float vMoon;void main(){vMoon=smoothstep(-.22,-.05,projectionMatrix[2][0]);vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);vN=gl_Position.xyw;}',
  fragmentShader:NOISE+`varying vec3 vD,vN;varying float vMoon;uniform float uTime,uHush;
  void main(){vec3 d=normalize(vD);float e=d.y,up=max(e,0.);vec2 sc=vN.xy/vN.z;
   vec3 c=mix(vec3(.0040,.0088,.0168),vec3(.0010,.0019,.0052),smoothstep(-.02,.36,e))+vec3(.0070,.0140,.0190)*exp(-up*24.);
   c=mix(c,vec3(.0010,.0008,.0008),smoothstep(-.12,-.24,e));
   if(e>-.04&&cameraPosition.y>-1.){
    // the words live top left, so the sky keeps its voice down there
    float calm=mix(.26,1.,smoothstep(-.85,.10,sc.x));
    float b=dot(d,${v3(mwN)});
    if(abs(b)<.5){float l=atan(dot(d,${v3(lean)}),dot(d,${v3(mwT)}));
     vec2 mp=vec2(cos(l),sin(l))*(1.+1.5*b);float cl=fbm(mp*4.6+30.),fi=fbm(mp*14.+90.);float w=b+(cl-.48)*.16;
     float band=exp(-w*w*46.)*(.45+.9*cl)+exp(-w*w*260.)*.35;float rift=exp(-sq((w-.012+(fi-.5)*.07)*17.))*smoothstep(.30,.62,cl+fi*.35);
     c+=mix(vec3(.0105,.0150,.0240),vec3(.0205,.0200,.0215),exp(-w*w*150.)*.75)*band*(.55+.9*fi)*(1.-.80*rift)*smoothstep(.0,.11,e)*calm*3.0;}
    float az=atan(d.z,d.x);
    for(int k=0;k<BANDS;k++){float K=float(k),t=uTime;
     float lo=.108+K*.066+.030*sin(az*2.+4.4+K*2.6+t*.010)+.026*sin(az*6.+2.2+K*3.+t*.017)+.012*sin(az*17.+K*2.+t*.028)+.005*sin(az*41.-t*.05);
     float qh=e-lo;if(qh<-.03)continue;
     // the curtain doubles back on itself: where it folds, the rays crowd together and burn brighter
     float lean2=az+qh*.22;float fold=.62*cos(lean2*6.+1.1+K*2.+t*.021)+.55*cos(lean2*17.-K*4.-t*.034);float s=(lean2+.103*sin(lean2*6.+1.1+K*2.+t*.021)+.032*sin(lean2*17.-K*4.-t*.034))/6.28318+.5;
     float r1=vn(vec2(s*256.,t*.050+K*7.)),r2=vn(vec2(s*768.,t*.085+K*11.+90.));float ray=r1*.60+r2*.40;ray=ray*ray*(1.6+.7*ray);
     float env=smoothstep(.30,.72,vn(d.xz/max(.01,length(d.xz))*1.25+vec2(t*.006+K*3.7,20.)));env=max(env*.85,exp(-sq((az+1.62+K*.16)/.30)));
     float body=smoothstep(-.012,.010,qh)*(exp(-max(qh,0.)/(.012+.022*r1))*(.25+.45*ray)+exp(-max(qh,0.)/(.040+.17*ray))*(.10+.90*ray));
     vec3 col=mix(vec3(.10,.52,.33),vec3(.07,.30,.40),smoothstep(.0,.12,qh));col=mix(col,vec3(.13,.12,.36),smoothstep(.08,.30,qh));
     c+=col*body*(1.+.42*fold)*env*calm*smoothstep(.80,.34,e)*(k==0?.25:.15)*(1.-.6*uHush);}
    // the moon. When the picture is pushed aside for the title it would sit against the words, so there it is not in the sky at all
    float m=acos(clamp(dot(d,${v3(MOON)}),-1.,1.));float mc=vMoon*(1.-.25*uHush);
    c+=(vec3(.115,.135,.150)*exp(-m*62.)+vec3(.020,.028,.034)*exp(-m*11.))*mc;
    if(m<.016&&vMoon>0.){vec3 rt=normalize(cross(vec3(0.,1.,0.),${v3(MOON)})),uu=cross(${v3(MOON)},rt);vec2 p=vec2(dot(d,rt),dot(d,uu))/.0112;float r=length(p);float aa=.085;float sea=smoothstep(.40,.68,fbm(p*1.35+vec2(4.2,8.1)));float cr=vn(p*5.+3.);vec3 mo=vec3(.90,.86,.76)*(1.-.27*sea)*(.90+.16*cr)*(1.-.30*r*r*r);c=mix(c,mo*(1.-.12*uHush)*.92,smoothstep(1.+aa,1.-aa,r)*vMoon);}
   }
   gl_FragColor=vec4(c,1.);}`}),-10);
 // stars in three sizes: dust, stars, and a few that burn; many of them gathered along the Milky Way
 {const n=q.low?2600:8200,p=[],a=[],N=new THREE.Vector3(...mwN),v=new THREE.Vector3();for(let i=0;i<n;i++){const t=rand()*TAU,e=Math.asin(Math.pow(rand(),1.15)*.985+.012);v.set(Math.cos(e)*Math.cos(t),Math.sin(e),Math.cos(e)*Math.sin(t));const band=i<n*.42;if(band){const b=v.dot(N),w=(rand()+rand()+rand()-1.5)*.22;v.addScaledVector(N,w-b).normalize();if(v.y<.012)v.y=.012+rand()*.05}
   const k=rand(),mag=band?.10+.22*Math.pow(rand(),3):k<.012?.78+.22*rand():k<.10?.38+.3*rand():.10+.26*Math.pow(rand(),2);p.push(v.x*850,v.y*850,v.z*850);a.push(mag,rand(),rand())}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(a,3));
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 aS;uniform float uTime,uDpr,uH;varying vec3 vC;varying float vB;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);vec3 d=position/850.;float k=max(uH/900.,uDpr);float tw=1.-(.10+.16*aS.y)*(.5+.5*sin(uTime*(.35+aS.y*1.1)+aS.z*50.));gl_PointSize=(2.1+aS.x*aS.x*9.)*k;vB=smoothstep(.6,.9,aS.x);
    vec3 col=mix(mix(vec3(.68,.82,1.),vec3(1.,.97,.92),smoothstep(0.,.55,aS.z)),vec3(1.,.80,.56),smoothstep(.72,1.,aS.z));float mo=smoothstep(.03,.14,length(d-${v3(MOON)}));vC=col*(.21+aS.x*1.05)*tw*smoothstep(.015,.17,d.y)*mix(.25,1.,mo);float sky=smoothstep(-.5,2.5,cameraPosition.y);vC*=sky;if(sky<=0.)gl_Position=vec4(9.);}`,fragmentShader:'varying vec3 vC;varying float vB;void main(){float d=length(gl_PointCoord-.5)*2.;float g=max(0.,1.-d);float v=mix(g*g*1.7,pow(g,3.2)*1.0+smoothstep(.34,.12,d)*.9,vB);gl_FragColor=vec4(vC*v,1.);}'});
  guard(m);const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=-9;own.push(g,m);G.add(o)}
 // the ranges: real height fields, so spurs, gullies and snowfields catch the moon
 {const T=new Float32Array(65536);for(let i=0;i<65536;i++){const y=Math.sin(i*127.1+(i>>8)*311.7)*43758.5453;T[i]=y-Math.floor(y)}const h=(i,j)=>T[(i&255)|((j&255)<<8)];
  const n2=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
  const ridged=(x,z,o)=>{let s=0,a=.5,w=1;for(let i=0;i<o;i++){let r=1-Math.abs(n2(x,z)*2-1);r*=.45+.55*r;r*=w;s+=r*a;w=Math.min(1,Math.max(0,r*1.7));a*=.52;const t=x*1.62-z*1.18;z=x*1.18+z*1.62+9.7;x=t+3.1}return s};
  const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
  [{r0:318,r1:452,H:80,f:1/92,s:31,na:1200,nr:44,ord:-8,far:1},{r0:268,r1:336,H:38,f:1/58,s:77,na:1000,nr:26,ord:-7,far:0}].forEach(o=>{const na=q.low?Math.round(o.na*.5):o.na,nr=q.low?Math.round(o.nr*.6):o.nr,p=new Float32Array(na*(nr+1)*3),ix=[];
   for(let j=0;j<=nr;j++)for(let i=0;i<na;i++){const t=i/na*TAU,k=j/nr,r=o.r0+(o.r1-o.r0)*k,x=Math.cos(t)*r,z=Math.sin(t)*r;const mass=.34+.66*ss(.28,.74,n2(x/130+o.s,z/130+4.4));const y=-3+o.H*ss(-.05,.80,k)*(1-.35*ss(.8,1,k))*mass*(.10+ridged(x*o.f+o.s,z*o.f+o.s*.7,q.low?5:7));p.set([x,y,z],(j*na+i)*3);if(j<nr){const a=j*na+i,b=j*na+(i+1)%na;ix.push(a,b,a+na,b,b+na,a+na)}}
   const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(p,3));ge.setIndex(ix);ge.computeVertexNormals();
   add(ge,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,transparent:true,vertexShader:'varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=cameraPosition.y<-1.?vec4(9.):projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:NOISE+`varying vec3 vP,vN;uniform float uHush;void main(){if(length(cameraPosition.xz)>${(o.r0*.85).toFixed(1)}&&dot(vP.xz,cameraPosition.xz)>0.)discard;
     vec3 n=normalize(vN);if(n.y<0.)n=-n;float a=vn(vP.xz*.34),b=vn(vP.xz*.34+vec2(2.2,0.)),c2=vn(vP.xz*.34+vec2(0.,2.2));vec3 bn=normalize(n+vec3(a-b,0.,a-c2)*.5);
     vec3 L=normalize(vec3(${MOON[0].toFixed(3)}*.8,.52,${MOON[2].toFixed(3)}*.8)+vec3(.62,0.,.17));float lit=max(0.,dot(bn,L));
     float big=fbm(vP.xz*.045);float hold=smoothstep(.26,.56,bn.y+(big-.5)*.5)*smoothstep(${o.far?"6.,26.":"5.,20."},vP.y+(big-.5)*22.);
     vec3 rock=vec3(.0050,.0092,.0128)*(.55+.9*lit+.4*big);vec3 snow=vec3(.0135,.0250,.0400)+vec3(.105,.142,.170)*lit*lit;
     vec3 c=mix(rock,snow,hold);
     float air=${o.far?".30":".10"}+.60*exp(-max(vP.y,0.)*${o.far?".052":".085"});c=mix(c,${HAZE}*1.12,clamp(air,0.,1.));gl_FragColor=vec4(c,1.);}`}),o.ord)})}
 // the walls of the earth behind the roots: beds of loam, clay and gravel, with stones, and the glow of the roots on them
 add(new THREE.CylinderGeometry(258,258,300,96,1,true).translate(0,-150,0),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,transparent:true,depthWrite:false,defines:{STONES:q.low?1:2},vertexShader:'varying vec3 vP;void main(){vP=position;if(cameraPosition.y<0.&&vP.y>-1.)vP.y+=4.;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
  fragmentShader:NOISE+DEEP+`varying vec3 vP;uniform float uTime,uHush,uYear;uniform vec3 uCamDir;
   vec2 stone(vec2 p,float P,float few,out float id){vec2 i=floor(p);float best=0.,sh=0.;id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(float(x),float(y));vec4 h=cell(g+7.,P);if(h.x>few)continue;vec2 o=p-g-.5-(h.yz-.5)*.5;float R=.13+.27*h.z;if(dot(o,o)>R*R*3.6)continue;float an=(h.y-.5)*1.3,ca=cos(an),sa=sin(an);o=vec2(o.x*ca-o.y*sa,o.x*sa+o.y*ca)/vec2(R*(1.25+.5*h.y),R*(.62+.25*h.w));float ang=atan(o.y,o.x+1e-5);float r=length(o)*(1.+.10*sin(ang*3.+h.w*30.)+.05*sin(ang*5.+h.y*30.));float a=1.-smoothstep(.86,1.,r);if(a>best){best=a;id=h.w;sh=clamp(.42+.52*o.y+.35*(1.-r*r),0.,1.);}}return vec2(best,sh);}
   void main(){vec2 dr=normalize(vP.xz);float az=atan(vP.z,vP.x)/6.28318+.5,y=vP.y;
    float wv=(fb3(vP.xz*.012+7.)-.5)*36.+(vn(vec2(az*256.,y*.05))-.5)*5.;float w=y+wv;
    float grit=fb3(vec2(az*1024.,y*.60)),mott=fp(vec2(az*256.,w*.12+40.));
    // beds, from the frost line down
    vec3 c=mix(vec3(.0050,.0031,.0022),vec3(.0118,.0066,.0036),smoothstep(-12.,-30.,w));
    c=mix(c,vec3(.0072,.0045,.0032),smoothstep(-47.,-51.,w));c=mix(c,vec3(.0100,.0050,.0025),smoothstep(-66.,-73.,w));c=mix(c,vec3(.0036,.0031,.0034),smoothstep(-84.,-104.,w));
    float lam=vn(vec2(az*256.,w*.75+90.));c*=(.62+.55*mott)*(.74+.52*grit)*(.86+.28*lam);
    float seam=exp(-sq((w+49.)/1.1))*.6+exp(-sq((w+70.)/.8))*.4;c*=1.-.45*seam;
    float id;vec2 s1=stone(vec2(az*150.,y*.0925),150.,.34+.3*smoothstep(-46.,-56.,w)*smoothstep(-78.,-66.,w),id);vec3 st=mix(vec3(.0085,.0070,.0062),vec3(.0125,.0082,.0052),id);
    c=mix(c,st*(.35+1.35*s1.y)*(.8+.4*grit),s1.x*.85*smoothstep(-8.,-24.,y));
    #if STONES>1
    float id2;vec2 s2=stone(vec2(az*470.,y*.29),470.,.26,id2);c=mix(c,mix(vec3(.0085,.0075,.0072),vec3(.0135,.0086,.0050),id2)*(.35+1.3*s2.y),s2.x*.75*smoothstep(-6.,-18.,y));
    #endif
    // warmth of the roots on the earth straight behind them
    float side=acos(clamp(-dot(dr,uCamDir.xz),-1.,1.));float glow=exp(-side*side*11.)*exp(-sq((y+42.)/46.))*smoothstep(1600.,1860.,uYear)*(1.-.7*uHush);
    c*=1.+vec3(3.0,2.1,1.3)*glow;c*=mix(.50,1.,exp(-side*side*2.6));
    // a few mineral flecks that catch it
    vec2 gp=vec2(az*1280.,y*.80),gi=floor(gp);float gh=cell(gi,256.).w;if(gh>.988){vec2 o=fract(gp)-.5;float tw=.55+.45*sin(uTime*.5+gh*9000.);c+=mix(vec3(.9,.55,.22),vec3(.5,.8,.72),step(.997,gh))*smoothstep(.42,.0,length(o))*tw*(.012+.10*glow)*smoothstep(-8.,-20.,y);}
    c*=mix(1.,.30,smoothstep(-75.,-165.,y));c=mix(c,vec3(.0010,.0008,.0008),smoothstep(-150.,-270.,y));
    // seen from below, the beds rise into warm dark in a tall ragged band
    float dn=smoothstep(2.,-1.,cameraPosition.y);if(dn>0.)c=mix(c,deep(vP-cameraPosition,uCamDir,uYear,uHush),dn*smoothstep(-80.,-6.,y+(vn(vec2(az*256.,y*.16+60.))*.6+vn(vec2(az*512.,y*.32+20.))*.4-.5)*46.+wv*.35));
    c=mix(c,${HAZE},smoothstep(-5.,0.,y)*step(0.,cameraPosition.y));gl_FragColor=vec4(c,1.);}`}),-5.5);
 // snow
 {const g=new THREE.RingGeometry(0.01,262,q.low?80:170,q.low?48:92);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i),r=Math.hypot(x,z)/262,k=Math.pow(r,1.7)/(r||1);p.setXYZ(i,x*k,0,z*k)}
  const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,transparent:true,depthWrite:false,vertexShader:DRIFT+'varying vec3 vP,vN;void main(){vP=vec3(position.x,drift(position.xz),position.z);vec2 h=vec2(.4,0.);vN=vec3(vP.y-drift(position.xz+h.xy),.4,vP.y-drift(position.xz+h.yx));gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
   fragmentShader:NOISE+DEEP+DRIFT+`varying vec3 vP,vN;uniform float uTime,uHush,uYear,uGround;uniform vec3 uCamDir;void main(){float r=length(vP.xz);float under=step(cameraPosition.y,vP.y);
    vec2 w=vP.xz*mat2(.8,.6,-.6,.8);float g=fbm(vP.xz*.35),rp=fb3(w*vec2(.13,.30)+g*.5),rq=fb3((w+vec2(.7,.5))*vec2(.13,.30)+g*.5);
    vec3 v=cameraPosition-vP;float dist=length(v);v/=dist;float near=smoothstep(260.,60.,dist);vec3 n=normalize(normalize(vN)+vec3(rq-rp,0.,(rq-rp)*.7)*(1.+1.4*smoothstep(.3,.8,v.y))*near);
    float lit=max(0.,dot(n,normalize(vec3(.62,.42,-.62))));vec3 c=vec3(.0085,.0172,.0300)*(.70+.6*g)+vec3(.036,.056,.078)*lit*lit*1.7;
    // light from the trunk rakes across the drifts and dies away into blue
    float t=smoothstep(1700.,1905.,uYear)*(1.-.6*uHush);vec3 Lt=vec3(0.,7.,0.)-vP;float lw=max(0.,dot(n,normalize(Lt)));float pool=(exp(-r*.095)*1.5+exp(-r*.034)*.62)*t;
    c+=mix(vec3(.62,.36,.135),vec3(.60,.25,.085),smoothstep(8.,60.,r))*pool*(.22+1.15*lw)*(.66+.5*g);
    c+=vec3(.05,.12,.095)*exp(-sq((r-24.)/22.))*smoothstep(1890.,1960.,uYear)*.17*(1.-.6*uHush);
    vec2 sp=vP.xz*5.,si=floor(sp);float sh=cell(si,256.).z;if(sh>.985){float gl=pow(max(0.,sin(uTime*.45+sh*4000.)),10.);c+=mix(vec3(.8,.92,1.),vec3(1.,.8,.5),exp(-r*.06))*smoothstep(.45,0.,length(fract(sp)-.5))*gl*.55*smoothstep(95.,30.,dist);}
    c=mix(c,${HAZE}*1.25,smoothstep(70.,250.,r)*.92);
    float f=dot(vP.xz,uCamDir.xz),k=cut(vP.xz,uCamDir,uGround),over=smoothstep(.35,.8,abs(v.y));float a=mix(smoothstep(k+.25,k-.25,f),1.,over)*mix(1.,.90,exp(-r*.05));
    if(under>.5){vec3 dk=vec3(.0062,.0038,.0025)*(.6+.8*g)+vec3(.26,.115,.034)*pool*(.25+.5*g)*smoothstep(1.,9.,r);c=mix(dk,deep(-v,uCamDir,uYear,uHush),1.-exp(-dist*.0085));a=1.;}
    gl_FragColor=vec4(c,a);}`});const o=add(g,m,-4);o.name='snow';
  // the lip: thick snow curling over the frozen earth where the ground is cut away
  const S=q.low?180:380,sp=[],sx=[];for(let i=0;i<=S;i++){const u=i/S*2-1,s=Math.sign(u)*Math.pow(Math.abs(u),1.5)*250;sp.push(s,0,0,s,1,0);if(i<S){const k=i*2;sx.push(k,k+1,k+2,k+2,k+1,k+3)}}const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));lg.setIndex(sx);
  add(lg,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,transparent:true,depthWrite:false,vertexShader:DRIFT+`uniform vec3 uCamDir;uniform float uGround;varying vec3 vP;varying float vD;void main(){vec2 rt=vec2(-uCamDir.z,uCamDir.x);vec2 p=rt*position.x;p+=uCamDir.xz*cut(p,uCamDir,uGround);vD=position.y*13.-.35;vP=vec3(p.x,drift(p)-vD,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
   fragmentShader:NOISE+`varying vec3 vP;varying float vD;uniform float uYear,uHush;void main(){vec3 v=cameraPosition-vP;float dist=length(v);float over=smoothstep(.35,.8,abs(v.y/dist));float r=length(vP.xz);
    float g=fbm(vP.xz*.17+3.),g2=vn(vP.xz*.62+9.),fi=fb3(vec2(dot(vP.xz,vec2(1.,.83)),vP.y)*1.1);float th=.55+1.9*g*g2+.75*g+.35*(fi-.5);float aa=.10+dist*.0009;
    float t=smoothstep(1700.,1905.,uYear)*(1.-.6*uHush),warm=(exp(-r*.042)*1.15+exp(-r*.018)*.10)*t;
    float h=clamp(vD/th,0.,1.);vec3 snow=mix(vec3(.044,.074,.104),vec3(.0110,.0225,.0390),smoothstep(0.,1.,h));snow=mix(snow,snow*vec3(1.,.86,.62),min(1.,warm*1.4))+vec3(.50,.315,.125)*warm*(1.-.60*h);
    float below=max(0.,vD-th);vec3 soil=vec3(.0042,.0027,.0020)*(.6+.9*fi)+vec3(.060,.026,.009)*warm*(.4+fi);
    float body=smoothstep(th+aa,th-aa,vD);float a=max(body,exp(-below*.42)*.92*smoothstep(12.6,7.,vD));a*=smoothstep(-.35,-.15,vD)*(1.-over)*smoothstep(-2.,4.,cameraPosition.y);
    gl_FragColor=vec4(mix(soil,snow,body),a);}`}),-3.95)}
 // seen from deep among the roots, the foot of the trunk and the crown above it melt into the same warm dark, so nobody
 // looks up into the ribs of the trunk or sees leaves through the earth. Near the surface it all clears again, slowly.
 {const LOW='smoothstep(-7.,-17.,cameraPosition.y)';const g=new THREE.PlaneGeometry(2,2);add(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,depthTest:false,vertexShader:'varying vec3 vP;varying float vK;void main(){vec3 f=vec3(cameraPosition.x,0.,cameraPosition.z);float l=max(length(f),1e-3);f/=l;vP=vec3(f.z,0.,-f.x)*position.x*95.+vec3(0.,32.+position.y*46.,0.);vK=smoothstep(35.,75.,l)*'+LOW+';gl_Position=vK<=0.?vec4(9.):projectionMatrix*viewMatrix*vec4(vP,1.);}',
  fragmentShader:NOISE+DEEP+`varying vec3 vP;varying float vK;uniform vec3 uCamDir;uniform float uYear,uHush;void main(){float x=length(vP.xz),n=vn(vec2(vP.x-vP.z,vP.y*1.4)*.3+60.)-.5;
   float foot=smoothstep(-10.5,-1.,vP.y+n*3.5-x*x*.014)*smoothstep(1780.,1870.,uYear)*smoothstep(26.,12.,x);float a=max(foot,smoothstep(-1.,6.,vP.y+n*3.+6.*smoothstep(22.,48.,x))*smoothstep(94.,70.,x))*vK;
   vec3 c=deep(vP-cameraPosition,uCamDir,uYear,uHush);c+=vec3(.040,.021,.009)*exp(-x*x*.018-sq((vP.y+2.)/6.))*(1.-.7*uHush)*smoothstep(1780.,1870.,uYear);gl_FragColor=vec4(c,a);}`}),2.5);
  // the lights up there go too: an unseen lid sinks down through the crown as the view goes deeper
  const lid=new THREE.CircleGeometry(100,q.low?32:64).rotateX(-Math.PI/2);const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,transparent:true,depthWrite:true,vertexShader:'void main(){float k='+LOW+';gl_Position=k<=0.?vec4(9.):projectionMatrix*viewMatrix*vec4(position.x,mix(75.,7.,k),position.z,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.);}'});m.colorWrite=false;add(lid,m,2.6)}
 // the forest at the foot of the ranges: rows of firs, dusted with snow
 (q.low?[[256,9.5,520],[246,8,430]]:[[257,10,640],[249,9,560],[239,7.5,470]]).forEach(([R,H,N],k)=>{add(new THREE.CylinderGeometry(R,R,H*1.35+3,128,1,true).translate(0,(H*1.35+3)/2-3,0),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,transparent:true,depthWrite:false,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=cameraPosition.y<-1.?vec4(9.):projectionMatrix*viewMatrix*vec4(position,1.);}',
   fragmentShader:NOISE+`varying vec3 vP;void main(){if(length(cameraPosition.xz)>${(R*.8).toFixed(1)}&&dot(vP.xz,cameraPosition.xz)>0.)discard;float u=(atan(vP.z,vP.x)/6.28318+.5)*${N.toFixed(1)};float i=floor(u);float cw=${(TAU*R/N).toFixed(4)};float al=0.;vec3 c=vec3(0.);float px=length(cameraPosition-vP)*.00095;
    for(int j=-1;j<=1;j++){float id=mod(i+float(j),${N.toFixed(1)});vec4 hs=texelFetch(tN,ivec2(int(id)&255,(int(id)>>8)+${k*8}),0);float h1=hs.x,h2=hs.y;float grove=vn(vP.xz*.028+${(k*13.7).toFixed(1)});float hh=${H.toFixed(1)}*(.40+.75*h1)*smoothstep(.22,.62,grove)*1.12;if(hh<1.2)continue;
     float x=(u-i-float(j)-.5-(h2-.5)*.7)*cw;float y=(vP.y+1.6)/hh;if(y>1.)continue;float tier=fract(y*(6.+3.*h2));float hw=hh*(.15+.05*h2)*pow(max(0.,1.-y),.82)*(1.12-.42*tier);float a=smoothstep(px,-px,abs(x)-hw)*smoothstep(1.,.985,y);
     float dust=smoothstep(.55,.05,tier)*smoothstep(-.6,.9,x/max(hw,.05))*(.35+.65*h1);vec3 t=vec3(.0016,.0032,.0045)+vec3(.0150,.0240,.0310)*dust*dust;c=mix(c,t,a);al=max(al,a);}
    if(al<.01)discard;c=mix(c/max(al,.01)*al,${HAZE}*1.2,${(.15-k*.06).toFixed(2)}+.45*smoothstep(4.,-2.,vP.y));gl_FragColor=vec4(c,al*smoothstep(-2.6,-.4,vP.y)*smoothstep(-1.,3.,cameraPosition.y));}`}),-3.9+k*.02)});
 // mist lying along the treeline
 (q.low?[[236,13]]:[[252,19],[231,12]]).forEach(([R,H],k)=>add(new THREE.CylinderGeometry(R,R,H+5,96,1,true).translate(0,(H+5)/2-5,0),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,transparent:true,depthWrite:false,vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=cameraPosition.y<-1.?vec4(9.):projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:NOISE+`varying vec3 vP;uniform float uTime,uHush;void main(){if(length(cameraPosition.xz)>${(R*.8).toFixed(1)}&&dot(vP.xz,cameraPosition.xz)>0.)discard;float y=(vP.y+5.)/${(H+5).toFixed(1)};float f=fbm(vP.xz*.027+vec2(uTime*${k?"-.010":".014"}+${(k*5).toFixed(1)},uTime*.004)+normalize(vP.xz)*y*1.5);float top=.42+.75*(f-.25);float a=smoothstep(top,top-.42,y)*smoothstep(0.,.16,y)*(.35+.9*f);
   vec3 c=mix(${HAZE}*1.25,vec3(.0205,.0315,.0385),smoothstep(.32,.72,f));gl_FragColor=vec4(c,a*.50*smoothstep(-1.,3.,cameraPosition.y)*(1.-.4*uHush));}`}),-3.85+k*.1));
 // and a little more drifting across the valley
 {const n=q.low?6:14,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const p=[],s=[];for(let i=0;i<n;i++){const a=i/n*6.2832+rand(),r=34+rand()*90;p.push(Math.cos(a)*r,1.4+rand()*2.2,Math.sin(a)*r);s.push(30+rand()*34,2.6+rand()*3,rand(),.5+rand()*.5)}g.setAttribute('iPos',new THREE.InstancedBufferAttribute(new Float32Array(p),3));g.setAttribute('iS',new THREE.InstancedBufferAttribute(new Float32Array(s),4));
  add(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec3 iPos;attribute vec4 iS;uniform float uTime;uniform vec3 uCamDir;varying vec2 vU;varying vec2 vS;varying float vW;void main(){vec3 c=iPos;c.x+=sin(uTime*.03+iS.z*30.)*9.;vec4 mv=viewMatrix*vec4(c,1.);float d=-mv.z;mv.xy+=position.xy*iS.xy;vU=position.xy;vW=exp(-length(c.xz)*.028);vS=vec2(iS.z,iS.w*smoothstep(8.,40.,d)*smoothstep(12.,-14.,dot(c.xz,uCamDir.xz)));gl_Position=projectionMatrix*mv;}',
   fragmentShader:NOISE+'varying vec2 vU;varying vec2 vS;varying float vW;uniform float uTime,uHush;void main(){float f=fbm(vec2(vU.x*2.2+vS.x*40.+uTime*.02,vU.y*1.2+vS.x*9.));float a=smoothstep(1.,.1,length(vU))*smoothstep(.25,.8,f);gl_FragColor=vec4((vec3(.010,.0175,.0225)+vec3(.030,.014,.003)*vW)*a*vS.y*smoothstep(-6.,2.,cameraPosition.y)*(1.-.5*uHush),1.);}'}),4)}
 // soft light behind the tree, so it stands out from the night: starlight behind the crown, embers behind the roots
 {const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const k=q.spread;g.setAttribute('iPos',new THREE.InstancedBufferAttribute(new Float32Array([0,29,0, 0,13,0, 0,-16,0]),3));g.setAttribute('iS',new THREE.InstancedBufferAttribute(new Float32Array([86*k,58,1888,1, 44*k,32,1872,1, 78*k,44,1600,0]),4));g.setAttribute('iC',new THREE.InstancedBufferAttribute(new Float32Array([.030,.066,.060, .150,.082,.030, .060,.0235,.0062]),3));
  add(g,new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 iPos,iC;attribute vec4 iS;uniform float uYear,uHush,uFocus;varying vec2 vU;varying vec3 vC;void main(){vec4 mv=viewMatrix*vec4(iPos,1.);mv.xy+=position.xy*iS.xy;vU=position.xy;float over=smoothstep(-12.,4.,cameraPosition.y);vC=iC*${(.55+.45*q.spread).toFixed(2)}*smoothstep(iS.z-10.,iS.z+mix(230.,70.,iS.w),uYear)*(1.-.75*uHush)*smoothstep(45.,150.,uFocus)*mix(1.,over,iS.w);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:'varying vec2 vU;varying vec3 vC;void main(){float d=length(vU);float v=pow(max(0.,1.-d),2.);gl_FragColor=vec4(vC*v,1.);}'}),-3)}
 // falling snow
 {const n=q.low?420:1300,p=[],a=[];for(let i=0;i<n;i++){p.push((rand()-.5)*150,rand()*78,(rand()-.5)*150);a.push(rand(),rand())}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(a,2));
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec2 aS;uniform float uTime,uH,uCalm;varying float vA;void main(){vec3 p=position;float t=uTime*uCalm;p.y=mod(p.y-t*(.55+aS.x*.8),78.);p.x+=sin(t*.3+aS.y*40.)*1.6+t*.35;p.z+=cos(t*.24+aS.x*40.)*1.6;p.x=mod(p.x+75.,150.)-75.;vec4 mv=viewMatrix*vec4(p,1.);float d=-mv.z;gl_Position=projectionMatrix*mv;gl_PointSize=clamp((.13+.15*aS.y)*uH/d,1.6,uH*.010);vA=smoothstep(0.,3.,p.y)*smoothstep(78.,66.,p.y)*smoothstep(1.5,9.,d)*(.26+.5*aS.x)*mix(1.,.45,smoothstep(60.,190.,d))*smoothstep(-.5,2.5,cameraPosition.y);if(vA<=0.)gl_Position=vec4(9.);}`,fragmentShader:'varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.62,.74,.76)*vA*pow(max(0.,1.-d),1.5),1.);}'});
  guard(m);const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=7;own.push(g,m);G.add(o);G.snowfall=o}
 // the rings of the years
 const rings=[],top=drawn(LAST);let years=[];
 // round years this family lived through, never closer together than their names can stand
 if(LAST-START>=10)for(let most=11;most>1;most--){years=tidyYears(START-1,LAST,most).map(y=>({y,d:drawn(y),h:yOf(drawn(y))}));if(years.every((y,i)=>!i||y.h-years[i-1].h>2.6))break}
 {const g=new THREE.BufferGeometry(),p=[],a=[],ix=[];const S=180;years.forEach(({y,d})=>{const r=ringR(d,q.spread),yy=surf(d,r/q.spread);const o=p.length/3;rings.push({y,d,r,h:yy});for(let i=0;i<S;i++){const t=i/S*6.28318;p.push(Math.cos(t)*r,yy,Math.sin(t)*r);a.push(d,t);ix.push(o+i,o+(i+1)%S)}});g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aY',new THREE.Float32BufferAttribute(a,2));g.setIndex(ix);
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'attribute vec2 aY;uniform float uYear,uRings;uniform vec3 uCamDir;varying float vA;varying float vY;varying float vT;void main(){float side=dot(normalize(position.xz),vec2(-uCamDir.z,uCamDir.x));vA=(smoothstep(.84,1.,side)*.95+.02)*uRings*(.35+.65*step(aY.x,uYear+1.))*(1.+2.*exp(-abs(aY.x-uYear)*.12));vY=aY.x;vT=aY.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying float vA,vY,vT;void main(){vec3 c=mix(vec3(.8,.36,.1),vec3(.42,.66,.6),smoothstep(1830.,1910.,vY));gl_FragColor=vec4(c*vA*.30*.8,1.);}'});
  guard(m);const o=new THREE.LineSegments(g,m);o.frustumCulled=false;o.renderOrder=3;own.push(g,m);G.add(o)}
 // the growing edge of time, seen only while the tree grows
 const sweep=add(new THREE.RingGeometry(.02,1,96,6).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying float vR;void main(){vR=length(position.xz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:NOISE+'varying float vR;uniform float uGrow,uYear,uFocus;void main(){float e=exp(-sq((vR-.965)/.012))*.75+smoothstep(.35,.96,vR)*smoothstep(1.,.96,vR)*.10;vec3 c=mix(vec3(1.,.42,.1),vec3(.45,.9,.75),smoothstep(1840.,1920.,uYear));gl_FragColor=vec4(c*e*.30*uGrow*smoothstep(25.,110.,uFocus),1.);}'}),3);
 return{group:G,years:rings,sweep,setSweep(y){y=Math.min(y,Math.max(top,1895));const r=ringR(y,q.spread);sweep.scale.set(r,1,r);sweep.position.y=surf(y,r/q.spread)},dispose(){own.forEach(o=>o.dispose())}}}

// embers rise along the real root lines and gather in the trunk
export function makeEmbers(U,curves,q,rand){const n=Math.round((q.low?260:800)*Math.min(1,.12+curves.length/90)),p0=[],p1=[],p2=[],a=[];for(let i=0;i<n;i++){const c=curves[Math.floor(rand()*curves.length)],t=rand()*.7;const A=c.getPoint(t),B=c.getPoint(Math.min(1,t+.3));const j=()=>(rand()-.5)*2.2;p0.push(A.x+j(),A.y+j(),A.z+j());p1.push(B.x+j(),B.y+1+j(),B.z+j());a.push(rand(),rand(),rand())}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p0,3));g.setAttribute('aE',new THREE.Float32BufferAttribute(p1,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(a,3));
 const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`attribute vec3 aE,aS;uniform float uTime,uH,uHush,uYear,uCalm,uYearY;varying vec3 vC;void main(){float t=fract(uTime*uCalm*(.018+.03*aS.x)+aS.y);vec3 p=mix(position,aE,t);p+=vec3(sin(uTime*.5+aS.z*40.),sin(uTime*.37+aS.x*40.),cos(uTime*.44+aS.y*40.))*.45;vec4 mv=viewMatrix*vec4(p,1.);float d=-mv.z;gl_Position=projectionMatrix*mv;gl_PointSize=clamp((.14+.20*aS.z*aS.z)*uH/d,2.,uH*.012);float f=sin(t*3.14159);vC=mix(vec3(1.,.30,.05),vec3(1.,.62,.24),aS.x)*f*(.6+1.4*aS.z*aS.z)*(.7+.3*sin(uTime*3.*aS.x+aS.y*50.))*smoothstep(1.,6.,d)*(1.-.75*uHush)*smoothstep(3.,-1.,p.y-uYearY);}`,fragmentShader:'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*pow(max(0.,1.-d),2.)*1.3,1.);}'});
 guard(m);const o=new THREE.Points(g,m);o.frustumCulled=false;o.renderOrder=6;return o}
