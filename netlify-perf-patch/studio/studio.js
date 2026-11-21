import * as THREE from 'three';
// The campaign studio (v17): the engineered billboard stands beside a busy, illustrative Mumbai road, with sky,
// haze, buildings, trees, people and moving traffic from the city's realism layer (../journey/realism.js).
// Four views: the road and the hoarding, the creative face on, the view from the far footpath, and a driver's
// view approaching it. Visitors can put their own artwork on the face; it is drawn here and never uploaded.
const stage=document.getElementById('stage'),photo=document.getElementById('render-photo'),fit=document.getElementById('render-fit'),surface=document.getElementById('render-surface'),face=document.getElementById('face'),brand=document.getElementById('brand'),poster=document.getElementById('poster'),video=document.getElementById('video');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
// Phones and low-memory devices get fewer cars, people and blocks and a lighter shadow map (the frame itself is
// narrow on desktop too, so this looks at the screen, not the frame).
const quality=new URLSearchParams(location.search).get('quality');
// perf: integrated laptop GPUs (Intel UHD/Iris, AMD Radeon integrated) and phone GPUs get the lighter tier on any
// screen size. Measured on Intel UHD at 1440x900: 32 ms a frame on the full tier, 21.5 ms on the lighter one.
const weakGPU=gl=>{try{const d=gl.getExtension('WEBGL_debug_renderer_info'),name=String(gl.getParameter(d?d.UNMASKED_RENDERER_WEBGL:gl.RENDERER));return /Intel(?!.*Arc)|Radeon(TM) Graphics|Radeon Vega|Vega d|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Microsoft Basic/i.test(name);}catch{return false;}};
let low=quality?quality==='low':Math.min(screen.width,screen.height)<=520||(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
const state={step:0,creative:'brand',night:false,playing:!reduce};
const IMAGE={auto:'/experience/assets/campaigns/aster.jpg',living:'/experience/assets/campaigns/tideline.jpg'},MOVIE={auto:'/experience/assets/campaigns/aster.mp4',living:'/experience/assets/campaigns/tideline.mp4'};
// 02 sits on the frame's top corner, so it never covers the artwork.
const hotPoints=[[-4.8,.45,.8],[7.4,12.5,.5],[-7.9,5.1,.8],[4.8,3.2,1.2]],hotButtons=[...document.querySelectorAll('.hotspot')];
// The photo fallback keeps its own fixed camera; the 3D views look at the hoarding from the street.
const defaultView={position:[24,16,28],target:[0,6.7,0]};
const views=[
 {position:[36,13.5,62],target:[2,5.6,2]},   // 01 the road and the hoarding
 {position:[0,8.6,27],target:[0,9,0]},       // 02 the creative, face on
 {position:[-26,1.7,34],target:[0,8.2,0]},   // 03 from the far footpath, at eye level
 {position:[-52,1.25,13.4],target:[0,7.4,0]} // 04 from a car in the middle lane, approaching it
];
const DRIVE={from:-96,to:-36,speed:3.8,hold:4}; // v26: a longer hold on the hoarding before the drive starts again
const projectionCamera=new THREE.PerspectiveCamera(42,4/3,.5,250);projectionCamera.position.fromArray(defaultView.position);projectionCamera.lookAt(...defaultView.target);projectionCamera.updateMatrixWorld();
let gov=null;
let renderer=null,scene,camera,look=null,screenMaterial,sunLight,fillLight,skyLight,screenSpill,brandTexture=null,videoTexture=null,customTexture=null,imageTextures={},disposed=false,visible=!document.hidden,mediaVersion=0,currentCreative=null,dragging=false,dragMoved=false,lastPointer=null,targetPos=new THREE.Vector3(...views[0].position),targetLook=new THREE.Vector3(...views[0].target),currentLook=targetLook.clone(),lastTime=0,drawn=0,elapsed=0;
let brandLogo=null,parentVisible=true,dirty=true,customId=0,customUrl=null,userMoved=false,traffic=null,walkers=[],lampMaterial=null,floodMaterials=[],driveTime=0,lastDrive=0;
const ray=new THREE.Raycaster(),v2=new THREE.Vector2(),rayTargets=[];

// ---------- creatives ----------
function drawBrand(){dirty=true;const c=brand.getContext('2d');c.fillStyle='#ed6736';c.fillRect(0,0,1600,800);const grad=c.createLinearGradient(0,0,1600,800);grad.addColorStop(0,'#f57c43');grad.addColorStop(1,'#dc512b');c.fillStyle=grad;c.fillRect(0,0,1600,800);c.strokeStyle='#ffffff22';c.lineWidth=2;for(let i=0;i<5;i++){c.beginPath();c.arc(1460,710,260+i*70,0,Math.PI*2);c.stroke();}c.fillStyle='#fff8eb';c.font='600 34px Arial';if(brandLogo?.naturalWidth){c.fillStyle='#fffaf0';c.fillRect(73,38,250,110);c.drawImage(brandLogo,84,46,226,91);c.fillStyle='#fff8eb';}else c.fillText('AD MEDIA',80,85);c.font='700 124px Arial';c.fillText('YOUR BRAND.',73,300);c.fillText('OUT THERE.',73,445);c.font='24px Arial';c.fillText('OUTDOOR  /  TRANSIT  /  MUMBAI',80,712);if(brandTexture)brandTexture.needsUpdate=true;}
drawBrand();const logo=document.createElement('img');logo.onload=()=>{brandLogo=logo;drawBrand();};logo.src='/brand/admedia-logo.png';
function setScreenMap(map){dirty=true;if(screenMaterial&&map&&screenMaterial.map!==map){screenMaterial.map=map;screenMaterial.emissiveMap=map;screenMaterial.needsUpdate=true;}}
function showPoster(){video.style.display='none';const own=state.creative==='custom'&&customUrl;brand.style.display=state.creative==='brand'?'block':'none';poster.style.display=state.creative==='brand'?'none':'block';if(state.creative==='brand')setScreenMap(brandTexture);else if(own){poster.src=customUrl;setScreenMap(customTexture);}else if(IMAGE[state.creative]){poster.src=IMAGE[state.creative];setScreenMap(imageTextures[state.creative]);}}
function showVideo(){if(!MOVIE[state.creative]||video.readyState<2)return;const expected=new URL(MOVIE[state.creative],location.href).href;if(video.currentSrc&&video.currentSrc!==expected)return;video.style.display='block';brand.style.display=poster.style.display='none';setScreenMap(videoTexture);}
function syncMedia(){const token=++mediaVersion;if(!state.playing||!visible||!MOVIE[state.creative]){video.pause();return;}const creative=state.creative;Promise.resolve(video.play()).then(()=>{if(token!==mediaVersion)return;if(disposed||creative!==state.creative||!state.playing||!visible){video.pause();return;}showVideo();}).catch(()=>{if(token===mediaVersion)showPoster();});}
function setCreative(value){const next=['brand','auto','living'].includes(value)||(value==='custom'&&customUrl)?value:'brand';if(currentCreative===next)return;currentCreative=state.creative=next;++mediaVersion;video.pause();showPoster();if(!MOVIE[next]){video.removeAttribute('src');video.load();return;}video.src=MOVIE[next];video.load();syncMedia();}
video.addEventListener('loadeddata',()=>{if(video.readyState>=2&&MOVIE[state.creative])showVideo();});video.addEventListener('error',showPoster);
// The visitor's own artwork: cropped to the 2:1 face ("cover"), drawn into a canvas, kept in this page only.
async function setCustomArtwork(blob,id){
 if(!(blob instanceof Blob)||!/^image\//.test(blob.type)||id===customId)return;customId=id;
 let bitmap;try{bitmap=await createImageBitmap(blob);}catch{return;}
 if(id!==customId){bitmap.close?.();return;}
 const c=document.createElement('canvas');c.width=2048;c.height=1024;const ctx=c.getContext('2d'),scale=Math.max(c.width/bitmap.width,c.height/bitmap.height),w=bitmap.width*scale,h=bitmap.height*scale;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,(c.width-w)/2,(c.height-h)/2,w,h);bitmap.close?.();
 if(customUrl)URL.revokeObjectURL(customUrl);customUrl=URL.createObjectURL(blob);
 customTexture?.dispose();customTexture=new THREE.CanvasTexture(c);customTexture.colorSpace=THREE.SRGBColorSpace;customTexture.anisotropy=8;
 currentCreative=null;setCreative('custom');
}

// ---------- the photo fallback and hotspots ----------
function project(point,cam=projectionCamera){const p=new THREE.Vector3(...point).project(cam);return{x:(p.x+1)/2,y:(1-p.y)/2,z:p.z};}
function homography(points){const src=[[0,0],[1600,0],[1600,800],[0,800]],a=[];for(let i=0;i<4;i++){const [x,y]=src[i],[u,v]=points[i];a.push([x,y,1,0,0,0,-u*x,-u*y,u]);a.push([0,0,0,x,y,1,-v*x,-v*y,v]);}for(let i=0;i<8;i++){let p=i;for(let j=i+1;j<8;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];for(let k=i;k<9;k++)a[i][k]/=d;for(let j=0;j<8;j++)if(j!==i){const f=a[j][i];for(let k=i;k<9;k++)a[j][k]-=f*a[i][k];}}const h=a.map(r=>r[8]);return `matrix3d(${h[0]},${h[3]},0,${h[6]},${h[1]},${h[4]},0,${h[7]},0,0,1,0,${h[2]},${h[5]},0,1)`;}
const corners=[[-7.975,12.975,.435],[7.975,12.975,.435],[7.975,5.025,.435],[-7.975,5.025,.435]].map(p=>{const q=project(p);return[q.x*1200,q.y*900];});face.style.transform=homography(corners);
function renderScale(w,h){return Math.min(w/672,h/648);}
function positionHotspots(){const w=innerWidth,h=innerHeight,s=renderScale(w,h),ox=(w-1200*s)/2,oy=(h-900*s)/2;hotPoints.forEach((point,i)=>{const p=project(point,renderer?camera:projectionCamera),x=renderer?p.x*w:ox+p.x*1200*s,y=renderer?p.y*h:oy+p.y*900*s;hotButtons[i].style.left=`${x}px`;hotButtons[i].style.top=`${y}px`;hotButtons[i].hidden=p.z>1||x<15||x>w-15||y<15||y>h-15;});}
function resize(){dirty=true;const w=innerWidth,h=innerHeight,s=renderScale(w,h);fit.style.width=`${1200*s}px`;fit.style.height=`${900*s}px`;surface.style.transform=`scale(${s})`;if(renderer){renderer.setSize(w,h);camera.aspect=w/h;camera.zoom=Math.max(.8,Math.min(1.4,s*900/h));camera.updateProjectionMatrix();}positionHotspots();}
function chooseStep(step,notify=false){dirty=true;state.step=Math.max(0,Math.min(3,Math.round(step)));userMoved=false;driveTime=0;lastDrive=0;hotButtons.forEach((b,i)=>{b.classList.toggle('active',i===state.step);b.setAttribute('aria-pressed',i===state.step?'true':'false');});targetPos.fromArray(views[state.step].position);targetLook.fromArray(views[state.step].target);if((reduce||!state.playing)&&camera){camera.position.copy(targetPos);currentLook.copy(targetLook);camera.lookAt(currentLook);}if(notify)parent.postMessage({type:'ad-studio-step',step:state.step},location.origin);}
hotButtons.forEach(b=>b.addEventListener('click',()=>chooseStep(Number(b.dataset.step),true)));document.getElementById('reset').addEventListener('click',()=>chooseStep(state.step));

// ---------- the 3D street ----------
async function initWebGL(){
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
 if(!context)return false;
 if(!quality&&weakGPU(context))low=true;
 renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.25:1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.domElement.className='webgl';
 scene=new THREE.Scene();scene.userData.invalidate=()=>{dirty=true;};camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.5,6000);camera.position.fromArray(views[0].position);camera.lookAt(...views[0].target);
 // The sun's shadow map covers the hoarding, the road and the driver's approach, so its edge never crosses a view.
 const SUN=new THREE.Vector3(70,110,140),SUN_TARGET=new THREE.Vector3(-14,4,12),SHADOW=low?72:88;
 const {createLook}=await import('../journey/realism.js?v=30');
 look=createLook(THREE,scene,renderer,{low,sun:SUN,bakeShadows:true});
 // v19: the drawing resolution follows the device; on the lighter tier the sun's shadow map is drawn once and
 // kept (traffic carries soft contact shadows there instead), so a phone draws the street once per frame.
 gov=look.governor?.({max:Math.min(devicePixelRatio,low?1.25:1.5),min:low?.7:.8,start:Math.min(devicePixelRatio,1),onChange:()=>{dirty=true;}})||null;
 // perf: every tier keeps the drawn shadow map (the street, hoarding and sun do not move); traffic and walkers carry
 // contact shadows instead of redrawing a soft shadow map every frame.
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const {M,T,rand}=look;
 skyLight=new THREE.HemisphereLight('#dce9ff','#6f6553',.55);scene.add(skyLight);
 sunLight=new THREE.DirectionalLight('#fff0dc',3);sunLight.position.copy(SUN_TARGET).add(SUN);sunLight.target.position.copy(SUN_TARGET);sunLight.castShadow=true;sunLight.shadow.mapSize.set(low?1024:2048,low?1024:2048);Object.assign(sunLight.shadow.camera,{left:-SHADOW,right:SHADOW,top:SHADOW,bottom:-SHADOW,near:1,far:460});sunLight.shadow.bias=-.0003;sunLight.shadow.normalBias=.05;sunLight.shadow.radius=2;scene.add(sunLight,sunLight.target);
 fillLight=new THREE.DirectionalLight('#cfe0ff',.35);fillLight.position.set(-60,40,-50);scene.add(fillLight);
 screenSpill=new THREE.PointLight('#ffe6c6',0,16,2);screenSpill.position.set(0,5.5,2.2);scene.add(screenSpill);
 const root=new THREE.Group();root.name='Studio street';scene.add(root);

 // Merged static parts: one mesh per material.
 const parts=new Map(),unit=new THREE.BoxGeometry(1,1,1);
 // Long strips are cut into 20 m pieces: a single triangle reaching far behind a low camera can be clipped badly
 // by some graphics drivers and show as a stray line across the view.
 function slab(x0,x1,z0,z1,yTop,yBottom,mat){[x0,x1]=x0<x1?[x0,x1]:[x1,x0];[z0,z1]=z0<z1?[z0,z1]:[z1,z0];if(!parts.has(mat))parts.set(mat,[]);const n=Math.max(1,Math.ceil((x1-x0)/20)),step=(x1-x0)/n;for(let i=0;i<n;i++){const g=unit.clone();g.scale(step,yTop-yBottom,z1-z0);g.translate(x0+step*(i+.5),(yTop+yBottom)/2,(z0+z1)/2);parts.get(mat).push(g);}}
 const blackPaint=new THREE.MeshStandardMaterial({color:'#1d1e20',roughness:.8});
 // Ground, the hoarding's plot, two carriageways with a median, kerbs, footpaths.
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(6000,6000),M.ground);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;root.add(ground);
 const L=420;
 slab(-L,L,8.4,29.6,.1,0,M.asphalt);
 slab(-L,L,-12,4,.06,0,M.gravel);
 slab(-L,L,4,8,.26,0,M.pavers);slab(-L,L,30,34,.26,0,M.pavers);
 // Carriageways of 10 m (three lanes each) either side of a 1.2 m median with painted kerbs and shrubs.
 for(const z0 of [8,29.6,18.4,19.2])for(let x=-150;x<150;x+=1)slab(x,x+1,z0,z0+.4,.3,0,(Math.floor(x)&1)?M.yellowPaint:blackPaint);
 slab(-L,L,18.8,19.2,.3,.1,M.soil);
 for(const z of [8.75,29.25])slab(-L,L,z-.08,z+.08,.115,.1,M.paint);
 for(const z of [11.73,15.07,22.93,26.27])for(let x=-180;x<180;x+=9)slab(x,x+3,z-.075,z+.075,.115,.1,M.paint);
 for(const z of [18.25,19.75])slab(-L,L,z-.06,z+.06,.115,.1,M.yellowPaint);
 // A pipe railing along the plot, open so the footings stay visible.
 for(let x=-30;x<=30;x+=2.5)slab(x-.04,x+.04,3.8,3.88,1.05,.06,M.galvanised);
 for(const y of [.55,1.0])slab(-30,30,3.8,3.88,y+.03,y-.03,M.galvanised);
 // Median lamp posts with two arms; their heads glow after dark.
 lampMaterial=new THREE.MeshStandardMaterial({color:'#f4f1e4',emissive:'#ffd9a0',emissiveIntensity:.05,roughness:.3});
 for(let x=-150;x<=150;x+=30){if(Math.abs(x)<20)continue;slab(x-.1,x+.1,18.9,19.1,10,.3,M.galvanised);for(const s of [-1,1]){slab(x-.06,x+.06,19+s*.1,19+s*2.4,10.05,9.9,M.galvanised);slab(x-.32,x+.32,19+s*2.4-.22,19+s*2.4+.22,9.9,9.72,lampMaterial);}}
 for(const [mat,list] of parts){const mesh=new THREE.Mesh(look.merge(list),mat);mesh.receiveShadow=true;mesh.castShadow=mat===M.galvanised;root.add(mesh);}

 // Buildings: a row behind the hoarding, a row across the road, and the city beyond (skipping the road corridor).
 const lots=[];
 // Across the road, opposite the hoarding, the plot is left open so the views from that side stay clear.
 const row=(z,depth,minF,maxF,from,to,gap=0)=>{for(let x=from;x<to;){const w=12+rand()*12;x+=w/2;const lot={x,z:z+(rand()-.5)*3,w,d:depth+rand()*4,h:(minF+(rand()*(maxF-minF+1)|0))*3.1+.4,r:Math.hypot(x,z)};if(Math.abs(x)>=gap)lots.push(lot);x+=w/2+3+rand()*5;}};
 const span=low?200:270;
 row(-30,15,4,8,-span,-16);row(-30,15,3,6,18,span);row(-27,12,2,4,-14,16);
 row(-58,18,6,12,-span,span);row(46,13,4,9,-span,span,62);row(70,16,7,15,-span,span,40);
 const reach=low?300:440;
 for(let i=0;i<(low?140:260);i++){const a=rand()*Math.PI*2,r=110+rand()*(reach-110),x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(z-19)<34)continue;const tower=rand()<.12,w=tower?20+rand()*8:14+rand()*16,d=tower?20+rand()*6:14+rand()*14;if(lots.some(l=>Math.abs(l.x-x)<(l.w+w)/2+6&&Math.abs(l.z-z)<(l.d+d)/2+6))continue;lots.push({x,z,w,d,h:(tower?24+(rand()*24|0):5+(rand()*rand()*20|0))*3.1+.4,r});}
 look.addBlocks(root,lots,{nearRadius:low?140:220,name:'Street buildings'});

 // Trees, palms and people (photo sprites), kept clear of the hoarding's face from the street.
 // (none between the driver's view and the hoarding, or in front of the views from across the road)
 // v26: the near verge is clear from x=-118 (was -64), so the driver's view keeps the hoarding in sight for the whole drive.
 for(let x=-130;x<=110;x+=11+rand()*4){if(x>-118&&x<17)continue;look.tree(x,6.4+(rand()-.5)*.6,2.4+rand()*1.2,rand()<.4?'flower':'green');}
 for(let x=-130;x<=130;x+=13+rand()*5){if(Math.abs(x)<46)continue;look.tree(x,32.2,2.6+rand()*1.2,rand()<.3?'flower':'green');}
 for(const [x,z,h] of [[-14,-8,9.5],[13,-9,10.5],[-22,-13,8.5],[24,-12,9]])look.palm(x,z,h);
 for(const [x,z,s] of [[-11,-15,3],[9,-16,3.4],[18,-18,3.2],[-19,-19,3]])look.tree(x,z,s,'green');
 for(let x=-140;x<=140;x+=5+rand()*4)look.shrub(x,19,.8+rand()*.5);
 walkers=[];
 for(let i=0;i<(low?8:14);i++){const near=i%2===0,z=near?5+rand()*2.4:31+rand()*2.4,x=-36+rand()*72,y=.26,sprite=look.sprite(i%3===1?'woman':'man',x,y,z,i%3===1?1.6:1.7);if(i<(low?4:7))walkers.push({sprite,x,y,z,speed:(.9+rand()*.5)*(rand()<.5?-1:1)});}

 // Traffic: towards +x beside the hoarding, towards -x on the far side (left-hand traffic). The middle lane beside
 // the hoarding is kept for the driver's view, so no car ever passes through the camera.
 const kinds=look.vehicleKinds(),pattern=['hatch','taxi','sedan','auto','suv','bus','taxi','hatch','tempo','auto','sedan','taxi'],fleet=[],LOOP=360,perLane=low?3:5;let next=0;
 for(const [z,dir,speed] of [[10.07,1,8.8],[16.73,1,6.4],[21.27,-1,6.4],[24.6,-1,7.4],[27.93,-1,8.6]])for(let j=0;j<perLane;j++){let kind=pattern[(next++)%pattern.length];if((kind==='bus'||kind==='tempo')&&(z===16.73||z===21.27))kind='sedan';fleet.push({kind,z,dir,speed,offset:j*LOOP/perLane+rand()*(LOOP/perLane-20),colour:look.carColours[(next*5)%look.carColours.length]});}
 const foot={},bs=new THREE.Vector3(),kindMeshes={},m4=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),sc=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),tint=new THREE.Color();
 for(const [name,info] of Object.entries(kinds)){const members=fleet.filter(v=>v.kind===name);if(!members.length)continue;members.forEach((v,i)=>{v.slot=i;});const whole=new THREE.Box3().setFromObject(info.group).getSize(new THREE.Vector3()),volume=whole.x*whole.y*whole.z,part=new THREE.Vector3();kindMeshes[name]=look.bake(info.group).map(({material,geometry})=>{const im=new THREE.InstancedMesh(geometry,material,members.length);geometry.computeBoundingBox();geometry.boundingBox.getSize(part);im.castShadow=!look.bakeShadows&&part.x*part.y*part.z>volume*.08;im.receiveShadow=true;im.frustumCulled=false;if(info.tint&&material===info.group.userData.paint)members.forEach(v=>im.setColorAt(v.slot,tint.set(v.colour)));root.add(im);return im;});foot[name]=whole;}
 let blobs=null;
 if(look.bakeShadows&&look.blobMaterial){fleet.forEach((v,i)=>{v.blob=i;});blobs=new THREE.InstancedMesh(look.blobGeometry,look.blobMaterial(.5),fleet.length);blobs.name='Traffic contact shadows';blobs.frustumCulled=false;blobs.renderOrder=1;root.add(blobs);}
 traffic=time=>{for(const v of fleet){const t=(((time*v.speed+v.offset)%LOOP)+LOOP)%LOOP,x=(t-LOOP/2)*v.dir,edge=Math.min(1,(LOOP/2-Math.abs(x))/22),k=edge*edge*(3-2*edge);q.setFromAxisAngle(up,v.dir>0?Math.PI/2:-Math.PI/2);m4.compose(p.set(x,.1,v.z),q,sc.setScalar(Math.max(.001,k)));for(const im of kindMeshes[v.kind])im.setMatrixAt(v.slot,m4);if(blobs){const f=foot[v.kind],s=Math.max(.001,k);m4.compose(p.set(x-.25,.125,v.z-.45),q,bs.set((f.x+.5)*s,1,(f.z+.45)*s));blobs.setMatrixAt(v.blob,m4);}}for(const list of Object.values(kindMeshes))for(const im of list)im.instanceMatrix.needsUpdate=true;if(blobs)blobs.instanceMatrix.needsUpdate=true;};
 traffic(0);

 // The engineered hoarding: footings, columns, catwalk, lattice back frame, face frame, floodlights, ladder and an
 // observation camera, built as before and merged by material.
 const bb=new THREE.Group(),steel=new THREE.MeshPhysicalMaterial({color:'#8d989c',metalness:.85,roughness:.38,clearcoat:.08,clearcoatRoughness:.5}),darkSteel=new THREE.MeshStandardMaterial({color:'#36454b',metalness:.75,roughness:.45}),boltMat=new THREE.MeshStandardMaterial({color:'#bec8c9',metalness:.95,roughness:.25}),black=new THREE.MeshStandardMaterial({color:'#17252b',metalness:.55,roughness:.42}),footing=M.concrete,lensMat=new THREE.MeshPhysicalMaterial({color:'#081a22',metalness:.5,roughness:.07,clearcoat:1});
 steel.roughnessMap=T.concrete;darkSteel.roughnessMap=T.concrete;
 const cube=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(1,1,1,10),unitUp=new THREE.Vector3(0,1,0),boltList=[];
 function box(w,h,d,m,x,y,z){const o=new THREE.Mesh(cube,m);o.scale.set(w,h,d);o.position.set(x,y,z);bb.add(o);return o;}
 function beam(a,b,r,m=steel){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),diff=bv.clone().sub(av);const o=new THREE.Mesh(cyl,m);o.scale.set(r,diff.length(),r);o.position.copy(av).add(bv).multiplyScalar(.5);o.quaternion.setFromUnitVectors(unitUp,diff.normalize());bb.add(o);return o;}
 function bolt(x,y,z,axis='z',r=.085){const qb=new THREE.Quaternion();if(axis==='z')qb.setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2);boltList.push(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),qb,new THREE.Vector3(r,.07,r)));}
 for(const x of [-4.8,4.8]){box(2.25,.45,2.3,footing,x,.2,0);box(1.35,.12,1.45,darkSteel,x,.485,0);box(.19,4.5,.75,steel,x,2.79,0);for(const z of [-.39,.39])box(.8,4.5,.12,steel,x,2.79,z);for(const xx of [-.46,.46])for(const zz of [-.5,.5]){bolt(x+xx,.59,zz,'y',.1);beam([x+xx,.57,zz],[x+xx,.69,zz],.045,boltMat);}for(let y=.87;y<4.77;y+=.9){box(.8,.09,.9,darkSteel,x,y,0);for(const xx of [-.29,.29])bolt(x+xx,y,.47);}for(const z of [-.35,.35])beam([x,.62,z],[x+(x<0?.48:-.48),1.87,z],.075,darkSteel);}
 box(11,.26,.85,darkSteel,0,4.82,0);box(11,.22,.15,steel,0,4.95,.45);
 for(const y of [4.93,13.07]){box(16.36,.22,.66,darkSteel,0,y,0);box(16.2,.045,.1,steel,0,y+(y>9?.14:-.14),.33);}for(const x of [-8.08,8.08]){box(.2,8.26,.66,darkSteel,x,9,0);box(.035,8.18,.08,steel,x+(x>0?.12:-.12),9,.34);}box(16,8,.10,black,0,9,.28);
 for(let x=-7.5;x<8;x+=1.0){box(.96,7.96,.065,steel,x,9,-.37);box(.04,8,.07,darkSteel,x+.49,9,-.415);for(const y of [5.22,7.4,10.5,12.78])bolt(x+.37,y,-.43);}
 for(const y of [5.12,8.95,12.9]){box(16,.14,.14,steel,0,y,-1.15);box(16,.12,.12,steel,0,y,-.52);}for(let x=-7.8;x<8;x+=2.6){beam([x,5.12,-1.15],[x,12.9,-1.15],.07);beam([x,5.12,-.5],[x,12.9,-1.15],.055);if(x+2.6<=8){beam([x,5.12,-1.15],[x+2.6,8.95,-1.15],.048);beam([x+2.6,5.12,-1.15],[x,8.95,-1.15],.048);beam([x,8.95,-1.15],[x+2.6,12.9,-1.15],.048);beam([x+2.6,8.95,-1.15],[x,12.9,-1.15],.048);}for(const y of [5.12,8.95,12.9])beam([x,y,-1.15],[x,y,-.5],.052);}
 for(let x=-8;x<=8;x+=.13){box(.018,.08,1.05,steel,x,4.73,1.03);}for(const z of [.72,.98,1.24])box(16.1,.035,.024,steel,0,4.77,z);for(const z of [.52,1.55])box(16.3,.1,.08,darkSteel,0,4.76,z);for(let x=-7.8;x<8;x+=2.6){beam([x,4.79,1.53],[x,5.75,1.53],.04);beam([x,4.75,.4],[x,4.25,-.02],.04);}beam([-8.05,5.75,1.53],[8.05,5.75,1.53],.04);beam([-8.05,5.22,1.53],[8.05,5.22,1.53],.03);box(16.2,.14,.025,steel,0,4.88,1.54);
 for(const x of [-7.9,7.9])for(let y=5.35;y<13;y+=.75)bolt(x,y,.36);for(const y of [5.07,12.93])for(let x=-7.5;x<8;x+=.75)bolt(x,y,.36);
 for(const x of [-5.32,-4.68])beam([x,.79,-.7],[x,5.2,-.7],.035);for(let y=.87;y<5.2;y+=.3)beam([-5.32,y,-.7],[-4.68,y,-.7],.032);
 floodMaterials=[];for(const x of [-5.4,0,5.4]){beam([x,4.74,.5],[x,4.4,1.95],.045);const housing=box(.75,.18,.43,black,x,4.4,1.96);housing.rotation.x=-.7;const lm=new THREE.MeshStandardMaterial({color:'#f2f1db',emissive:'#ffe5b3',emissiveIntensity:.1,roughness:.2});const lens=box(.62,.03,.33,lm,x,4.49,1.98);lens.rotation.x=-.7;floodMaterials.push(lm);}
 beam([4.8,3.15,.46],[4.8,3.15,1.05],.055);box(.5,.3,.86,footing,4.8,3.24,1.35);box(.6,.045,.98,steel,4.8,3.43,1.37);const cameraLens=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.025,24),lensMat);cameraLens.rotation.x=Math.PI/2;cameraLens.position.set(4.8,3.24,1.79);bb.add(cameraLens);box(.3,.38,.12,black,4.8,2.77,.5);beam([4.8,2.8,.56],[4.8,3.1,1.18],.018,black);
 for(const {material,geometry} of look.bake(bb)){const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;mesh.name='Hoarding';root.add(mesh);}
 const bolts=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,6),boltMat,boltList.length);boltList.forEach((m,i)=>bolts.setMatrixAt(i,m));bolts.castShadow=true;root.add(bolts);
 brandTexture=new THREE.CanvasTexture(brand);brandTexture.colorSpace=THREE.SRGBColorSpace;brandTexture.anisotropy=8;const textureLoader=new THREE.TextureLoader();for(const k of ['auto','living']){imageTextures[k]=textureLoader.load(IMAGE[k],()=>{dirty=true;});imageTextures[k].colorSpace=THREE.SRGBColorSpace;imageTextures[k].anisotropy=8;}videoTexture=new THREE.VideoTexture(video);videoTexture.colorSpace=THREE.SRGBColorSpace;
 screenMaterial=new THREE.MeshStandardMaterial({map:brandTexture,emissiveMap:brandTexture,emissive:'#ffffff',emissiveIntensity:.12,roughness:.62,metalness:0});const screen=new THREE.Mesh(new THREE.PlaneGeometry(16,8),screenMaterial);screen.position.set(0,9,.42);screen.receiveShadow=true;root.add(screen);
 for(let i=0;i<4;i++){const target=new THREE.Mesh(new THREE.SphereGeometry(i===1?2:.9,8,6),new THREE.MeshBasicMaterial({visible:false}));target.position.fromArray(hotPoints[i]);target.userData.step=i;scene.add(target);rayTargets.push(target);}
 look.flushTrees(root);
 // Compile the shaders and let the photo trees and people arrive before the first frame.
 look.applyCityShadows?.(scene);
 try{await Promise.all([renderer.compileAsync?.(scene,camera),look.spritesReady()]);}catch{/* the first frame compiles them instead */}
 stage.appendChild(renderer.domElement);
 if(/[?&]debug\b/.test(location.search))window.__studio={renderer,scene,camera,look,THREE};
 const el=renderer.domElement;el.addEventListener('pointerdown',e=>{if(e.button!==0)return;dragging=true;dragMoved=false;lastPointer=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId);el.classList.add('dragging');});el.addEventListener('pointermove',e=>{if(!dragging)return;dirty=true;const dx=e.clientX-lastPointer[0],dy=e.clientY-lastPointer[1];lastPointer=[e.clientX,e.clientY];if(Math.abs(dx)+Math.abs(dy)>2){dragMoved=true;userMoved=true;}const offset=targetPos.clone().sub(targetLook),sph=new THREE.Spherical().setFromVector3(offset);sph.theta-=dx*.006;sph.phi=Math.max(.25,Math.min(1.53,sph.phi+dy*.004));targetPos.copy(targetLook).add(new THREE.Vector3().setFromSpherical(sph));if(targetPos.y<1)targetPos.y=1;});el.addEventListener('pointerup',e=>{dragging=false;el.classList.remove('dragging');if(!dragMoved){v2.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(v2,camera);const hits=ray.intersectObjects(rayTargets);if(hits.length)chooseStep(hits[0].object.userData.step,true);}});el.addEventListener('pointercancel',()=>{dragging=false;el.classList.remove('dragging');});el.addEventListener('webglcontextlost',e=>{e.preventDefault();useFallback();},{once:true});
 document.body.classList.add('webgl-active');document.getElementById('mode-note').textContent='Drag to look around';
 return true;
}
// v19: the photographed studio (about 0.7 MB) loads only when it is shown, not behind the 3D street.
let fallbackShown=false;
function showFallbackPhotos(){fallbackShown=true;for(const img of document.querySelectorAll('#render-surface img[data-src]')){if(!img.getAttribute('src'))img.src=img.dataset.src;}photo.src=state.night?'./billboard-night.jpg':'./billboard-day.jpg';}
function useFallback(){showFallbackPhotos();if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null;}look=null;document.body.classList.remove('webgl-active');document.getElementById('mode-note').textContent='Rendered studio view';resize();}
function setNight(on){dirty=true;state.night=!!on;document.body.classList.toggle('night',state.night);if(fallbackShown)photo.src=state.night?'./billboard-night.jpg':'./billboard-day.jpg';if(!renderer||!look)return;look.setNight(state.night);skyLight.intensity=state.night?.22:.55;sunLight.intensity=state.night?.3:3;sunLight.color.set(state.night?'#9abbd2':'#fff0dc');fillLight.intensity=state.night?.45:.35;screenSpill.intensity=state.night?26:0;scene.environmentIntensity=state.night?.18:.8;screenMaterial.emissiveIntensity=state.night?1.15:.12;lampMaterial.emissiveIntensity=state.night?2.4:.05;for(const m of floodMaterials)m.emissiveIntensity=state.night?2.2:.1;}
photo.addEventListener('error',()=>{if(photo.getAttribute('src')!=='./billboard-day.jpg')photo.src='./billboard-day.jpg';});

