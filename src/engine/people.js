// People as living lights, and the leaves that gather round them.
import * as THREE from 'three';
import {TIME_GLSL,SAFE_GLSL} from './limbs.js';
const quad=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);return g};
// a leaf blade: folded along its middle and bowed towards the tip
const blade=low=>{const g=new THREE.InstancedBufferGeometry(),p=[],ix=[],ys=[-1,1];for(const y of ys)for(const x of[-1,0,1])p.push(x,y,0);for(let j=0;j<ys.length-1;j++)for(let i=0;i<2;i++){const a=j*3+i;ix.push(a,a+1,a+4,a,a+4,a+3)}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g};
const HEAD=TIME_GLSL+`uniform vec2 uLeaf;uniform float uYear,uTime,uPx,uFocus,uGrow,uSel,uWave,uHush;uniform sampler2D uPeople;uniform vec2 uPeopleSize;
 vec4 st(float i){i+=.5;return texture2D(uPeople,vec2(mod(i,uPeopleSize.x)/uPeopleSize.x,(floor(i/uPeopleSize.x)+.5)/uPeopleSize.y));}`;
export function makePeople(U,cap){const g=quad();const pos=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3),a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4),b=new THREE.InstancedBufferAttribute(new Float32Array(cap*2),2);g.setAttribute('iPos',pos);g.setAttribute('iA',a);g.setAttribute('iB',b);g.instanceCount=0;
 const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:HEAD+`
 attribute vec3 iPos;attribute vec4 iA;attribute vec2 iB;varying vec2 vU;varying vec3 vC;varying vec4 vQ;varying float vPx;
 void main(){vec4 s=st(iB.x);float age=uYear-iA.x;float live=smoothstep(-.4,4.,age)*s.b;vec3 p=iPos+sway(iPos,uTime);vec4 mv=viewMatrix*vec4(p,1.);float d=max(-mv.z,.05);
  float birth=exp(-max(age,0.)*.3)*step(-.4,age)*uGrow;float br=1.+.09*sin(uTime*(.55+iA.w*.5)+iA.w*40.);float beat=beatAt(iPos,uWave)*(1.-.8*uHush);
  float sz=iA.y*(1.+s.g*.32+birth*1.1);float px=max(sz,uPx*d*(1.5+1.7*iA.z));float cov=clamp(sz/px,.35,1.);px=min(px,uPx*d*34.);
  mv.xy+=position.xy*px*3.6*live;vec4 near=projectionMatrix*(mv+vec4(0.,0.,min(d*.3,1.1+iA.y*1.2+s.g*1.6),0.));vU=position.xy;
  float low=iB.y>.5?.46+.14*sin(uTime*.7+iA.w*30.):1.;
  float fog=mix(1.,exp(-max(0.,d-uFocus)*fogK(uFocus)),.92);vC=timeColor(iA.x);vQ=vec4((1.+.75*smoothstep(50.,130.,d))*s.r*low*br*fog*cov*(1.+beat*.75)*smoothstep(1.,3.5,d),s.g+birth*1.5,iA.z,live);vPx=px/(uPx*d);gl_Position=projectionMatrix*mv;gl_Position.z=near.z/max(near.w,.01)*gl_Position.w;if(live<.01)gl_Position=vec4(9.);}`,
 fragmentShader:SAFE_GLSL+`varying vec2 vU;varying vec3 vC;varying vec4 vQ;varying float vPx;
 void main(){float d=length(vU);if(d>1.)discard;float e=1./max(vPx*3.6,.01);
  // a cut stone: a small bright heart with a clean edge, and a soft light round it
  float rc=max(.060,e*1.05),aa=max(e*.9,.010);float core=1.-smoothstep(rc-aa*.6,rc+aa,d);float hot=exp(-d*d/(rc*rc*.30));float k=1.-d;
  float halo=k*k*(.0085/(d*d+.0085));float air=k*k*k;
  vec3 wh=mix(vec3(1.,.80,.50),vec3(.95,1.,.96),smoothstep(.75,.35,vC.r/(vC.r+vC.g+vC.b+.001)*1.4));vec3 c=mix(vC,wh,(.45+.45*hot)*smoothstep(.10,.85,vQ.x))*core*(.78+.72*hot)*(.72+.6*vQ.z)+mix(vC,wh,.18)*halo*(.34+.34*vQ.z)+vC*air*(.050+.13*vQ.z);
  c*=1.+vQ.y*.55;c+=vC*air*vQ.y*.16;gl_FragColor=safe(vec4(c*vQ.x,1.),8.);}`});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=6;
 mesh.set=(i,p,year,size,rank,seed,low)=>{pos.setXYZ(i,p.x,p.y,p.z);a.setXYZW(i,year,size,rank,seed);b.setXY(i,i,low?1:0);pos.needsUpdate=a.needsUpdate=b.needsUpdate=true;g.instanceCount=Math.max(g.instanceCount,i+1)};return mesh}

