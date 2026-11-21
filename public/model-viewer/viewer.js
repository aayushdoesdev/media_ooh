import * as THREE from 'three';
import { GLTFLoader } from '/experience/vendor/GLTFLoader.js';

const $ = id => document.getElementById(id);
const stage = $('stage');
const state = $('state');
const params = new URLSearchParams(location.search);
const suppliedPath = params.get('url') || '';
const safePath = /^\/api\/files\/[A-Za-z0-9-]{1,100}$/.test(suppliedPath) || /^\/experience\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.glb$/.test(suppliedPath);
let renderer, scene, camera, model, mixer, floor, grid, environmentTarget;
let autoRotate = false, animationPlaying = true, isWireframe = false, animationId;
let yaw = .65, pitch = .33, distance = 16, initialDistance = 16;
const target = new THREE.Vector3();
const pointers = new Map();
const controller = new AbortController();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function showError(title, message, signedOut = false) {
  state.hidden = false; state.classList.add('is-error');
  state.setAttribute('role', 'alert'); $('stateTitle').textContent = title; $('stateDescription').textContent = message;
  $('retry').hidden = signedOut; $('signin').hidden = !signedOut;
  $('signin').href = `/login?next=${encodeURIComponent(`/model?url=${encodeURIComponent(suppliedPath)}`)}`;
  $('renderStatus').textContent = 'MODEL UNAVAILABLE';
}
function updateCamera() {
  camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * distance, target.y + Math.sin(pitch) * distance, target.z + Math.cos(yaw) * Math.cos(pitch) * distance);
  camera.lookAt(target);
}
function zoom(factor) { if (!camera) return; distance = THREE.MathUtils.clamp(distance * factor, initialDistance * .18, initialDistance * 4); updateCamera(); }
function reset() { yaw = .65; pitch = .33; distance = initialDistance; updateCamera(); }
function resize() {
  if (!renderer || !camera) return;
  const width = stage.clientWidth, height = stage.clientHeight;
  renderer.setSize(width, height, false); camera.aspect = width / Math.max(1, height); camera.updateProjectionMatrix();
}
function environment() {
  const room = new THREE.Scene(); room.background = new THREE.Color('#d8e0de');
  const panels = [];
  for (const [x,y,z,sx,sy,power] of [[0,8,0,12,12,3],[-7,3,2,6,9,2],[7,4,-3,4,8,4]]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx,sy), new THREE.MeshBasicMaterial({color:new THREE.Color(1,1,1).multiplyScalar(power),side:THREE.DoubleSide}));
    mesh.position.set(x,y,z); mesh.lookAt(0,2,0); room.add(mesh); panels.push(mesh);
  }
  const pmrem = new THREE.PMREMGenerator(renderer); environmentTarget = pmrem.fromScene(room,.04); scene.environment = environmentTarget.texture; pmrem.dispose();
  panels.forEach(p=>{p.geometry.dispose();p.material.dispose();});
}
function setupRenderer() {
  renderer = new THREE.WebGLRenderer({canvas:$('canvas'),antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color('#e9ece4');
  camera = new THREE.PerspectiveCamera(36,1,.01,1000);
  scene.add(new THREE.HemisphereLight(0xdfefff,0x777163,2.3));
  const key = new THREE.DirectionalLight(0xfff4dc,3.1); key.position.set(9,15,8); key.castShadow = true;
  key.shadow.mapSize.set(2048,2048); Object.assign(key.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:50}); key.shadow.normalBias=.035; key.shadow.bias=-.0001; scene.add(key);
  const fill = new THREE.DirectionalLight(0xb9d8f1,1.2); fill.position.set(-8,4,-5); scene.add(fill);
  floor = new THREE.Mesh(new THREE.CircleGeometry(45,96),new THREE.MeshStandardMaterial({color:0xe2e6db,roughness:.95,metalness:0})); floor.rotation.x=-Math.PI/2; floor.position.y=-.025; floor.receiveShadow=true; scene.add(floor);
  grid = new THREE.GridHelper(24,24,0x80927d,0xa8b69e); grid.position.y=.001; grid.material.transparent=true; grid.material.opacity=.32; grid.visible=false; scene.add(grid);
  environment(); resize();
  new ResizeObserver(resize).observe(stage);
  $('canvas').addEventListener('webglcontextlost',event=>{event.preventDefault();showError('The view was interrupted.','Your graphics session was interrupted. Reload the viewer to try again.');});
}
async function start() {
  try {
    if (!safePath) throw new Error('Choose a supported GLB file from your location workspace.');
    const identity = await fetch('/api/me',{credentials:'same-origin',cache:'no-store',signal:controller.signal});
    const account = await identity.json();
    if (!identity.ok || !account.user) { showError('Sign in to see this model.','This model belongs to the signed-in location workspace.',true);return; }
    $('stateTitle').textContent='Opening your model';
    const response = await fetch(suppliedPath,{credentials:'same-origin',signal:controller.signal});
    if (response.status===401 || response.status===403) {showError('Sign in to see this model.','Your session may have expired. Sign in again to open the file.',true);return;}
    if (!response.ok) throw new Error(response.status===404?'This model could not be found. Check the location attachment in your workspace.':'The model could not be downloaded. Please try again.');
    const data = await response.arrayBuffer();
    if (data.byteLength < 12 || new DataView(data).getUint32(0,true)!==0x46546c67) throw new Error('This attachment is not a binary glTF model. Upload a .glb file for this location.');
    if (new DataView(data).getUint32(4,true)!==2) throw new Error('This viewer supports glTF 2.0 binary models. Export the file as a current GLB and try again.');
    $('stateTitle').textContent='Building the view'; $('stateDescription').textContent='Preparing the supplied geometry and materials.';
    setupRenderer();
    const manager = new THREE.LoadingManager();
    manager.setURLModifier(value=>{
      if (value.startsWith('blob:') || /^data:(image\/(png|jpeg|webp)|application\/octet-stream);base64,/i.test(value)) return value;
      const resource = new URL(value,location.origin);
      if (resource.origin!==location.origin || !(/^\/api\/files\/[A-Za-z0-9-]{1,100}$/.test(resource.pathname) || /^\/experience\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(png|jpg|jpeg|webp|bin)$/i.test(resource.pathname))) throw new Error('This model references an unsupported external asset. Export a self-contained GLB with embedded textures.');
      return resource.href;
    });
    const gltf = await new GLTFLoader(manager).parseAsync(data,suppliedPath.slice(0,suppliedPath.lastIndexOf('/')+1));
    model = gltf.scene;
    const bounds = new THREE.Box3().setFromObject(model);
    if (bounds.isEmpty()) throw new Error('This model contains no visible geometry. Export the visible scene as a GLB and try again.');
    const size = bounds.getSize(new THREE.Vector3()); const longest = Math.max(size.x,size.y,size.z);
    if (!Number.isFinite(longest) || longest<=0) throw new Error('The model bounds could not be calculated. Check its scale before exporting.');
    const scale = 9/longest; model.scale.multiplyScalar(scale);
    const fittedBounds = new THREE.Box3().setFromObject(model); const center = fittedBounds.getCenter(new THREE.Vector3());
    model.position.sub(new THREE.Vector3(center.x,fittedBounds.min.y,center.z));
    const finalBounds = new THREE.Box3().setFromObject(model); finalBounds.getCenter(target);
    const fittedSize = finalBounds.getSize(new THREE.Vector3());
    initialDistance = Math.max(fittedSize.length()*.52/Math.sin(THREE.MathUtils.degToRad(camera.fov*.5)),10);
    if (camera.aspect<1) initialDistance/=camera.aspect;
    let meshes=0,triangles=0; const materials=new Set();
    model.traverse(object=>{ if(object.isMesh){meshes++;object.castShadow=true;object.receiveShadow=true;object.frustumCulled=false;triangles+=(object.geometry.index?object.geometry.index.count:object.geometry.attributes.position?.count||0)/3;(Array.isArray(object.material)?object.material:[object.material]).forEach(material=>materials.add(material));} });
    scene.add(model);reset();
    if (gltf.animations.length) {mixer=new THREE.AnimationMixer(model);gltf.animations.forEach(clip=>mixer.clipAction(clip).play());animationPlaying=!reducedMotion;$('animation').hidden=false;$('animation').setAttribute('aria-pressed',String(animationPlaying));}
    $('modelName').textContent=suppliedPath.startsWith('/api/files/')?'Uploaded location model':suppliedPath.split('/').pop().replace(/\.glb$/i,'').replaceAll('-',' ');
    $('assetInfo').textContent=`${meshes.toLocaleString()} meshes · ${Math.round(triangles).toLocaleString()} triangles · ${(data.byteLength/1048576).toFixed(1)} MB`;
    state.hidden=true;
    const clock=new THREE.Clock();
    function animate(){animationId=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);if(autoRotate){yaw+=dt*.18;updateCamera();}if(mixer&&animationPlaying)mixer.update(dt);renderer.render(scene,camera);}
    animate();
  } catch(error) {
    if(error.name==='AbortError')return;
    console.error('Model viewer:',error);
    const compressed=/draco|meshopt|ktx/i.test(error.message||'');
    showError('We couldn’t open this model.',compressed?'This file uses a compression extension that is not available here. Export an uncompressed GLB with embedded textures.':error.message||'The model could not be rendered in this browser.');
  }
}
$('retry').addEventListener('click',()=>location.reload());
$('reset').addEventListener('click',()=>{if(camera)reset();});
$('zoomIn').addEventListener('click',()=>zoom(.8)); $('zoomOut').addEventListener('click',()=>zoom(1.25));
$('rotate').addEventListener('click',()=>{autoRotate=!autoRotate;$('rotate').setAttribute('aria-pressed',String(autoRotate));});
$('animation').addEventListener('click',()=>{animationPlaying=!animationPlaying;$('animation').setAttribute('aria-pressed',String(animationPlaying));});
$('grid').addEventListener('click',()=>{if(!grid)return;grid.visible=!grid.visible;$('grid').setAttribute('aria-pressed',String(grid.visible));});
$('wireframe').addEventListener('click',()=>{if(!model)return;isWireframe=!isWireframe;model.traverse(object=>{if(object.isMesh)(Array.isArray(object.material)?object.material:[object.material]).forEach(material=>{material.wireframe=isWireframe;});});$('wireframe').setAttribute('aria-pressed',String(isWireframe));});
function backdrop(dark){if(!scene)return;scene.background.set(dark?'#1c3343':'#e9ece4');floor.material.color.set(dark?'#243c48':'#e2e6db');stage.classList.toggle('dark-mode',dark);for(const id of ['light','dark']){const selected=(id==='dark')===dark;$(id).classList.toggle('is-active',selected);$(id).setAttribute('aria-pressed',String(selected));}}
$('light').addEventListener('click',()=>backdrop(false));$('dark').addEventListener('click',()=>backdrop(true));
$('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(stage.requestFullscreen)await stage.requestFullscreen();}catch{ $('instructions').textContent='Fullscreen is unavailable in this browser.';}});
const canvas=$('canvas');
canvas.addEventListener('pointerdown',event=>{if(!camera)return;canvas.setPointerCapture(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});});
canvas.addEventListener('pointermove',event=>{const last=pointers.get(event.pointerId);if(!last||!camera)return;const entries=[...pointers.entries()];if(entries.length===2){const other=entries.find(([id])=>id!==event.pointerId)[1];const before=Math.hypot(last.x-other.x,last.y-other.y);const after=Math.hypot(event.clientX-other.x,event.clientY-other.y);if(after>0)zoom(before/after);}else{yaw-=(event.clientX-last.x)*.007;pitch=THREE.MathUtils.clamp(pitch+(event.clientY-last.y)*.006,-.15,1.45);updateCamera();}pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,event=>pointers.delete(event.pointerId));
canvas.addEventListener('wheel',event=>{if(!camera)return;event.preventDefault();zoom(Math.exp(THREE.MathUtils.clamp(event.deltaY,-150,150)*.002));},{passive:false});
canvas.addEventListener('contextmenu',event=>event.preventDefault());
stage.addEventListener('keydown',event=>{if(!camera || event.target!==stage)return;const key=event.key;if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','=','0'].includes(key)){event.preventDefault();if(key==='ArrowLeft')yaw-=.1;if(key==='ArrowRight')yaw+=.1;if(key==='ArrowUp')pitch=Math.min(1.45,pitch+.1);if(key==='ArrowDown')pitch=Math.max(-.15,pitch-.1);if(key==='+'||key==='=')zoom(.9);if(key==='-')zoom(1.1);if(key==='0')reset();updateCamera();}});
if(window.matchMedia('(pointer:coarse)').matches)$('instructions').textContent='Drag to orbit · Pinch to zoom';
window.addEventListener('beforeunload',()=>{controller.abort();cancelAnimationFrame(animationId);mixer?.stopAllAction();environmentTarget?.dispose();renderer?.dispose();});
start();
