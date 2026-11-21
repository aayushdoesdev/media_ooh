import * as THREE from 'three';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {SoftwareRenderer} from './software-renderer.js';
import {buildEnvironment} from './environment.js';
import {createMediaStudio} from './media-studio.js';
import {createRenderQuality} from './quality.js';
import {createRainLayer} from './rain.js';
const $=id=>document.getElementById(id), clamp=THREE.MathUtils.clamp;
const state={s:100,speed:40,playing:false,view:'aerial',time:'golden',hour:16.25,weather:'clear',height:34,traffic:30,brightness:1,mediaPlaying:true,angle:0,dir:1,lane:2,selected:0,zoom:1,shortlist:new Set(),media:[]};
const sites=[{name:'Wetland approach',s:180,side:-1,w:12,h:6},{name:'Palm avenue',s:350,side:1,w:12,h:6},{name:'Creekside panorama',s:530,side:-1,w:15,h:7.5},{name:'City edge',s:710,side:1,w:12,h:6},{name:'The long view',s:900,side:-1,w:15,h:7.5},{name:'Coastal gateway',s:1080,side:1,w:12,h:6}];
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});}catch(e){renderer=new SoftwareRenderer();document.body.classList.add('lightweight');$('modeLabel').textContent='LIGHTWEIGHT GRAPHICS · PREVIEW';}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;$('scene').appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#bcc9bc');scene.fog=new THREE.FogExp2('#c1ccbd',.0021);
const camera=new THREE.PerspectiveCamera(51,innerWidth/innerHeight,.2,1800);
const ambient=new THREE.HemisphereLight('#d7e9fc','#576147',1.35);scene.add(ambient);
const sun=new THREE.DirectionalLight('#ffdfae',3.2);sun.position.set(-150,190,20);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-85,right:85,top:100,bottom:-100,near:1,far:650});sun.shadow.bias=-.0003;sun.shadow.normalBias=.035;scene.add(sun);scene.add(sun.target);
const mat=(c,rough=1,metal=0)=>new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
const asphalt=mat('#454b4a'), verge=mat('#7c8b61'),concrete=mat('#c6c8ad'),median=mat('#728255'),metal=mat('#485a55',.52,.65),bark=mat('#776e51'),white=mat('#dddcd0');
const temp=new THREE.Object3D();let seed=814;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
function roadX(s){return Math.sin(s/265)*22+Math.sin(s/90)*2;}
function point(s,x=0,y=0){return new THREE.Vector3(roadX(s)+x,y,-s);}
function box(w,h,d,m,x,y,z,parent=scene){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.receiveShadow=true;parent.add(o);return o;}
const environment=buildEnvironment({THREE,scene,renderer,point,roadX,rand});
const mediaStudio=createMediaStudio({THREE,renderer});
const renderQuality=createRenderQuality({THREE,renderer,scene});
const rain=createRainLayer($('scene'));

function creativeTexture(i=0){const c=document.createElement('canvas');c.width=1024;c.height=512;const ctx=c.getContext('2d');ctx.fillStyle=i%2?'#d8ba91':'#daed9b';ctx.fillRect(0,0,1024,512);ctx.strokeStyle=i%2?'#af906b':'#9bb76b';ctx.lineWidth=2;for(let k=0;k<4;k++){ctx.beginPath();ctx.arc(960,160,190+k*54,0,Math.PI*2);ctx.stroke()}ctx.fillStyle='#1a372c';ctx.font='bold 19px sans-serif';ctx.fillText('YOUR NEXT BIG MOVE.',55,59);ctx.font='92px sans-serif';ctx.fillText('Own the',52,212);ctx.fillText('horizon.',52,310);ctx.fillRect(55,370,85,3);ctx.font='bold 24px sans-serif';ctx.fillText('YOUR BRAND',55,438);ctx.font='16px sans-serif';ctx.fillText('A NEW PERSPECTIVE. EVERY DAY.',570,438);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;}
const defaults=sites.map((_,i)=>creativeTexture(i));const signMats=[];const signLamps=[];
function beam(parent,a,b,r=.055,material=metal){const v=new THREE.Vector3().subVectors(b,a);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,v.length(),6),material);mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;}