// Leaves are small panes of light. They hide what is behind them, so the crown has a front and a back.
// Each knows where its own person stands (l.lp), and glows when that light shines through it.
export function makeLeaves(U,list,cover=true,low=false){const g=blade(low),n=list.length,p=new Float32Array(n*3),a=new Float32Array(n*4),b=new Float32Array(n*4),c=new Float32Array(n*4);list.forEach((l,i)=>{p.set(l.p,i*3);a.set([l.year,l.size,l.i,l.seed],i*4);b.set(l.rot,i*4);const o=l.lp||l.p;c.set([o[0]-l.p[0],o[1]-l.p[1],o[2]-l.p[2],l.up??.6],i*4)});g.setAttribute('iPos',new THREE.InstancedBufferAttribute(p,3));g.setAttribute('iA',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('iR',new THREE.InstancedBufferAttribute(b,4));g.setAttribute('iL',new THREE.InstancedBufferAttribute(c,4));g.instanceCount=n;
 const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,blending:THREE.NoBlending,depthWrite:true,alphaToCoverage:cover,side:THREE.DoubleSide,vertexShader:HEAD+`
 attribute vec3 iPos;attribute vec4 iA,iR,iL;varying vec2 vU;varying vec3 vC,vN,vX,vL,vV,vF;varying vec4 vK;varying float vA,vE;
 vec3 rot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
 void main(){vec4 s=st(iA.z);float live=smoothstep(1.,12.,uYear-iA.x)*s.b;float fl=sin(uTime*(.7+iA.w*.8)+iA.w*50.);vec4 q=normalize(iR+vec4(0.,fl*.10,fl*.07,0.));
  vec3 c0=iPos+sway(iPos,uTime);float d0=max(-(viewMatrix*vec4(c0,1.)).z,.05);float cl=mix(.50,1.,smoothstep(14.,70.,d0))*smoothstep(uFocus*.10,uFocus*.45,d0);cl*=1.-uSel*(1.-smoothstep(60.,110.,uFocus))*(1.-smoothstep(.3,.9,s.r))*(1.-smoothstep(.45,.88,d0/max(uFocus-5.,1.)));float sz=max(iA.y*cl,uPx*d0*1.7*step(.02,cl));
  float bow=position.y*position.y;vec3 lp=vec3(position.x*.46,position.y,abs(position.x)*.16-bow*.16)*sz*live;vN=rot(q,normalize(vec3(0.,.30*position.y,1.)));vX=rot(q,vec3(1.,0.,0.));vec3 p=c0+rot(q,lp);vec4 mv=viewMatrix*vec4(p,1.);float d=max(-mv.z,.05);
  vV=cameraPosition-p;vL=iL.xyz+c0-p;vU=position.xy;float up=iL.w,r2=dot(iL.xyz,iL.xyz);
  float amber=exp(-length(iPos-vec3(0.,13.,0.))/uLeaf.x)*1.35,gold=step(iA.w,.085);vec3 cool=timeColor(max(iA.x+8.,uLeaf.y));cool=mix(cool,vec3(.60,.95,.84),step(.72,iA.w)*.45);cool=mix(cool,cool*vec3(.86,1.02,.80),fract(iA.w*17.)*.6);
  vC=mix(cool,vec3(1.,.63,.24),clamp(max(amber,gold*.92),0.,.92));
  float glint=pow(max(0.,sin(uTime*.30+iA.w*90.)),40.);float far=smoothstep(45.,150.,d0),beat=beatAt(iPos,uWave)*(1.-.8*uHush);
  vK=vec4((.050+.10*up+far*(.02+.27*up*up)+amber*.20+glint*.45*far+uGrow*.42*(1.-smoothstep(4.,26.,uYear-iA.x)))*(1.+beat*.7),1.35/(1.+r2*.55)*(.6+.4*s.r)*(1.+s.g*.25)*(1.-.45*far),up,far);
  float fog=exp(-max(0.,d-uFocus)*fogK(uFocus));vF=vec3(fog,mix(.13,1.,s.r),0.);
  vE=clamp(iA.y*cl/(uPx*d*5.)-.25,0.,1.);vA=clamp(iA.y/max(sz,1e-4)+.25,0.,1.);gl_Position=projectionMatrix*mv;if(live<.01)gl_Position=vec4(9.);}`,
 fragmentShader:SAFE_GLSL+`varying vec2 vU;varying vec3 vC,vN,vX,vL,vV,vF;varying vec4 vK;varying float vA,vE;
 void main(){float y=clamp(vU.y*.5+.5,0.,1.),e=abs(vU.x);float w=sin(pow(max(y,1e-5),.74)*3.14159)*(1.08-.42*y)+.035*step(y,.5);w=max(w,.002);float fw=max(fwidth(e),.001);float a=(1.-smoothstep(w-fw,w+fw*.5,e))*vA;if(a<.06)discard;
  vec3 V=sn(vV),N=sn(vN);N=sn(N-sn(vX)*sign(vU.x)*.34*(1.-smoothstep(0.,.25,fw)));if(dot(N,V)<0.)N=-N;vec3 L=sn(vL+1e-4);float dl=dot(N,L);
  float mid=(1.-smoothstep(.02,.055+fw,e))*vE;float sv=abs(fract((y-e*.30)*7.)-.5)*2.;float side=smoothstep(.80,.98,sv)*smoothstep(w,w*.35,e)*vE*(1.-smoothstep(.12,.35,fw));
  float front=max(dl,0.),back=max(-dl,0.);vec3 deep=vC*vC*(1.1)+vC*.12;
  float sky=.55+.45*N.y;vec3 col=vC*vK.x*(.55+.9*sky)+vC*vK.w*vK.z*abs(dot(N,V))*.20;
  col+=vC*front*vK.y*.42;col+=mix(deep,vC,.45)*pow(max(back,1e-5),.7)*vK.y*1.05*(1.-.45*side-.25*mid);
  vec3 Hh=sn(V+normalize(vec3(-.5,.8,.35)));col+=vec3(.55,.72,.70)*pow(max(dot(N,Hh),0.),26.)*.20*vE;
  col*=1.+mid*.75+side*.22*front;col*=mix(1.,.80+.20*smoothstep(w,w-.30,e),vE);
  gl_FragColor=safe(vec4(mix(vec3(.006,.012,.014),col*vF.y,vF.x),a),8.);}`});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=1;return mesh}
