import * as THREE from 'three';
const mount=document.getElementById('world'),motion=matchMedia('(prefers-reduced-motion: reduce)');
// v26: `lights` (0..1) is the story's own nightfall in the last chapter; `train` (0..2) and `panels` (0..1) drive the
// train's arrival and departure and the platform panels lighting up (see CityJourney.tsx). They are eased here.
const state={progress:0,night:/[?&]night\b/.test(location.search),playing:parent===window&&!motion.matches&&!/[?&]poster\b/.test(location.search),visible:true,reduced:motion.matches,campaign:'brand',lights:0,train:0,panels:0};
// Phones and low-powered devices get smaller textures and shadow maps, fewer surrounding blocks and no clearcoat.
// ?quality=low|high overrides the guess (for checking both on one machine).
const quality=new URLSearchParams(location.search).get('quality');
// perf: integrated laptop GPUs (Intel UHD/Iris, AMD Radeon integrated) and phone GPUs get the lighter tier on any
// screen size. Measured on Intel UHD at 1440x900: 32 ms a frame on the full tier, 21.5 ms on the lighter one.
const weakGPU=gl=>{try{const d=gl.getExtension('WEBGL_debug_renderer_info'),name=String(gl.getParameter(d?d.UNMASKED_RENDERER_WEBGL:gl.RENDERER));return /Intel(?!.*Arc)|Radeon(TM) Graphics|Radeon Vega|Vega d|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Microsoft Basic/i.test(name);}catch{return false;}};
let low=quality?quality==='low':innerWidth<=700||(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
// v25: early evening. The sun sits lower (about 16° up, from the same side) and warmer, so faces glow gold and shadows
// run long; the sky deepens to blue and a blue fill light tints the shade (see `evening` in realism.js).
const SUN=new THREE.Vector3(100,48,130),SUN_TARGET=new THREE.Vector3(10,0,-2),DAY_SUN='#ffc890';
// v21: a stronger sun against less sky fill, so shade reads as shade; the neutral tone curve keeps brand colours true.
const LIGHT={sky:.42,sun:3.6,fill:.34};
// ?poster draws the opening view once and holds it (for the still the home page shows while the city loads).
const POSTER=/[?&]poster\b/.test(location.search);
// v27: ?still (with ?debug) draws at the screen's full resolution with no governor, for the chapter stills.
const EXACT=POSTER||/[?&]still\b/.test(location.search);
let renderer,scene,camera,world,life=null,fallback,fallbackLoading=false,sky,sun,fill,mode='fallback',gov=null,painted=false,chained=false;
// v27: the drawing resolution the governor asks for, the one in use, when the camera last travelled, and whether the
// page has been told that this device cannot keep up.
let ratioGoal=1,ratioShown=0,movedAt=0,warned=false;
// v27: while the city is being put together the page keeps sending the story. Each message marks the visitor as busy
// scrolling, and the city's building steps each wait for a pause (see `quiet`), so the page stays smooth meanwhile.
let lastInput=0;
addEventListener('message',event=>{if(event.source===parent&&event.data?.type==='ad-journey-state'&&event.data.requestReady!==true)lastInput=performance.now();});
const quiet=()=>new Promise(done=>{const from=performance.now(),check=()=>{const now=performance.now();if(now-lastInput>240||now-from>4000)done();else setTimeout(check,80);};setTimeout(check,0);});
// v27: format tags (world.js) are small labels laid over the picture while a shot holds.
const tagLayer=document.getElementById('tags'),tagEls=[],tagPoint=new THREE.Vector3();
// The parts of the frame the page's own card and buttons cover, each as [left, top, right, bottom] shares of the frame
// (sent by the page; tags keep out of them).
let clear=null;
// The eased story state: the night level actually shown, and the moments as they are drawn.
let nightShown=state.night?1:0,nightApplied=-1;const shown={train:0,panels:0};
// (declared before the top-level await below: a frame can run while the city's modules are still loading)
const dayColour=new THREE.Color(DAY_SUN),nightColour=new THREE.Color('#9abbd2'),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// The opening glide: the camera starts a little further out and higher, and settles into the first view.
let intro=/[?&]settled\b/.test(location.search)?0:1; // ?settled (checks): start at the settled opening view
let current=0,elapsed=0,last=0,raf=0,dirty=true,pageVisible=!document.hidden,drawn=0,frames=0;
let orbit={yaw:0,pitch:0},wanted={yaw:0,pitch:0},drag=null,orbitAnchor=0;
const p=new THREE.Vector3(),target=new THREE.Vector3(),temp=new THREE.Vector3(),spherical=new THREE.Spherical();
function visible(){return pageVisible&&state.visible;}
function request(){dirty=true;if(!raf&&visible())raf=requestAnimationFrame(tick);}
// `painted` rides along, so a page that started listening after the first frame still learns of it.
function acknowledge(){document.documentElement.dataset.renderer=mode;parent.postMessage({type:'ad-journey-ready',renderer:mode,painted},location.origin);}
// v26: the illustrated fallback loads only when it is needed (it used to load with every visit).
function fallbackMode(){
 if(fallback||fallbackLoading)return;fallbackLoading=true;
 try{world?.dispose?.();}catch(error){console.warn(error);}world=null;
 if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null;}
 mode='fallback';
 import('./fallback.js?v=30').then(({createFallback})=>{fallback=createFallback(mount,0);fallback.setProgress?.(state.progress);apply();request();acknowledge();}).catch(error=>console.warn('The illustrated city could not load.',error));
}
try{
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{alpha:false,antialias:true,failIfMajorPerformanceCaveat:true});
 if(context&&!quality&&weakGPU(context))low=true;
 if(context){
  renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.25));renderer.setSize(innerWidth,innerHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;mount.appendChild(renderer.domElement);
  // Lighter tier (v19): the sun's shadow map is drawn once and kept; traffic and the train carry soft contact
  // shadows there instead, so a phone draws the city once per frame, not twice. (Photo trees that arrive late
  // ask for one more shadow pass themselves.) v27: that one map is 2048 px on phones (1024 before), so the kept
  // shadows have clean edges at no cost per frame.
  // perf: every tier now keeps the drawn shadow map. Redrawing a 4096 px soft shadow map each frame cost about 8x the
  // city itself on a laptop GPU (24.6 ms vs 3.1 ms a frame on Intel UHD); moving things carry contact shadows instead.
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  scene=new THREE.Scene();scene.userData.invalidate=request;
  camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,1,6000);
  // Daylight: a warm sun with soft shadows, sky light from above, and the sky itself as the reflection.
  sky=new THREE.HemisphereLight('#b3c6ea','#6b5948',LIGHT.sky);scene.add(sky);
  sun=new THREE.DirectionalLight(DAY_SUN,LIGHT.sun);sun.position.copy(SUN_TARGET).add(SUN);sun.target.position.copy(SUN_TARGET);sun.castShadow=true;sun.shadow.mapSize.set(low?2048:4096,low?2048:4096);
  Object.assign(sun.shadow.camera,{left:-118,right:118,top:118,bottom:-118,near:1,far:460});sun.shadow.bias=-.00025;sun.shadow.normalBias=low?.07:.045;scene.add(sun);scene.add(sun.target);
  fill=new THREE.DirectionalLight('#a9bde6',LIGHT.fill);fill.position.set(-80,60,-90);scene.add(fill);
  const [{createLook},{createWorld},{createLife}]=await Promise.all([import('./realism.js?v=30'),import('./world.js?v=30'),import('./life.js?v=30')]);
  // v27: three building steps (look, city, life), each after a pause in scrolling. Nothing is drawn until all three
  // are in place, so the first picture is complete.
  await quiet();
  const t0=performance.now(),look=createLook(THREE,scene,renderer,{low,sun:SUN,warm:true,evening:true,envIntensity:.5,bakeShadows:true,liteSky:low&&!/[?&]sky=map\b/.test(location.search)}),t1=performance.now();
  await quiet();
  const t2=performance.now(),built=createWorld(THREE,scene,look);look.applyCityShadows?.(scene);const t3=performance.now();
  await quiet();
  // v23: flamingos, kites and fishing boats, and the sea front's night lights (life.js); the city stands without them.
  let alive=null;try{alive=createLife(THREE,scene,look,{low});}catch(error){console.warn('City life is unavailable.',error);}
  world=built;life=alive;mode='webgl';
  for(const tag of world.tags||[]){if(!tagLayer)break;const el=document.createElement('span');el.className='tag';el.textContent=tag.label;tagLayer.appendChild(el);tagEls.push({el,on:false,at:''});}
  // v19: the drawing resolution follows the device (see governor() in realism.js). v27, phones: up to 1.5 device
  // pixels (1.2 before) and never below 1 (0.65 before), starting in the middle; a phone that cannot hold that tells
  // the page, which shows the chapter stills instead of a blurred city.
  {// v27, phones: up to twice the screen's points where the phone keeps up (it was 1.5), starting at 1.5 on stronger phones.
   const top=EXACT?devicePixelRatio:Math.min(devicePixelRatio,1.5),strong=(navigator.hardwareConcurrency||4)>=8&&(navigator.deviceMemory||8)>=8;
   gov=look.governor?.({max:top,min:EXACT?top:Math.min(innerWidth<=700?1:.75,top),start:EXACT?top:Math.min(low?(strong&&innerWidth<=700?1.25:1):1.25,top),apply:r=>{ratioGoal=r;},onChange:request})||null;if(!gov)ratioGoal=top;}
  document.documentElement.dataset.build=`${Math.round(t1-t0)}+${Math.round(t3-t2)}+${Math.round(performance.now()-t3)}ms`;
  if(/[?&]debug\b/.test(location.search))window.__city={THREE,renderer,scene,camera,look,world,life,set:receive,get gov(){return gov;},get ratio(){return ratioShown;}};
  // Compile the shaders before the first frame (in parallel where the browser can), and let the photo trees and
  // people arrive, so the first picture is complete and the page does not stall.
  try{await Promise.all([renderer.compileAsync?.(scene,camera),look.spritesReady()]);}catch{/* the first frame compiles them instead */}
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();fallbackMode();},{once:true});
 }else fallbackMode();
}catch(error){console.warn('Interactive city is using its illustrated fallback.',error);fallbackMode();}
function nightWanted(){return Math.max(state.night?1:0,Math.max(0,Math.min(1,state.lights||0)));}
// v26: the night level (0..1) eases in over about a second and a half, whether it comes from the Night view button or
// from the story's last chapter: the sky darkens, the windows and lamps come up, then the boards glow.
function applyNight(n){
 nightApplied=n;document.body.classList.toggle('night',n>.5);
 if(fallback){fallback.setNight(n>.5);return;}
 if(!world)return;const L=(a,b)=>a+(b-a)*n;
 sky.intensity=L(LIGHT.sky,.25);sun.intensity=L(LIGHT.sun,.35);fill.intensity=L(LIGHT.fill,.5);
 sun.color.copy(dayColour).lerp(nightColour,n);renderer.toneMappingExposure=L(1,1.12);world.setNight(n);life?.setNight(n);
}
function apply(){
 const playing=state.playing&&visible();
 if(fallback){fallback.setCampaign(state.campaign);fallback.setPlaying?.(playing);}
 if(world){world.setCampaign(state.campaign);world.setPlaying?.(playing);}
 if(state.reduced||!painted||nightApplied<0){nightShown=nightWanted();applyNight(nightShown);}
 if(!visible()){if(raf)cancelAnimationFrame(raf);raf=0;last=0;chained=false;}else request();
}
// Portrait screens get a wider lens, so the city keeps its width (each shot's lens is set per frame in tick()).
function size(){if(renderer){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.clearViewOffset();camera.updateProjectionMatrix();}request();}
addEventListener('resize',size);
function receive(d){
 if(Number.isFinite(d.progress))state.progress=clamp(d.progress,0,4);
 for(const key of ['night','playing','visible','reduced'])if(typeof d[key]==='boolean')state[key]=d[key];
 if(['brand','daybreak','launch','living'].includes(d.campaign))state.campaign=d.campaign;
 if(Number.isFinite(d.lights))state.lights=clamp(d.lights,0,1);
 if(Number.isFinite(d.train))state.train=clamp(d.train,0,2);
 if(Number.isFinite(d.panels))state.panels=clamp(d.panels,0,1);
 if(Array.isArray(d.clear)){clear=d.clear.filter(r=>Array.isArray(r)&&r.length===4&&r.every(Number.isFinite)).slice(0,6);dirty=true;}
 if(d.resetView||Math.abs(state.progress-orbitAnchor)>.22){wanted={yaw:0,pitch:0};orbitAnchor=state.progress;}
 apply();
}
addEventListener('message',event=>{
 if(event.origin!==location.origin||event.source!==parent||event.data?.type!=='ad-journey-state')return;
 receive(event.data);
 // React may subscribe after the first ready event; answer explicit retries only.
 if(event.data.requestReady===true)acknowledge();
});
document.addEventListener('visibilitychange',()=>{pageVisible=!document.hidden;last=0;apply();});
addEventListener('pagehide',()=>{pageVisible=false;apply();});addEventListener('pageshow',()=>{pageVisible=!document.hidden;apply();});
mount.addEventListener('pointerdown',event=>{
 if(event.button!==0||innerWidth<=700)return;
 drag={x:event.clientX,y:event.clientY,yaw:wanted.yaw,pitch:wanted.pitch};orbitAnchor=state.progress;
 mount.setPointerCapture?.(event.pointerId);mount.classList.add('dragging');
});
mount.addEventListener('pointermove',event=>{
 if(!drag)return;wanted.yaw=Math.max(-.58,Math.min(.58,drag.yaw-(event.clientX-drag.x)*.003));wanted.pitch=Math.max(-.18,Math.min(.2,drag.pitch+(event.clientY-drag.y)*.002));request();
});
function endDrag(){drag=null;mount.classList.remove('dragging');}
mount.addEventListener('pointerup',endDrag);mount.addEventListener('pointercancel',endDrag);mount.addEventListener('lostpointercapture',endDrag);
mount.addEventListener('wheel',event=>{
 if(parent===window||event.ctrlKey||!event.deltaY)return;
 event.preventDefault();const scale=event.deltaMode===1?16:event.deltaMode===2?innerHeight:1;
 parent.postMessage({type:'ad-journey-scroll',delta:event.deltaY*scale},location.origin);
},{passive:false});
addEventListener('keydown',event=>{
 if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();parent.postMessage({type:'ad-journey-step',direction:event.key==='ArrowRight'?1:-1},location.origin);}
 if(event.key===' '){event.preventDefault();parent.postMessage({type:'ad-journey-toggle'},location.origin);}
});
// v27: lays the format tags over the picture. A tag shows while its shot holds (and not during the opening glide), if
// its point is in clear view: inside the frame, clear of the card, the Skip link and any tag already placed.
function placeTags(){
 if(!tagEls.length)return;
 const W=innerWidth,H=innerHeight,phone=W<=700,boxes=[],holding=!(painted&&intro>0)&&!POSTER;let order=0;
 const zones=clear||(phone?[[0,.7,1,1],[1-150/W,0,1,66/H]]:[[0,.14,.43,.74]]);
 world.tags.forEach((tag,i)=>{
  const item=tagEls[i];let on=false,at='';
  const point=holding&&Math.min(...tag.chapters.map(c=>Math.abs(current-c)))<.16?(typeof tag.at==='function'?tag.at():tag.at):null;
  if(point){
   tagPoint.fromArray(point).project(camera);
   const x=(tagPoint.x*.5+.5)*W,y=(-tagPoint.y*.5+.5)*H,w=tag.label.length*(phone?6.6:7.4)+24,top=y-40;
   const covered=zones.some(z=>x+w/2>z[0]*W-8&&x-w/2<z[2]*W+8&&y+6>z[1]*H-8&&top-4<z[3]*H+8);
   on=tagPoint.z<1&&x>w/2+6&&x<W-w/2-6&&top>10&&y<H*.94&&!covered&&!boxes.some(b=>Math.abs(b.x-x)<(b.w+w)/2+8&&Math.abs(b.y-y)<36);
   if(on){boxes.push({x,y,w});at=`translate(${x.toFixed(1)}px,${(y-18).toFixed(1)}px) translate(-50%,-100%)`;}
  }
  if(on&&at!==item.at){item.at=at;item.el.style.transform=at;}
  if(on!==item.on){item.on=on;item.el.style.transitionDelay=on?(order*.12).toFixed(2)+'s':'0s';item.el.classList.toggle('on',on);}
  if(on)order++;
 });
}
function tick(now){
 raf=0;if(!visible()){last=0;chained=false;return;}
 // v26, reduced motion: no camera flight. The view cuts to the nearest chapter's shot (the page dims the frame
 // across the cut) and the moments show their end state.
 const goal=state.reduced?Math.round(state.progress):state.progress;
 const nightGoal=nightWanted(),storyGoal={train:state.reduced?(state.train<.5?0:state.train<1.5?1:2):state.train,panels:state.reduced?(state.panels<.5?0:1):state.panels};
 const easing=Math.abs(nightGoal-nightShown)>.002||Math.abs(storyGoal.train-shown.train)>.0005||Math.abs(storyGoal.panels-shown.panels)>.0005;
 const settled=Math.abs(goal-current)<.0004&&!drag&&Math.abs(orbit.yaw-wanted.yaw)<.0004&&Math.abs(orbit.pitch-wanted.pitch)<.0004&&!easing;
 // Frames that only carry ambient motion (traffic, the train) are paced: on the lighter tier at about 30 a second
 // (camera moves at up to 90), so a 120 Hz phone does not try to draw the whole city 120 times a second and
 // stutter. A device the governor marks as strained draws ambient motion less often again. Frames land on whole
 // display refreshes, so the pace stays even.
 const strained=!!gov?.strained,ambient=settled&&!dirty&&!(painted&&intro>0);
 // perf: larger screens pace ambient frames at up to about 60 a second too (a 144 Hz monitor drew the city 144 times).
 const gate=low?(ambient?(strained?48:30):10.5):(ambient?(strained?30:16):0);
 if(gate&&now-drawn<gate){raf=requestAnimationFrame(tick);return;}
 const gap=now-drawn;drawn=now;
 const dt=last?Math.min((now-last)/1000,.06):1/60;last=now;
 const k=state.reduced?1:1-Math.exp(-dt*7);
 current+=(goal-current)*k;orbit.yaw+=(wanted.yaw-orbit.yaw)*k;orbit.pitch+=(wanted.pitch-orbit.pitch)*k;
 {const ks=state.reduced?1:1-Math.exp(-dt*4.5),kn=state.reduced?1:1-Math.exp(-dt*2.4);
  shown.train+=(storyGoal.train-shown.train)*ks;shown.panels+=(storyGoal.panels-shown.panels)*ks;nightShown+=(nightGoal-nightShown)*kn;
  if(Math.abs(nightGoal-nightShown)<.002)nightShown=nightGoal;if(Math.abs(nightShown-nightApplied)>.001)applyNight(nightShown);
  world?.setStory?.(shown);}
 // The opening glide runs once the first frame is on screen; scrolling away first, or reduced motion, ends it quickly.
 if(painted&&intro>0&&!POSTER)intro=state.reduced?0:Math.max(0,intro-dt/(state.progress>.05?.6:3.4));
 const glide=intro*intro*intro;
 const moving=Math.abs(goal-current)>.0004||Math.abs(orbit.yaw-wanted.yaw)>.0004||Math.abs(orbit.pitch-wanted.pitch)>.0004||(painted&&intro>0&&!POSTER)||easing;
 if(!moving){current=goal;orbit={...wanted};}
 if(state.playing)elapsed+=dt;
 if(fallback){fallback.setProgress?.(current);fallback.setPan?.(orbit.yaw,orbit.pitch);}
 else if(renderer&&world){
  const lo=Math.min(4,Math.floor(current)),hi=Math.min(4,lo+1),a=world.views[lo],b=world.views[hi];let t=current-lo;t=t*t*(3-2*t);
  // v26: a shot may arc through `via` on its way to the next one (a quadratic curve), and the lens changes with it.
  if(a.via&&hi!==lo){const u=1-t;p.fromArray(a.position).multiplyScalar(u*u).addScaledVector(temp.fromArray(a.via),2*u*t).addScaledVector(temp.fromArray(b.position),t*t);}
  else p.fromArray(a.position).lerp(temp.fromArray(b.position),t);
  target.fromArray(a.target).lerp(temp.fromArray(b.target),t);
  {const f=(a.fov||42)+((b.fov||42)-(a.fov||42))*t;camera.fov=camera.aspect<.8?Math.min(70,f*55/42):f;}
  temp.copy(p).sub(target);spherical.setFromVector3(temp);spherical.theta+=orbit.yaw+glide*.09;spherical.phi=Math.max(.08,Math.min(1.47,spherical.phi+orbit.pitch-glide*.05));spherical.radius*=1+glide*.16;p.copy(target).add(temp.setFromSpherical(spherical));
  // Phones: the heading card sits at the bottom, so the city rides higher with the sky above it (v27: by each shot's own `lift`, and sideways by its `shift`).
  if(innerWidth<=700){const lift=(a.lift??.12)+((b.lift??.12)-(a.lift??.12))*t,shift=(a.shift??0)+((b.shift??0)-(a.shift??0))*t;p.sub(target).multiplyScalar(1.1).add(target);camera.setViewOffset(innerWidth,innerHeight,innerWidth*shift,innerHeight*lift,innerWidth,innerHeight);}
  else camera.setViewOffset(innerWidth,innerHeight,-innerWidth*.16,-innerHeight*.03,innerWidth,innerHeight);
  camera.position.copy(p);camera.lookAt(target);camera.updateProjectionMatrix();world.update(elapsed,camera);life?.update(elapsed);
  // v27, phones: a little coarser while the camera travels (it cannot be told apart in motion), full detail about a
  // third of a second after it comes to rest.
  {const travelling=low&&!EXACT&&(Math.abs(goal-current)>.004||!!drag);if(travelling)movedAt=now;
   const want=low&&now-movedAt<320?Math.max(.75,ratioGoal*.72):ratioGoal;if(Math.abs(want-ratioShown)>.01){ratioShown=want;renderer.setPixelRatio(want);}}
  renderer.render(scene,camera);placeTags();
  // (camera moves on phones are judged against 30 ms a frame, not 16.7: a sharp city at 30 to 60 frames a second, rather than a blurred one)
  if(chained&&!EXACT)gov?.sample(gap,ambient?(low?(strained?50:33.3):(strained?33.3:21)):(low?30:16.7));
  if(low&&gov?.strained&&!warned&&parent!==window){warned=true;parent.postMessage({type:'ad-journey-strained'},location.origin);}
  if(!painted){painted=true;document.documentElement.dataset.painted='1';if(parent!==window)parent.postMessage({type:'ad-journey-painted'},location.origin);}
 }
 document.documentElement.dataset.chapter=String(Math.round(current));dirty=false;
 // (v27: one more frame is owed while the coarser travelling resolution is still on screen)
 chained=!!(moving||(renderer&&state.playing)||(renderer&&world&&ratioShown<ratioGoal-.01));
 // (the eased night level and moments keep the loop alive through `moving` until they settle)
 if(chained)raf=requestAnimationFrame(tick);else last=0;
}
apply();size();acknowledge();
