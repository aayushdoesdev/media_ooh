import { GLTFLoader } from './vendor/GLTFLoader.js';

// Physically scaled coastal-road environment. All placements are illustrative.
export function buildEnvironment({ THREE, scene, renderer, point, roadX, rand }) {
  const group = new THREE.Group(); group.name = 'Palm Beach environment'; scene.add(group);
  const roots = [group], materials = [], vegetationMeshes = [], sprites = [];
  let hour=16.25,weather='clear',routePosition=100;
  const textureLoader=new THREE.TextureLoader();
  const software = renderer.constructor.name === 'SoftwareRenderer';
  const p = (s, x = 0, y = 0) => point(s, x, y);
  const dummy = new THREE.Object3D();
  const mat = (color, opts = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .88, ...opts }); materials.push(m); return m; };
  const concrete = mat('#c6c3b7'), darkConcrete = mat('#535852'), steel = mat('#778079', { metalness: .66, roughness: .45 });
  const glazing = mat('#384a50', { metalness: .32, roughness: .27 });
  function box(w,h,d,m,x,y,z,parent=group) { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh; }
  function cylinder(a,b,r,m,parent=group,segments=7) { const v=new THREE.Vector3().subVectors(b,a);const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,v.length(),segments),m);o.position.copy(a).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());o.castShadow=true;parent.add(o);return o; }
  function texture(size, painter, repeatX=1, repeatY=1) { const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');painter(ctx,size);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(repeatX,repeatY);tex.anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||1);return tex; }
  const roadMap=texture(512,(ctx,n)=>{
    const im=ctx.createImageData(n,n);for(let i=0;i<im.data.length;i+=4){const noise=rand()*15;im.data[i]=51+noise;im.data[i+1]=53+noise;im.data[i+2]=52+noise;im.data[i+3]=255;}ctx.putImageData(im,0,0);
    for(let i=0;i<900;i++){ctx.fillStyle=rand()>.5?'#d2d0bf10':'#13181512';const x=rand()*n,y=rand()*n;ctx.fillRect(x,y,1+rand()*2,1+rand()*2);}
    // Light wheel polishing, worn patching and hairline aggregate seams.
    for(let i=0;i<4;i++){const x=(i+.35)*n/4;const g=ctx.createLinearGradient(x-18,0,x+18,0);g.addColorStop(0,'#0000');g.addColorStop(.5,'#a0a19113');g.addColorStop(1,'#0000');ctx.fillStyle=g;ctx.fillRect(x-18,0,36,n);}
    ctx.strokeStyle='#1c222229';ctx.lineWidth=.8;for(let i=0;i<3;i++){ctx.beginPath();let x=rand()*n,y=rand()*n;ctx.moveTo(x,y);for(let j=0;j<7;j++){x+=(rand()-.5)*30;y+=15+rand()*20;ctx.lineTo(x,y)}ctx.stroke();}
  });
  const roadBump=texture(256,(ctx,n)=>{const im=ctx.createImageData(n,n);for(let i=0;i<im.data.length;i+=4){const v=110+rand()*45;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}ctx.putImageData(im,0,0)});roadBump.colorSpace=THREE.NoColorSpace;
  const asphalt=mat('#ffffff',{map:roadMap,bumpMap:roadBump,bumpScale:.016,roughness:.96});
  textureLoader.load('./world-assets/asphalt-color.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities?.getMaxAnisotropy?.()||1);asphalt.map=t;asphalt.needsUpdate=true;});
  textureLoader.load('./world-assets/asphalt-normal.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;asphalt.normalMap=t;asphalt.normalScale=new THREE.Vector2(.22,.22);asphalt.needsUpdate=true;});
  textureLoader.load('./world-assets/asphalt-roughness.jpg',t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;asphalt.roughnessMap=t;asphalt.needsUpdate=true;});
  const shoulderMap=texture(256,(ctx,n)=>{ctx.fillStyle='#b1ad9b';ctx.fillRect(0,0,n,n);for(let i=0;i<5000;i++){const l=120+rand()*70;ctx.fillStyle=`rgba(${l},${l},${l-10},.14)`;ctx.fillRect(rand()*n,rand()*n,2,2)}ctx.strokeStyle='#7b7c713b';ctx.lineWidth=2;ctx.strokeRect(0,0,n,n);ctx.beginPath();ctx.moveTo(n/2,0);ctx.lineTo(n/2,n);ctx.stroke()});
  const sidewalk=mat('#e5e1d3',{map:shoulderMap});
  const grassMap=texture(256,(ctx,n)=>{ctx.fillStyle='#788264';ctx.fillRect(0,0,n,n);for(let i=0;i<11000;i++){ctx.strokeStyle=rand()>.5?'#929b7d4a':'#49553a58';ctx.beginPath();const x=rand()*n,y=rand()*n;ctx.moveTo(x,y);ctx.lineTo(x+rand()*2-1,y-2-rand()*5);ctx.stroke();}});
  const grass=mat('#aaa68c',{map:grassMap,roughness:1});
  const mud=mat('#6c7360',{map:grassMap,roughness:1});
  const lanePaint=mat('#e1dfce',{roughness:1});
  function ribbon(a,b,y,material,start=-140,end=1360,repeatWidth=5,repeatLength=12){
    const positions=[],uvs=[],indices=[];let j=0;
    for(let s=start;s<=end;s+=4){positions.push(roadX(s)+a,y,-s,roadX(s)+b,y,-s);uvs.push(a/repeatWidth,s/repeatLength,b/repeatWidth,s/repeatLength);if(j){const k=j*2;indices.push(k-2,k-1,k,k,k-1,k+1);}j++;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();const m=new THREE.Mesh(g,material);m.receiveShadow=true;m.userData.surface=true;group.add(m);return m;
  }
  // Segment-aligned surface geometry keeps terrain and road rendering stable.
  ribbon(-450,-19,-.18,mud,-140,1360,12,12);ribbon(19,430,-.18,grass,-140,1360,12,12);
  ribbon(-15,15,.01,asphalt,-140,1360,6,12);ribbon(-1.25,1.25,.16,concrete);ribbon(-1.02,1.02,.23,grass);
  ribbon(-18.1,-15.25,.04,sidewalk,-140,1360,2,2);ribbon(15.25,18.1,.04,sidewalk,-140,1360,2,2);
  ribbon(-19,-18.1,-.06,grass);ribbon(18.1,19,-.06,grass);
  for(const x of [-14.6,-1.6,1.6,14.6])ribbon(x-.065,x+.065,.03,lanePaint);
  // A worn sandy shoulder, subtle wheel-polished lanes and service repair patches.
  const shoulderDirt=mat('#918e77',{map:grassMap});ribbon(-15.24,-14.95,.012,shoulderDirt);ribbon(14.95,15.24,.012,shoulderDirt);
  const patchMat=mat('#424745',{map:roadMap,roughness:.92});const patchMesh=[];for(let z=240;z<1200;z+=280){const repair=box(2.4,.014,5.3,patchMat,roadX(z)-8.4,.025,-z);repair.rotation.y=.04;patchMesh.push(repair);}
  function instances(geo,material,placements,name){const mesh=new THREE.InstancedMesh(geo,material,placements.length);mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;placements.forEach((v,i)=>{dummy.position.set(v[0],v[1],v[2]);dummy.rotation.set(0,v[3]||0,0);dummy.scale.set(v[4]||1,v[5]||1,v[6]||1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;group.add(mesh);return mesh;}
  const yaw=s=>-Math.atan((roadX(s+1)-roadX(s-1))/2);
  const dashes=[];for(let s=-130;s<1350;s+=10)for(const x of [-10.15,-5.8,5.8,10.15])dashes.push([roadX(s)+x,.037,-s,yaw(s)]);instances(new THREE.BoxGeometry(.10,.014,3.2),lanePaint,dashes,'Worn lane markings');
  const kerbLength=software?5:1.2;const kerbsWhite=[],kerbsBlack=[];for(let s=-130;s<1350;s+=kerbLength)for(const x of [-15.15,-1.17,1.17,15.15]){((Math.floor(s/kerbLength)%2)?kerbsWhite:kerbsBlack).push([roadX(s)+x,.13,-s,yaw(s)]);}instances(new THREE.BoxGeometry(.24,.25,kerbLength),concrete,kerbsWhite,'Light kerbs');instances(new THREE.BoxGeometry(.24,.25,kerbLength),darkConcrete,kerbsBlack,'Dark kerbs');
  // Recessed drain covers and roadside barrier posts.
  const drains=[];for(let s=-100;s<1340;s+=24)for(const x of [-14.9,14.9])drains.push([roadX(s)+x,.034,-s,yaw(s)]);instances(new THREE.BoxGeometry(.32,.015,.65),darkConcrete,drains,'Storm drains');
  const posts=[];for(let s=-100;s<1340;s+=5)posts.push([roadX(s)-18.25,.57,-s,yaw(s)]);instances(new THREE.BoxGeometry(.10,1.1,.08),steel,posts,'Barrier posts');
  const rails=[];for(let s=-100;s<1340;s+=5)rails.push([roadX(s)-18.25,.87,-s,yaw(s)]);
  // Folded W-beam section, not a square railing: two corrugations catch the light.
  const rp=[[-.05,-.16],[.035,-.12],[-.03,-.045],[.055,0],[-.03,.045],[.035,.12],[-.05,.16]],rv=[],ri=[];
  for(let i=0;i<rp.length;i++){rv.push(rp[i][0],rp[i][1],-2.51,rp[i][0],rp[i][1],2.51);if(i){const q=i*2;ri.push(q-2,q,q-1,q,q+1,q-1)}}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rv,3));rg.setIndex(ri);rg.computeVertexNormals();const railSteel=steel.clone();railSteel.side=THREE.DoubleSide;instances(rg,railSteel,rails,'Corrugated galvanised W-beam guardrail');
  const markerMat=mat('#e8e4cd'),redReflector=mat('#aa3626',{emissive:'#8e2918',emissiveIntensity:.16}),whiteReflector=mat('#e9dfaf',{emissive:'#fff2b8',emissiveIntensity:.12});
  const reflectorPlaces=[];for(let z=-60;z<1340;z+=25){reflectorPlaces.push([roadX(z)-18.14,1.03,-z,yaw(z)]);}
  instances(new THREE.BoxGeometry(.05,.12,.21),whiteReflector,reflectorPlaces,'Guardrail reflectors');
  const markerPosts=[],markerFaces=[];for(let z=-50;z<1330;z+=38){markerPosts.push([roadX(z)+18.5,.48,-z,yaw(z)]);markerFaces.push([roadX(z)+18.5,.76,-z+.1,yaw(z)]);}instances(new THREE.BoxGeometry(.13,.9,.13),markerMat,markerPosts,'Road edge delineators');instances(new THREE.BoxGeometry(.09,.13,.014),redReflector,markerFaces,'Delineator red reflectors');
  // Short directional site markers stay explicitly illustrative.
  function roadSign(z,x,label,sub){const g=new THREE.Group();g.position.copy(p(z,x));group.add(g);box(.1,3.6,.1,steel,0,1.8,0,g);const c=document.createElement('canvas');c.width=512;c.height=192;const ct=c.getContext('2d');ct.fillStyle='#164b45';ct.fillRect(0,0,512,192);ct.strokeStyle='#d6dfd1';ct.lineWidth=7;ct.strokeRect(7,7,498,178);ct.fillStyle='#eef3df';ct.font='600 37px sans-serif';ct.fillText(label,25,78);ct.font='22px sans-serif';ct.fillText(sub,25,133);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshStandardMaterial({map:tex,roughness:.8,side:THREE.DoubleSide});const face=new THREE.Mesh(new THREE.PlaneGeometry(3.8,1.42),m);face.position.set(0,3.4,.07);g.add(face);}
  roadSign(285,-19.6,'PALM BEACH ROAD','DEMO CORRIDOR   ↑');roadSign(775,20,'CITY EDGE','VIRTUAL SITE VISIT   ↑');

  // Creek follows a shallow meander beyond the roadside vegetation.
  const waterMap=texture(256,(ctx,n)=>{ctx.fillStyle='#7eaaa8';ctx.fillRect(0,0,n,n);for(let i=0;i<1600;i++){ctx.strokeStyle=rand()>.5?'#dfeded22':'#345f6324';ctx.lineWidth=.5;const x=rand()*n,y=rand()*n;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+4+rand()*26,y+rand());ctx.stroke();}});
  const water=mat('#7d9b96',{map:waterMap,metalness:.4,roughness:.32});
  ribbon(-450,-245,-.12,water,-140,1360,24,18);
  const creekP=[],creekUV=[],creekI=[];for(let i=0;i<=180;i++){const s=-140+i*8.3,offset=-130-Math.sin(s/150)*35-Math.sin(s/70)*13,width=10+Math.sin(s/45)*2;creekP.push(roadX(s)+offset-width,-.115,-s,roadX(s)+offset+width,-.115,-s);creekUV.push(0,s/12,1,s/12);if(i){const k=i*2;creekI.push(k-2,k-1,k,k,k-1,k+1)}}const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.Float32BufferAttribute(creekP,3));cg.setAttribute('uv',new THREE.Float32BufferAttribute(creekUV,2));cg.setIndex(creekI);cg.computeVertexNormals();const cm=new THREE.Mesh(cg,water);cm.userData.surface=true;group.add(cm);
  // Apartment typologies: podiums, inset glazing, balcony bands and rooftop services.
  function facadeMap(base,seedOffset,floors=16,columns=8){return texture(512,(ctx,n)=>{ctx.fillStyle=base;ctx.fillRect(0,0,n,n);const cw=n/columns,ch=n/floors;for(let row=0;row<floors;row++)for(let col=0;col<columns;col++){const x=col*cw,y=row*ch;ctx.fillStyle='#333c3a22';ctx.fillRect(x,y+ch*.94,cw,ch*.06);const wx=x+cw*.2,wy=y+ch*.15,ww=cw*.56,wh=ch*.61;ctx.fillStyle=(row+col+seedOffset)%7===0?'#65736e':'#33484e';ctx.fillRect(wx,wy,ww,wh);const g=ctx.createLinearGradient(wx,wy,wx+ww,wy+wh);g.addColorStop(0,'#a1b9ba4d');g.addColorStop(1,'#0b252f55');ctx.fillStyle=g;ctx.fillRect(wx,wy,ww,wh);ctx.fillStyle='#e2dfcf96';ctx.fillRect(wx+ww*.49,wy,Math.max(.7,cw*.018),wh);ctx.fillStyle='#e2ddc1a0';ctx.fillRect(wx-cw*.03,wy+wh+ch*.025,ww+cw*.06,Math.max(1,ch*.055));if(rand()<.15){ctx.fillStyle='#8b9286';ctx.fillRect(x+cw*.68,y+ch*.62,cw*.14,ch*.17);ctx.fillStyle='#464d4670';for(let k=0;k<4;k++)ctx.fillRect(x+cw*.69,y+ch*(.65+k*.03),cw*.11,1);}}for(let i=0;i<1800;i++){ctx.fillStyle='#463f330a';ctx.fillRect(rand()*n,rand()*n,.8,rand()*5)}});}
  const facades=['#c9c7bb','#bcb9ab','#d3c8b4','#aebcba','#c9c8be'].map((c,i)=>mat('#ffffff',{map:facadeMap(c,i),roughness:.85}));
  const balcony=mat('#babdb5'),rooftop=mat('#73776e');
  const buildingPlacements=[];for(let s=-60;s<1360;s+=122){buildingPlacements.push({s:s+rand()*28,x:83+rand()*34,w:21+rand()*15,d:24+rand()*12,floors:5+Math.floor(rand()*10),type:Math.floor(rand()*3)});if(Math.floor((s+60)/122)%2===0)buildingPlacements.push({s:s+43,x:170+rand()*60,w:25+rand()*16,d:26+rand()*10,floors:11+Math.floor(rand()*6),type:Math.floor(rand()*3)});}
  const balconyPlacements=[], roofboxes=[],windowMaterials=[];
  function windowGlow(floors,columns,seed){return texture(256,(ctx,n)=>{ctx.fillStyle='#000';ctx.fillRect(0,0,n,n);const w=n/columns,h=n/floors;for(let row=0;row<floors;row++)for(let col=0;col<columns;col++){if((row*17+col*31+seed*11)%7<3){ctx.fillStyle=['#c4b183','#c8be9e','#b2babb'][(row+col)%3];ctx.fillRect(col*w+w*.2,row*h+h*.15,w*.56,h*.61);}}});}

  buildingPlacements.forEach((b,i)=>{const height=b.floors*3.15,base=p(b.s,b.x);const mainMaterial=mat('#ffffff',{map:facadeMap(['#c9c6ba','#bfbcb0','#d3c8b4','#bdc6c2','#d7d0bf'][i%5],i,b.floors,Math.max(4,Math.round(b.w/4))),roughness:.91});const main=box(b.w,height,b.d,mainMaterial,base.x,height/2,base.z);main.name='Residential tower';main.userData.shadowKind='building';mainMaterial.emissive=new THREE.Color('#fff0cd');mainMaterial.emissiveMap=windowGlow(b.floors,Math.max(4,Math.round(b.w/4)),i);mainMaterial.emissiveIntensity=0;windowMaterials.push(mainMaterial);
    box(b.w+8,3.5,b.d+6,facades[(i+2)%5],base.x,1.75,base.z);box(b.w+1.2,.45,b.d+1.2,concrete,base.x,height+.2,base.z);
    const detailed=b.s<500;
    if(b.type===0){for(let floor=2;floor<=b.floors;floor++){const y=floor*3.15;balconyPlacements.push([base.x-b.w/2-.8,y,base.z,0,2.1,.16,b.d*.83]);balconyPlacements.push([base.x+b.w/2+.8,y,base.z,0,2.1,.16,b.d*.83]);if(detailed){box(.08,.7,b.d*.83,glazing,base.x-b.w/2-1.8,y+.35,base.z);box(.08,.7,b.d*.83,glazing,base.x+b.w/2+1.8,y+.35,base.z)}}}
    else if(b.type===1){box(2,height+1,b.d+1.2,concrete,base.x-b.w*.3,height/2,base.z);box(2,height+1,b.d+1.2,concrete,base.x+b.w*.3,height/2,base.z);for(let floor=3;floor<b.floors;floor+=3)balconyPlacements.push([base.x,floor*3.15,base.z,0,b.w+1,.15,b.d+1]);}
    else {box(b.w*.42,height*.17,b.d*.8,facades[(i+1)%5],base.x,height*1.085,base.z);box(b.w*.46,.5,b.d*.84,concrete,base.x,height*1.17,base.z);}
    box(5,2.6,5,rooftop,base.x+2,height+1.5,base.z-2);box(2,1.8,3,steel,base.x-4,height+1,base.z+4);
    // Entrance walkway, a planted court and a low boundary wall.
    box(b.w+14,.08,5,sidewalk,base.x,.02,base.z+b.d/2+5);box(b.w+12,1.2,.25,concrete,base.x,.6,base.z+b.d/2+8);
  });
  instances(new THREE.BoxGeometry(1,1,1),balcony,balconyPlacements,'Recessed balcony floor bands');
  // A few low-rise plots prevent the continuous wall-of-towers effect.
  for(let s=180;s<1350;s+=340){const base=p(s,45);box(16,5,12,facades[2],base.x,2.5,base.z);box(17,.35,13,concrete,base.x,5.1,base.z);box(13,2.4,.2,glazing,base.x,2.5,base.z+6.2);}
  // Curved arm street lighting, with visible fixture lenses at dusk.
  const lampLens=mat('#e9e4cc',{emissive:'#ffe0a4',emissiveIntensity:.05,roughness:.2});const lampHeads=[],lightPools=[],lightFootprints=[];
  const poolTexture=texture(64,(ctx,n)=>{ctx.clearRect(0,0,n,n);const g=ctx.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);g.addColorStop(0,'rgba(255,227,167,.55)');g.addColorStop(.45,'rgba(255,220,151,.24)');g.addColorStop(1,'rgba(255,220,151,0)');ctx.fillStyle=g;ctx.fillRect(0,0,n,n);});const poolMaterial=new THREE.MeshBasicMaterial({map:poolTexture,color:'#fff0cc',transparent:true,opacity:0,depthWrite:false});

  const poleGeo=new THREE.CylinderGeometry(.08,.14,9.8,7);const polePlaces=[];
  for(let s=-80;s<1350;s+=47){const base=p(s,16.7);polePlaces.push([base.x,4.9,base.z,yaw(s)]);const g=new THREE.Group();g.position.copy(base);group.add(g);cylinder(new THREE.Vector3(0,9.75,0),new THREE.Vector3(-1.8,10.4,0),.06,steel,g);cylinder(new THREE.Vector3(-1.8,10.4,0),new THREE.Vector3(-3.1,10.3,0),.055,steel,g);const head=box(1.2,.17,.44,steel,-3.35,10.3,0,g);box(.95,.04,.33,lampLens,-3.35,10.19,0,g);lampHeads.push(head);const pool=new THREE.Mesh(new THREE.PlaneGeometry(11,21),poolMaterial);pool.rotation.x=-Math.PI/2;pool.position.copy(p(s,10,.029));pool.userData.contactShadow=true;group.add(pool);lightFootprints.push(pool);
    if(!software&&s>=0&&s<=1200){const light=new THREE.PointLight('#ffe1a8',0,24,2);light.position.copy(base).add(new THREE.Vector3(-3.3,9.9,0));group.add(light);lightPools.push(light);}
  }instances(poleGeo,steel,polePlaces,'Tapered streetlight columns');
  // Photographic/rendered plant cutouts are used at distance; GLB foliage near road.
  const loaders=new THREE.TextureLoader(),glbLoader=new GLTFLoader();
  const vegetationRoot=new THREE.Group();vegetationRoot.name='Mangroves and palms';group.add(vegetationRoot);
  const signS=[180,350,530,710,900,1080];const nearSign=s=>signS.some(q=>Math.abs(s-q)<22);
  const mangrovePositions=[],palmPositions=[];
  for(let s=-80;s<1320;s+=17){if(!nearSign(s))mangrovePositions.push({s:s+rand()*5,x:-31-rand()*9,k:.73+rand()*.42,a:rand()*6});}
  for(let row=-120;row<1340;row+=13)for(let col=-43;col> -246;col-=12){const s=row+(rand()-.5)*8,x=col+(rand()-.5)*7;const creek=-130-Math.sin(s/150)*35-Math.sin(s/70)*13;if(Math.abs(x-creek)<15)continue;mangrovePositions.push({s,x,k:.98+rand()*.63,a:rand()*6,far:true});}
  for(let s=-80;s<1320;s+=39){palmPositions.push({s,x:0,k:.73+rand()*.16,a:rand()*6});if(!nearSign(s))palmPositions.push({s:s+14,x:22.4,k:.86+rand()*.22,a:rand()*6});}
  function addPlantSprites(path,positions,w,h,kind){loaders.load(path,tex=>{tex.colorSpace=THREE.SRGBColorSpace;const material=new THREE.SpriteMaterial({map:tex,color:'#ffffff',alphaTest:.14,transparent:true,depthWrite:true});materials.push(material);positions.forEach(v=>{const sp=new THREE.Sprite(material);sp.center.set(.5,.02);sp.position.copy(p(v.s,v.x,.08));sp.scale.set(w*v.k,h*v.k,1);sp.name=kind;sp.userData.plant=true;sp.userData.shadowKind='plant';sp.castShadow=true;sp.userData.plantSeed=v.a;sp.visible=software||!v.detailed;vegetationRoot.add(sp);sprites.push(sp);v.sprite=sp;});},undefined,()=>{});}
  addPlantSprites('./assets/vegetation/mangrove.png',mangrovePositions,10.1,8.2,'Mangrove canopy');addPlantSprites('./assets/vegetation/palm.png',palmPositions,9,11.2,'Coconut palm');
  function attachPlant(model,positions){if(software)return;model.updateMatrixWorld(true);const selected=positions.filter(v=>!v.far);model.traverse(o=>{if(!o.isMesh)return;const mesh=new THREE.InstancedMesh(o.geometry,o.material,selected.length);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=o.name||'Detailed vegetation';selected.forEach((v,i)=>{dummy.position.copy(p(v.s,v.x,0));dummy.rotation.set(0,v.a,0);dummy.scale.setScalar(v.k);dummy.updateMatrix();const matrix=new THREE.Matrix4().multiplyMatrices(dummy.matrix,o.matrixWorld);mesh.setMatrixAt(i,matrix);});mesh.instanceMatrix.needsUpdate=true;vegetationRoot.add(mesh);vegetationMeshes.push(mesh)});selected.forEach(v=>{if(v.sprite)v.sprite.visible=false;v.detailed=true;});}
  glbLoader.load('./assets/vegetation/mangrove.glb',g=>attachPlant(g.scene,mangrovePositions),undefined,()=>{});glbLoader.load('./assets/vegetation/palm.glb',g=>attachPlant(g.scene,palmPositions),undefined,()=>{});
  // An irregular low canopy joins the mature trees into a continuous wetland.
  // The creek mask leaves its actual water channel open.
  const forestMap=texture(256,(ctx,n)=>{ctx.fillStyle='#3e5233';ctx.fillRect(0,0,n,n);for(let i=0;i<12000;i++){const x=rand()*n,y=rand()*n,r=.5+rand()*2.5;ctx.fillStyle=['#64774c','#526941','#3d5435','#72845a','#435b35'][Math.floor(rand()*5)];ctx.beginPath();ctx.ellipse(x,y,r,r*.5,rand()*6,0,Math.PI*2);ctx.fill();}});
  const forestMaterial=mat('#b8c6a1',{map:forestMap,roughness:1});
  const fp=[],fu=[],fi=[];let fn=0;for(let s=-120;s<1340;s+=12)for(let x=-42;x> -246;x-=12){const creek=-130-Math.sin(s/150)*35-Math.sin(s/70)*13;if(Math.abs(x-creek)<19)continue;const y=1.8+Math.sin(s*.09+x*.2)*.5;fp.push(roadX(s)+x,y,-s,roadX(s)+x-12,y+.1,-s,roadX(s+12)+x,y+.2,-s-12,roadX(s+12)+x-12,y,-s-12);fu.push(0,0,1,0,0,1,1,1);fi.push(fn,fn+2,fn+1,fn+1,fn+2,fn+3);fn+=4;}const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fg.setAttribute('uv',new THREE.Float32BufferAttribute(fu,2));fg.setIndex(fi);fg.computeVertexNormals();const fm=new THREE.Mesh(fg,forestMaterial);fm.receiveShadow=true;fm.userData.surface=true;vegetationRoot.add(fm);
  // Soft contact shadows keep plant cards and building podiums attached to terrain.
  const shadowTexture=texture(128,(ctx,n)=>{ctx.clearRect(0,0,n,n);const grad=ctx.createRadialGradient(n/2,n/2,2,n/2,n/2,n/2);grad.addColorStop(0,'rgba(10,19,12,.48)');grad.addColorStop(.5,'rgba(10,19,12,.28)');grad.addColorStop(1,'rgba(10,19,12,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,n,n);});
  const shadowMaterial=new THREE.MeshBasicMaterial({map:shadowTexture,color:'#ffffff',transparent:true,opacity:.8,depthWrite:false,alphaTest:.015});
  function contactShadow(s,x,w,d,y=.022){const sh=new THREE.Mesh(new THREE.PlaneGeometry(w,d),shadowMaterial);sh.rotation.x=-Math.PI/2;sh.position.copy(p(s,x,y));sh.userData.contactShadow=true;group.add(sh);}
  mangrovePositions.filter(v=>!v.far).forEach(v=>contactShadow(v.s,v.x,12*v.k,9*v.k));
  palmPositions.forEach(v=>contactShadow(v.s,v.x,5*v.k,4*v.k,v.x===0?.245:.025));
  buildingPlacements.forEach(v=>contactShadow(v.s,v.x,v.w+22,v.d+22,.03));
  // Patchy low verge shrubs add ground contact without hiding advertising faces.
  const shrubs=[];for(let s=-100;s<1350;s+=12){if(!nearSign(s))shrubs.push([roadX(s)+25,.55,-s,rand()*6,1+rand(),.7,1.2]);}const shrubMat=mat('#61714a');instances(new THREE.IcosahedronGeometry(1,1),shrubMat,shrubs,'Low planted verge');
  // Analytic sky is a rendering element, not a screen overlay; the sun follows controls.
  const skyUniforms={top:{value:new THREE.Color('#729fc7')},horizon:{value:new THREE.Color('#d0d6d0')},sunDirection:{value:new THREE.Vector3(-.4,.4,-.7).normalize()},sunColor:{value:new THREE.Color('#ffe2b0')},clouds:{value:.35},sunStrength:{value:1},night:{value:0}};
  const skyMaterial=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyUniforms,
   vertexShader:`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
   fragmentShader:`varying vec3 vD;uniform vec3 top;uniform vec3 horizon;uniform vec3 sunDirection;uniform vec3 sunColor;uniform float clouds;uniform float sunStrength;uniform float night;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){return noise(p)*.53+noise(p*2.03)*.26+noise(p*4.13)*.13+noise(p*8.21)*.08;}
void main(){vec3 d=normalize(vD);float up=max(0.0,d.y);vec3 c=mix(horizon,top,pow(up,.45));float sd=max(0.0,dot(d,sunDirection));float glow=pow(sd,38.0)*.22+pow(sd,260.0)*.35+smoothstep(.99972,.99994,sd)*3.0;c+=sunColor*glow*sunStrength;
vec2 q=d.xz/(up+.18);float a=fbm(q*1.5+vec2(2.3,5.1));float cloud=smoothstep(.55-clouds*.13,.72-clouds*.13,a)*smoothstep(.015,.2,up);c=mix(c,mix(vec3(.93,.94,.92),vec3(.2,.26,.32),night),cloud*clouds*.88);gl_FragColor=vec4(c,1.0);}`});
  const skyDome=new THREE.Mesh(new THREE.SphereGeometry(1550,24,16),skyMaterial);skyDome.name='Atmospheric sun and cloud dome';skyDome.renderOrder=-100;skyDome.frustumCulled=false;skyDome.userData.softwareSkip=true;group.add(skyDome);
  let phase=0,night=false;
  function refreshSky(){
    const daylight=hour>=6&&hour<=18.5,solar=THREE.MathUtils.clamp((hour-6)/12,0,1),alt=Math.max(.02,Math.sin(solar*Math.PI)*.9),az=(hour-12)*.19;
    const direction=new THREE.Vector3(Math.sin(az),alt,-Math.cos(az)).normalize();night=!daylight;
    const rain=weather==='rain',warm=daylight&&!rain&&(hour<8||hour>15.5),overcast=weather==='overcast'||rain,haze=weather==='haze';
    const top=night?'#0a1729':rain?'#75858e':overcast?'#8c9b9f':warm?'#769ebc':'#5e98c4';const horizon=night?'#203345':rain?'#aab6b9':overcast?'#c2c7c3':warm?'#e4d4b6':haze?'#d4d6ca':'#c3d6df';
    skyUniforms.top.value.set(top);skyUniforms.horizon.value.set(horizon);skyUniforms.sunDirection.value.copy(direction);skyUniforms.sunColor.value.set(warm?'#ffe0a4':'#fff3d5');skyUniforms.sunStrength.value=night?0:rain?.04:overcast?.15:haze?.5:1;skyUniforms.clouds.value=night?.12:overcast?1:haze?.22:.44;skyUniforms.night.value=night?1:0;
    scene.userData.sky={top,horizon,sunDirection:direction.toArray(),sunColor:warm?'#ffe0a4':'#fff3d5',sunStrength:skyUniforms.sunStrength.value,clouds:skyUniforms.clouds.value,night,hour,weather};
    scene.background.set(horizon);if(scene.fog){scene.fog.color.set(horizon);scene.fog.density=rain?.0032:night?.0027:overcast?.0024:haze?.0031:.00165;}
    scene.traverse(o=>{if(o.isDirectionalLight){o.color.set(night?'#8fa8c4':warm?'#ffe1b4':'#fff3e1');o.intensity=night?.11:rain?.45:overcast?.75:2.4;o.position.copy(p(routePosition)).addScaledVector(direction,190);if(o.target)o.target.position.copy(p(routePosition));}if(o.isHemisphereLight)o.intensity=night?.33:overcast?1.65:1.25;});
    lampLens.emissiveIntensity=night?4:hour>16?.3:.03;poolMaterial.opacity=night?.55:0;windowMaterials.forEach(m=>m.emissiveIntensity=night?.65:0);lightPools.forEach(l=>l.intensity=night?20:0);for(const sp of sprites)sp.material.color.set(night?'#536575':'#ffffff');water.color.set(night?'#1a3645':warm?'#81958a':'#80a7a5');asphalt.roughness=rain?.44:weather==='overcast'?.82:.96;asphalt.color.set(rain?'#b0b8bc':'#ffffff');asphalt.metalness=rain?.035:0;sidewalk.color.set(rain?'#b6b8b1':'#e5e1d3');water.roughness=rain?.56:.32;
  }
  function updateAtmosphere(time){hour=time==='night'?20:time==='day'?12:16.25;refreshSky();}
  function setSun(value){const v=Number(value);hour=THREE.MathUtils.clamp(Number.isFinite(v)?v:12,0,24);refreshSky();}
  function setWeather(value){weather=['clear','haze','overcast','rain'].includes(value)?value:'clear';refreshSky();}
  function update(s,dt=0){phase+=dt;routePosition=s;waterMap.offset.x=phase*.0007;skyDome.position.copy(p(s,0,0));for(const l of lightPools)l.visible=Math.abs(-l.position.z-s)<160;const d=skyUniforms.sunDirection.value;scene.traverse(o=>{if(o.isDirectionalLight){o.position.copy(p(s)).addScaledVector(d,190);o.target.position.copy(p(s));}});}
  refreshSky();
  return {roots,updateAtmosphere,update,setSun,setWeather,attachVegetation({tree,palm}={}){if(tree)attachPlant(tree,mangrovePositions);if(palm)attachPlant(palm,palmPositions);}};
}