// ---------- messages from the page ----------
addEventListener('resize',resize);document.addEventListener('visibilitychange',()=>{visible=!document.hidden&&parentVisible;dirty=true;syncMedia();});
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent||e.data?.type!=='ad-studio-state')return;const d=e.data;if(typeof d.visible==='boolean'&&d.visible!==parentVisible){parentVisible=d.visible;visible=!document.hidden&&parentVisible;dirty=true;syncMedia();}if(Number.isFinite(d.step)&&d.step!==state.step)chooseStep(d.step);if(d.custom instanceof Blob&&Number.isInteger(d.customId))setCustomArtwork(d.custom,d.customId);if(['brand','auto','living'].includes(d.creative)||(d.creative==='custom'&&customUrl))setCreative(d.creative);if(typeof d.night==='boolean'&&d.night!==state.night)setNight(d.night);if(typeof d.playing==='boolean'&&d.playing!==state.playing){state.playing=d.playing;dirty=true;syncMedia();}});

// ---------- the frame loop ----------
// Traffic, people and the drive-by run while motion plays; on the lighter tier ambient motion is drawn at about
// 30 frames a second and camera moves at up to 60.
function tick(now){
 requestAnimationFrame(tick);
 if(!visible||!renderer||!look){lastTime=0;return;}
 const moving=camera.position.distanceToSquared(targetPos)>0.00001||currentLook.distanceToSquared(targetLook)>0.00001;
 const videoPlaying=!!MOVIE[state.creative]&&!video.paused&&video.readyState>=2,animating=state.playing&&!reduce;
 if(!dirty&&!moving&&!videoPlaying&&!animating)return;
 const strained=!!gov?.strained,ambient=!moving&&!dirty,gate=low?(ambient?(strained?48:30):15):(ambient?(strained?30:16):0);
 if(gate&&now-drawn<gate)return;
 const gap=now-drawn;drawn=now;const dt=lastTime?Math.min((now-lastTime)/1000,.06):1/60;lastTime=now;dirty=false;
 if(animating){
  elapsed+=dt;traffic?.(elapsed);
  for(const w of walkers){w.x+=w.speed*dt;if(Math.abs(w.x)>40)w.speed*=-1;look.placeSprite(w.sprite,w.x,w.y,w.z);}
  // The driver's view rolls towards the hoarding, holds, then starts again.
  if(state.step===3&&!userMoved&&!dragging){driveTime+=dt;const span=(DRIVE.to-DRIVE.from)/DRIVE.speed,cycle=span+DRIVE.hold,t=driveTime%cycle;targetPos.set(DRIVE.from+Math.min(t,span)*DRIVE.speed,views[3].position[1],views[3].position[2]);if(t<lastDrive)camera.position.copy(targetPos);lastDrive=t;}
 }
 const a=(reduce||!state.playing)?1:1-Math.exp(-dt*5);camera.position.lerp(targetPos,a);currentLook.lerp(targetLook,a);camera.lookAt(currentLook);camera.updateMatrixWorld();
 look.update(elapsed,camera);positionHotspots();renderer.render(scene,camera);
 if(gap<200)gov?.sample(gap,ambient?(low?(strained?50:33.3):(strained?33.3:21)):16.7);
}

setCreative('brand');resize();setNight(false);chooseStep(0);
requestAnimationFrame(tick);parent.postMessage({type:'ad-studio-ready'},location.origin);
if(parent!==window)document.body.classList.add('embedded');
initWebGL().then(ok=>{if(!ok){useFallback();return;}resize();setNight(state.night);showPoster();chooseStep(state.step);dirty=true;}).catch(error=>{console.error('Billboard studio renderer failed:',error);useFallback();});
addEventListener('pagehide',event=>{++mediaVersion;video.pause();if(event.persisted)return;disposed=true;renderer?.dispose();if(customUrl)URL.revokeObjectURL(customUrl);});
addEventListener('pageshow',event=>{if(!event.persisted)return;visible=!document.hidden&&parentVisible;dirty=true;lastTime=0;syncMedia();});