sites.forEach((site,i)=>{
 const g=new THREE.Group();const p=point(site.s,site.side*24.5);g.position.copy(p);g.rotation.y=site.side===-1?.14:-.14;scene.add(g);site.group=g;site.position=p;
 const steel=new THREE.MeshStandardMaterial({color:'#566064',metalness:.7,roughness:.57});
 const frame=new THREE.MeshStandardMaterial({color:'#253031',metalness:.55,roughness:.6});
 for(const x of [-site.w*.33,site.w*.33]){
  box(.3,9.5,.4,steel,x,4.75,-.6,g);box(1.5,.32,1.5,mat('#9b9c90'),x,.16,-.6,g);
  for(let y=1;y<8;y+=1.9){beam(g,new THREE.Vector3(x-.4,y,-1.3),new THREE.Vector3(x+.4,y+1.9,-.6),.04,steel);}
 }
 const backing=box(site.w+.28,site.h+.28,.23,frame,0,10,-.2,g);backing.userData.softwareLayerOffset=1;
 const m=new THREE.MeshStandardMaterial({map:defaults[i],roughness:.8,emissive:'#ffffff',emissiveMap:defaults[i],emissiveIntensity:.05,side:THREE.FrontSide});
 const front=new THREE.Mesh(new THREE.PlaneGeometry(site.w,site.h),m);front.position.set(0,10,.04);front.userData.softwareLayerOffset=-.1;g.add(front);signMats.push(m);site.screen=front;
 const back=new THREE.Mesh(new THREE.PlaneGeometry(site.w,site.h),m);back.position.set(0,10,-.34);back.rotation.y=Math.PI;g.add(back);
 for(let x=-site.w/2;x<site.w/2;x+=2){beam(g,new THREE.Vector3(x,10-site.h/2,-.7),new THREE.Vector3(x+2,10+site.h/2,-.7),.045,steel);beam(g,new THREE.Vector3(x,10+site.h/2,-.7),new THREE.Vector3(x+2,10-site.h/2,-.7),.045,steel);}
 const lower=10-site.h/2;box(site.w+.8,.12,.9,steel,0,lower-.4,.45,g);
 beam(g,new THREE.Vector3(-site.w/2-.3,lower+.15,.85),new THREE.Vector3(site.w/2+.3,lower+.15,.85),.035,steel);
 for(let x=-site.w/2;x<=site.w/2;x+=2){beam(g,new THREE.Vector3(x,lower-.4,.85),new THREE.Vector3(x,lower+.15,.85),.025,steel);}
 const lightMat=new THREE.MeshStandardMaterial({color:'#e5e7d8',emissive:'#fff0d0',emissiveIntensity:0});signLamps.push(lightMat);
 for(const x of [-site.w*.35,0,site.w*.35]){beam(g,new THREE.Vector3(x,lower-.4,0),new THREE.Vector3(x,lower-.4,1.25),.055,steel);const l=box(.5,.18,.3,lightMat,x,lower-.25,1.25,g);l.rotation.x=-.55;}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});
});
const cars=[];let ownCar;
new GLTFLoader().load('./assets/campaigns/aster-vehicle.glb',gltf=>{const model=gltf.scene;for(let i=0;i<30;i++){const car=model.clone(true);car.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material.name==='ASTER pearlescent blue silver'){o.material=o.material.clone();o.material.color.set(['#c5cec9','#34494c','#ddd6be','#9f593f','#53697c'][i%5]);}}});scene.add(car);cars.push({obj:car,s:rand()*1450,lane:i%3,dir:i%2?1:-1,speed:7+rand()*8});}ownCar=model.clone(true);scene.add(ownCar);},undefined,()=>toast('Road loaded. Vehicle model unavailable.'));
// Billboard ground markers and subtle site highlight.
const ring=new THREE.Mesh(new THREE.RingGeometry(3.3,3.5,48),new THREE.MeshBasicMaterial({color:'#e0efab',side:THREE.DoubleSide,transparent:true,opacity:.85}));ring.rotation.x=-Math.PI/2;scene.add(ring);
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').classList.remove('show'),3500)}
function setView(view){
 state.view=view;state.angle=0;$('angle').value=0;$('angleValue').textContent='0°';
 const heights={drive:[1.65,1.2,3.5],passenger:[1.4,1.2,3.5],chase:[3.8,2.5,12],aerial:[34,10,90],site:[11,3,25]};
 const [height,min,max]=heights[view];state.height=height;$('cameraHeight').min=min;$('cameraHeight').max=max;$('cameraHeight').value=height;$('heightValue').textContent=height+' m';
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));document.body.classList.toggle('driving',['drive','passenger','chase'].includes(view));
 $('sceneHint').textContent=view==='aerial'?'Drag to orbit · Scroll to change distance':view==='site'?'Drag to inspect the screen from another angle':'Drag to look around · Space to drive / pause';
}
function preview(i){
 const holder=$('adPreview');holder.querySelectorAll('img,video').forEach(n=>{if(n.tagName==='VIDEO')n.pause();n.remove()});const media=state.media[i];
 if(media){const el=document.createElement(media.video?'video':'img');el.src=media.url;if(media.video){el.muted=true;el.loop=true;el.playsInline=true;el.autoplay=state.mediaPlaying;el.onloadeddata=()=>{el.currentTime=media.el.currentTime||0;if(state.mediaPlaying)el.play().catch(()=>{});};}holder.appendChild(el);}else holder.style.background=i%2?'#d8ba91':'#daed9b';
 document.querySelectorAll('[data-preset]').forEach(b=>b.classList.toggle('selected',b.dataset.preset===media?.presetId));
}
function selectSite(i,move=true){state.selected=i;const site=sites[i];$('siteName').textContent=site.name;$('siteId').textContent=String(i+1).padStart(2,'0');$('siteSize').textContent=site.w+' × '+site.h+' m';$('siteDistance').textContent=site.s+' m on route';document.querySelectorAll('[data-site]').forEach(b=>b.classList.toggle('active',+b.dataset.site===i));$('shortlist').textContent=state.shortlist.has(i)?'★ Shortlisted':'☆ Shortlist';if(move){state.s=site.s-70;state.playing=false;updatePlay();}preview(i);}
sites.forEach((s,i)=>{const b=document.createElement('button');b.textContent='0'+(i+1)+' · '+s.s+'m';b.dataset.site=i;b.title=s.name;b.onclick=()=>selectSite(i);$('siteStops').appendChild(b)});
function updatePlay(){$('play').textContent='';$('play').classList.toggle('paused-icon',state.playing);$('play').setAttribute('aria-label',state.playing?'Pause drive':'Start drive');$('driveLabel').textContent=state.playing?'Driving the corridor':'Start your drive';}
function togglePlay(){if(state.s>=1200&&state.dir===1)state.s=0;if(state.s<=0&&state.dir===-1)state.s=1200;state.playing=!state.playing;if(state.playing&&state.view==='site')setView('drive');updatePlay();}
$('play').onclick=togglePlay;$('speed').onchange=e=>state.speed=+e.target.value;$('progress').oninput=e=>{state.s=+e.target.value;};$('restart').onclick=()=>{state.s=0;state.playing=false;updatePlay()};$('direction').onclick=()=>{state.dir*=-1;toast(state.dir===1?'Forward drive':'Reverse drive — opposite carriageway');};$('lane').onclick=()=>{state.lane=state.lane%3+1;$('laneNum').textContent=state.lane;};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{setView(b.dataset.view);if(state.view==='site'){state.playing=false;updatePlay();}});
$('angle').oninput=e=>{state.angle=+e.target.value;$('angleValue').textContent=state.angle+'°'};
function updateScreenLighting(){const night=state.hour>18.5||state.hour<6;signMats.forEach(m=>{m.emissiveIntensity=state.brightness*(night?1.15:.38);m.color.setScalar(Math.min(1.15,state.brightness));});signLamps.forEach(m=>m.emissiveIntensity=night?4:0);}
function setSunHour(hour){state.hour=+hour;state.time=state.hour>18.5?'night':state.hour>15?'golden':'day';environment.setSun(state.hour);renderQuality.updateEnvironment(scene.userData.sky);updateScreenLighting();const h=Math.floor(state.hour),m=Math.round((state.hour-h)*60);$('sunValue').textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');$('sunHour').value=state.hour;$('timeLabel').textContent=state.time==='night'?'Night':state.time==='golden'?'Golden hour':'Daylight';document.querySelectorAll('[data-time]').forEach(b=>b.classList.toggle('active',b.dataset.time===state.time));document.body.dataset.atmosphere=state.time;}
function atmosphere(time){setSunHour(time==='night'?20:time==='day'?12:16.25);}
document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>atmosphere(b.dataset.time));
$('sunHour').oninput=e=>setSunHour(e.target.value);$('weather').onchange=e=>{state.weather=e.target.value;environment.setWeather(state.weather);renderQuality.updateEnvironment(scene.userData.sky);};
$('cameraHeight').oninput=e=>{state.height=+e.target.value;$('heightValue').textContent=Number(state.height.toFixed(2))+' m';};$('lens').oninput=e=>{camera.fov=+e.target.value;camera.updateProjectionMatrix();$('lensValue').textContent=e.target.value+'°';};
$('traffic').onchange=e=>{state.traffic=+e.target.value;$('trafficValue').textContent=state.traffic===0?'Empty':state.traffic===12?'Light':'Normal';};
$('showRails').onchange=e=>{environment.roots.forEach(r=>r.traverse(o=>{if(/rail|barrier|reflector/i.test(o.name))o.visible=e.target.checked;}));};
$('brightness').oninput=e=>{state.brightness=+e.target.value/100;$('brightnessValue').textContent=e.target.value+'%';updateScreenLighting();};
$('resetView').onclick=()=>{setView('aerial');state.zoom=1;camera.fov=51;camera.updateProjectionMatrix();$('lens').value=51;$('lensValue').textContent='51°';atmosphere('golden');state.weather='clear';$('weather').value='clear';environment.setWeather('clear');renderQuality.updateEnvironment(scene.userData.sky);state.traffic=30;$('traffic').value='30';$('trafficValue').textContent='Normal';$('headlights').checked=true;$('showRails').checked=true;$('showRails').onchange({target:$('showRails')});};
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==b.dataset.tab);});
$('shortlist').onclick=()=>{const i=state.selected;state.shortlist.has(i)?state.shortlist.delete(i):state.shortlist.add(i);$('shortlistCount').textContent=state.shortlist.size;selectSite(i,false);try{localStorage.setItem('outlook-shortlist',JSON.stringify([...state.shortlist]))}catch{};};
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)}
$('export').onclick=()=>{if(!state.shortlist.size){toast('Shortlist a site first.');return;}let csv='Site,Name,Route position (m),Width (m),Height (m),Status\n';for(const i of state.shortlist){const s=sites[i];csv+=`0${i+1},${s.name},${s.s},${s.w},${s.h},Illustrative demo placement\n`;}download(new Blob([csv],{type:'text/csv'}),'Palm-Beach-Site-Shortlist.csv');toast('Shortlist exported.');};
$('capture').onclick=()=>{renderer.render(scene,camera);const output=document.createElement('canvas');output.width=renderer.domElement.width;output.height=renderer.domElement.height;const c=output.getContext('2d');c.drawImage(renderer.domElement,0,0);const fs=Math.max(14,output.width/80);c.fillStyle='#112a22cc';c.fillRect(0,output.height-fs*4,output.width,fs*4);c.fillStyle='#dfecbf';c.font=`${fs}px sans-serif`;c.fillText('OUTLOOK / PALM BEACH ROAD — '+sites[state.selected].name,fs,output.height-fs*2.5);c.font=`${fs*.75}px sans-serif`;c.fillText('CONCEPT PREVIEW · APPROXIMATE GEOMETRY · DEMO HOARDING PLACEMENTS',fs,output.height-fs);output.toBlob(blob=>download(blob,'Palm-Beach-Campaign-Preview.png'));toast('Snapshot downloaded.');};
function textureFromElement(element,video){const c=document.createElement('canvas');c.width=1024;c.height=512;const context=c.getContext('2d');const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;let last=-1;const draw=()=>{if(video&&last===element.currentTime)return;last=element.currentTime;const w=video?element.videoWidth:element.naturalWidth,h=video?element.videoHeight:element.naturalHeight;if(!w||!h)return;context.fillStyle='#101b18';context.fillRect(0,0,1024,512);const ratio=Math.min(1024/w,512/h);context.drawImage(element,(1024-w*ratio)/2,(512-h*ratio)/2,w*ratio,h*ratio);t.needsUpdate=true;};draw();return{texture:t,draw};}
const videoMedia=new Set(),allMedia=new Set();let mediaRequest=0;
function cleanupMedia(){for(const m of [...allMedia])if(!state.media.includes(m)){if(m.dispose)m.dispose();else{if(m.video)m.el.pause();m.texture.dispose();if(m.url.startsWith('blob:'))URL.revokeObjectURL(m.url);}videoMedia.delete(m);allMedia.delete(m);}}
function applyMedia(media,indices,message){allMedia.add(media);if(media.video)videoMedia.add(media);indices.forEach(i=>{state.media[i]=media;signMats[i].map=media.texture;signMats[i].emissiveMap=media.texture;signMats[i].needsUpdate=true;});cleanupMedia();preview(state.selected);$('uploadStatus').textContent=message;updateScreenLighting();}
function applyIndices(){return $('applyAll').checked?sites.map((_,i)=>i):[state.selected];}
async function loadCampaign(id,initial=false){const token=++mediaRequest,indices=initial?sites.map((_,i)=>i):applyIndices();$('uploadStatus').textContent='Loading video campaign…';try{const media=await mediaStudio.loadPreset(id);if(token!==mediaRequest){media.dispose();return;}if(!state.mediaPlaying)media.pause();applyMedia(media,indices,media.label+' · '+indices.length+(indices.length===1?' screen':' screens'));if(!initial)toast('Video campaign applied.');if(media.playbackBlocked)toast('Tap Play video to start the campaign.');}catch{$('uploadStatus').textContent='Video could not load. You can upload your own image or MP4.';}}
for(const preset of mediaStudio.presets){const b=document.createElement('button');b.dataset.preset=preset.id;b.title=preset.label;b.setAttribute('aria-label',preset.label);b.style.backgroundImage=`url("${preset.poster}")`;const label=document.createElement('span');label.textContent=preset.id.toUpperCase();b.appendChild(label);b.onclick=()=>loadCampaign(preset.id);$('presetButtons').appendChild(b);}
$('creative').onchange=async e=>{const file=e.target.files[0];if(!file)return;const token=++mediaRequest,indices=applyIndices();if(file.size>100*1024*1024){toast('Please use a file smaller than 100 MB.');return;}if(!/^(image|video)\//.test(file.type)){toast('Choose an image or video file.');return;}const url=URL.createObjectURL(file),video=file.type.startsWith('video/'),el=document.createElement(video?'video':'img');if(video){el.muted=true;el.loop=true;el.playsInline=true;}try{await new Promise((resolve,reject)=>{el[video?'onloadeddata':'onload']=resolve;el.onerror=reject;el.src=url;});if(token!==mediaRequest){URL.revokeObjectURL(url);return;}if(video&&state.mediaPlaying)await el.play();const media={url,video,el,...textureFromElement(el,video)};applyMedia(media,indices,file.name+' · '+indices.length+(indices.length===1?' screen':' screens'));toast('Creative applied.');}catch{URL.revokeObjectURL(url);toast('Media could not play. Try a JPG, PNG or H.264 MP4.');}e.target.value='';};
$('resetCreative').onclick=()=>loadCampaign('aster');
$('mediaPlay').onclick=()=>{state.mediaPlaying=!state.mediaPlaying;mediaStudio.setPlaying(state.mediaPlaying);for(const m of videoMedia){if(state.mediaPlaying)m.el.play().catch(()=>toast('Tap video play again.'));else m.el.pause();}const previewVideo=$('adPreview').querySelector('video');if(previewVideo){if(state.mediaPlaying)previewVideo.play().catch(()=>{});else previewVideo.pause();}$('mediaPlay').textContent=state.mediaPlaying?'Pause video':'Play video';};
function formatTime(t){return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');}
function seekMedia(seconds){for(const m of videoMedia){m.el.currentTime=Math.min(seconds,Math.max(0,(m.el.duration||8)-.01));}const pv=$('adPreview').querySelector('video');if(pv)pv.currentTime=seconds;}
$('mediaRestart').onclick=()=>seekMedia(0);$('mediaScrub').oninput=e=>seekMedia(+e.target.value);
$('collapse').onclick=()=>{$('studio').classList.toggle('collapsed');$('collapse').textContent=$('studio').classList.contains('collapsed')?'+':'−';};if(innerWidth<=700){$('studio').classList.add('collapsed');$('collapse').textContent='+';}
$('cinema').onclick=()=>{document.body.classList.toggle('cinematic');$('cinema').textContent=document.body.classList.contains('cinematic')?'Show panels':'Hide panels';};
$('fullscreen').onclick=async()=>{try{if(!document.fullscreenElement){await document.documentElement.requestFullscreen();$('fullscreen').setAttribute('aria-label','Exit fullscreen');}else{await document.exitFullscreen();$('fullscreen').setAttribute('aria-label','Enter fullscreen');}}catch{toast('Fullscreen is unavailable in this browser.');}};
$('infoButton').onclick=()=>$('about').showModal();$('closeAbout').onclick=()=>{$('about').close();$('referenceVideo').pause()};$('referenceButton').onclick=()=>{$('referenceVideo').hidden=false;$('referenceVideo').play().catch(()=>{})};
window.addEventListener('keydown',e=>{if(/INPUT|SELECT|BUTTON/.test(e.target.tagName)||$('about').open)return;if(e.code==='Space'){e.preventDefault();togglePlay();}if(e.code==='ArrowRight')state.s=clamp(state.s+10,0,1200);if(e.code==='ArrowLeft')state.s=clamp(state.s-10,0,1200);});
let drag=null;renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:state.angle};renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;state.angle=clamp(drag.a+(e.clientX-drag.x)*.2,-90,90);$('angle').value=state.angle;$('angleValue').textContent=Math.round(state.angle)+'°';});renderer.domElement.addEventListener('pointerup',()=>drag=null);renderer.domElement.addEventListener('pointercancel',()=>drag=null);renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();state.zoom=clamp(state.zoom+e.deltaY*.001,.55,2)}, {passive:false});
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();renderer.domElement.addEventListener('dblclick',e=>{mouse.set(e.clientX/innerWidth*2-1,-e.clientY/innerHeight*2+1);ray.setFromCamera(mouse,camera);const found=ray.intersectObjects(sites.map(s=>s.screen));if(found.length){const i=sites.findIndex(s=>s.screen===found[0].object);selectSite(i);setView('site');}});
let clock=new THREE.Clock(),first=true,elapsed=0;const targetPos=new THREE.Vector3(),targetLook=new THREE.Vector3(),smoothLook=new THREE.Vector3();
const headlights=[];
for(const x of [-.65,.65]){const light=new THREE.SpotLight('#fff0d6',0,65,.42,.7,1.4);light.userData.lateral=x;scene.add(light);scene.add(light.target);headlights.push(light);}
let uiTimer=0;
function frame(){
 requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.25);elapsed+=dt;
 if(state.playing){state.s+=state.dir*state.speed/3.6*dt;if(state.s>=1200||state.s<=0){state.s=clamp(state.s,0,1200);state.playing=false;updatePlay();toast('End of route. Reverse or restart to continue.');}const nearest=sites.reduce((a,b,i)=>Math.abs(b.s-state.s)<Math.abs(sites[a].s-state.s)?i:a,0);if(nearest!==state.selected)selectSite(nearest,false);}
 const a=THREE.MathUtils.degToRad(state.angle),offset=-(1.7+state.lane*4)*state.dir,p=point(state.s,offset);
 if(state.view==='drive'||state.view==='passenger'){const side=state.view==='passenger'?-1.1*state.dir:0;targetPos.copy(p).add(new THREE.Vector3(side,state.height,0));targetLook.copy(point(state.s+state.dir*55,offset+side,state.height+.1)).add(new THREE.Vector3(Math.sin(a)*55,0,(1-Math.cos(a))*55*state.dir));}
 else if(state.view==='chase'){targetPos.copy(point(state.s-11*state.dir,offset,state.height));targetLook.copy(point(state.s+20*state.dir,offset,1.5)).add(new THREE.Vector3(Math.sin(a)*18,0,0));}
 else if(state.view==='site'){const s=sites[state.selected];targetLook.copy(s.position).add(new THREE.Vector3(0,10,0));targetPos.copy(s.position).add(new THREE.Vector3(Math.sin(a)*28*state.zoom,state.height,Math.cos(a)*28*state.zoom));}
 else{targetLook.copy(point(state.s+55,-5,3));const rot=-.56+a;targetPos.copy(targetLook).add(new THREE.Vector3(Math.sin(rot)*105*state.zoom,state.height*state.zoom,Math.cos(rot)*105*state.zoom));}
 const k=first?1:1-Math.exp(-dt*4);camera.position.lerp(targetPos,k);smoothLook.lerp(targetLook,k);camera.lookAt(smoothLook);first=false;
 if(ownCar){ownCar.visible=!['drive','passenger'].includes(state.view);ownCar.position.copy(p);ownCar.rotation.y=(state.dir===1?Math.PI:0)-Math.atan((roadX(state.s+1)-roadX(state.s-1))/2);}
 for(let i=0;i<cars.length;i++){const car=cars[i];car.obj.visible=i<state.traffic;if(!car.obj.visible)continue;car.s+=car.speed*dt*car.dir;if(car.s>1460)car.s=-150;if(car.s< -150)car.s=1460;car.obj.position.copy(point(car.s,-(3.8+car.lane*4.1)*car.dir));car.obj.rotation.y=(car.dir===1?Math.PI:0)-Math.atan((roadX(car.s+1)-roadX(car.s-1))/2);}
 const headlightOn=(state.hour>18.5||state.hour<6.5)&&$('headlights').checked;for(const l of headlights){l.intensity=headlightOn?850:0;l.position.copy(point(state.s+2*state.dir,offset+l.userData.lateral,.65));l.target.position.copy(point(state.s+35*state.dir,offset,.08));}
 scene.userData.headlights={enabled:headlightOn,position:point(state.s+2*state.dir,offset,.65).toArray(),target:point(state.s+35*state.dir,offset,.08).toArray()};
 ring.position.copy(sites[state.selected].position);ring.position.y=.15;ring.material.opacity=0;
 for(const m of videoMedia)m.draw();environment.update(state.s,dt);
 uiTimer+=dt;if(uiTimer>.12){uiTimer=0;$('progress').value=state.s;$('positionLabel').textContent=Math.round(state.s).toLocaleString()+' / 1,200 m';const approaching=state.dir===1?sites.find(s=>s.s>=state.s):[...sites].reverse().find(s=>s.s<=state.s);$('nextSite').textContent=approaching?.name||'End of corridor';$('siteApproach').textContent=approaching?Math.round(Math.abs(approaching.s-state.s))+' m ahead':'Reverse to return';const m=state.media[state.selected];if(m?.video){const t=m.el.currentTime,d=m.el.duration||8;$('mediaTime').textContent=formatTime(t)+' / '+formatTime(d);$('mediaScrub').max=d;$('mediaScrub').value=t;const pv=$('adPreview').querySelector('video');if(pv&&pv.readyState>=2&&Math.abs(pv.currentTime-t)>.5)pv.currentTime=t;}}
 renderer.render(scene,camera);rain.update(state.weather==='rain',dt,state.time==='night');
}
try{const saved=JSON.parse(localStorage.getItem('outlook-shortlist')||'[]');state.shortlist=new Set(saved.filter(i=>Number.isInteger(i)&&i>=0&&i<6));$('shortlistCount').textContent=state.shortlist.size;}catch{}
selectSite(0,false);setView('aerial');updatePlay();atmosphere('golden');frame();loadCampaign('aster',true);setTimeout(()=>$('loading').classList.add('done'),450);window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
