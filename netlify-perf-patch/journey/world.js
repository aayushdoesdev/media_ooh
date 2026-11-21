import {createStation} from './station.js?v=30';

// An original, illustrative Mumbai city, in metres. v14 drops the miniature-on-a-plinth look: the city
// runs on to a hazy horizon under a real sky, with textured roads, black-and-yellow kerbs, footpaths,
// plastered buildings with grills, sunshades and rooftop tanks, traffic and trees (see realism.js).
// It stays an invented place: no surveyed location, site or inventory is implied.
export function createWorld(THREE, scene, look) {
  const root=new THREE.Group(); root.name='AD Media — illustrative Mumbai city'; scene.add(root);
  const {M,T,low,rand}=look;
  const metal=M.galvanised,darkMetal=M.darkMetal,glass=M.glass,paint=M.paint,concrete=M.concrete,concreteLight=M.concreteLight;
  const warm=new THREE.MeshStandardMaterial({color:'#fff3d6',emissive:'#ffd58a',emissiveIntensity:.12,roughness:.4});
  const navy=new THREE.MeshStandardMaterial({color:'#1d3540',roughness:.6});
  const orange=new THREE.MeshStandardMaterial({color:'#e8592f',roughness:.55});
  const awnings=['#c4442c','#2f5f9e','#d99a22','#3c7a4e','#8a2e3b'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.85}));
  const shutter=look.triplanar(new THREE.MeshStandardMaterial({color:'#a3aaac',roughness:.45,metalness:.55}),T.sheet,1.2);
  const acUnit=new THREE.MeshStandardMaterial({color:'#d9dbd6',roughness:.6});
  const unitBox=new THREE.BoxGeometry(1,1,1),unitCylinder=new THREE.CylinderGeometry(1,1,1,12),unitSphere=new THREE.IcosahedronGeometry(1,1);
  // Flat markings never cast shadows; on phones, nor do fine facade details (window glass, shutters, AC units,
  // grills), whose shadows are too small to see there.
  const batches=new Map(),up=new THREE.Vector3(0,1,0),flat=new Set([paint,M.yellowPaint]),fine=new Set([glass,M.glassLight,acUnit,shutter,darkMetal]);
  function instance(geo,mat,pos,scale,rotation=0){let entry=batches.get(geo);if(!entry){entry=new Map();batches.set(geo,entry);}let list=entry.get(mat);if(!list){list=[];entry.set(mat,list);}const q=rotation?.isQuaternion?rotation:new THREE.Quaternion().setFromAxisAngle(up,rotation||0);list.push(new THREE.Matrix4().compose(new THREE.Vector3(...pos),q,new THREE.Vector3(...scale)));}
  function box(w,h,d,mat,x,y,z,rot=0){instance(unitBox,mat,[x,y,z],[w,h,d],rot);}
  function cylinder(r,h,mat,x,y,z,rotation){instance(unitCylinder,mat,[x,y,z],[r,h,r],rotation);}
  function beam(a,b,r,mat=metal){const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),dir=bv.clone().sub(av);instance(unitCylinder,mat,av.clone().add(bv).multiplyScalar(.5).toArray(),[r,dir.length(),r],new THREE.Quaternion().setFromUnitVectors(up,dir.normalize()));}
  const tilt=(rx,ry=0)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,0,'YXZ'));
  function mesh(geo,mat,parent=root,cast=true){const m=new THREE.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;}
  function flush(){for(const [geo,materials] of batches)for(const [mat,items] of materials){const m=new THREE.InstancedMesh(geo,mat,items.length);items.forEach((a,i)=>m.setMatrixAt(i,a));m.castShadow=!flat.has(mat)&&!(low&&fine.has(mat));m.receiveShadow=true;m.name='Batched city detail';root.add(m);}batches.clear();}

  // Land, sea wall and sea run on to the horizon.
  look.addGround(root);
  const coast=look.coastX;

  // A strip between two edges, swept along a path; its winding is checked against the side it should face.
  function sweep(n,edge,mat,vScale,want){
    const pos=[],uv=[],idx=[];let s=0,last=null;
    for(let i=0;i<=n;i++){const a=edge(i,0),b=edge(i,1);if(last)s+=Math.hypot(a[0]-last[0],a[2]-last[2]);last=a;pos.push(...a,...b);const v=vScale?s/vScale:i;uv.push(0,v,1,v);}
    const a=edge(0,0),b=edge(0,1),c=edge(1,0),u=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],w=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
    const normal=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],flip=normal[0]*want[0]+normal[1]*want[1]+normal[2]*want[2]<0;
    for(let i=0;i<n;i++){const k=i*2;if(flip)idx.push(k,k+1,k+2,k+1,k+3,k+2);else idx.push(k,k+2,k+1,k+1,k+2,k+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    return mesh(g,mat,root,false);
  }
  // A raised slab along a path: at(i,side) gives the [x,z] of its two long edges. Top plus both sides.
  function slab(n,at,yTop,yBot,mat,{sides=true,vScale=0}={}){
    const P=(i,s,y)=>{const [x,z]=at(i,s);return [x,y,z];};
    sweep(n,(i,s)=>P(i,s,yTop),mat,vScale,[0,1,0]);
    if(sides&&yTop-yBot>.01){const [ax,az]=at(0,0),[bx,bz]=at(0,1);sweep(n,(i,s)=>P(i,0,s?yTop:yBot),mat,vScale,[ax-bx,0,az-bz]);sweep(n,(i,s)=>P(i,1,s?yTop:yBot),mat,vScale,[bx-ax,0,bz-az]);}
  }

  // The coastal road: six lanes, a planted median, painted kerbs and paved footpaths, out of sight both ways.
  const roadX=z=>-11+8*Math.sin((z+24)/39);
  function frame(z,offset=0){const dx=8/39*Math.cos((z+24)/39),length=Math.hypot(1,dx);return {x:roadX(z)+offset/length,z:z-offset*dx/length,yaw:Math.atan2(dx,1)};}
  const ROAD=[-460,460];
  function band(o1,o2,yTop,yBot,mat,{from=ROAD[0],to=ROAD[1],step=2.5,...rest}={}){const n=Math.max(2,Math.round((to-from)/step));slab(n,(i,s)=>{const p=frame(from+(to-from)*i/n,s?o2:o1);return [p.x,p.z];},yTop,yBot,mat,rest);}
  function cap(z,o1,o2,yTop,mat){const p=frame(z,(o1+o2)/2);box(Math.abs(o2-o1),yTop-.08,.12,mat,p.x,(yTop+.08)/2,p.z,p.yaw);}
  band(-9.7,9.7,.17,.08,M.asphalt,{sides:false});
  band(-.55,.55,.4,.12,M.kerb,{vScale:2.2});band(-.42,.42,.405,.4,M.soil,{sides:false});
  band(-.8,-.67,.176,.17,M.yellowPaint,{sides:false});band(.67,.8,.176,.17,M.yellowPaint,{sides:false});
  band(-9.38,-9.22,.176,.17,paint,{sides:false});band(9.22,9.38,.176,.17,paint,{sides:false});
  const JUNCTION=[38.1,47.9];
  for(const s of [-1,1])for(const [from,to] of s>0?[[ROAD[0],JUNCTION[0]],[JUNCTION[1],ROAD[1]]]:[ROAD]){
    const o=a=>s*a,pair=(a,b)=>s>0?[a,b]:[-b,-a];
    const [k1,k2]=pair(9.7,10.3),[f1,f2]=pair(10.3,13.6),[e1,e2]=pair(13.6,13.9);
    band(k1,k2,.31,.08,M.kerb,{from,to,vScale:2.2});band(f1,f2,.3,.08,M.pavers,{from,to});band(e1,e2,.34,.08,concrete,{from,to});
    if(s>0){for(const z of [from,to])if(z!==ROAD[0]&&z!==ROAD[1])cap(z,o(9.7),o(13.9),.31,concrete);}
  }
  for(let z=-300;z<300;z+=9)for(const lane of [-6.55,-3.5,3.5,6.55]){const p=frame(z,lane);box(.13,.02,3,paint,p.x,.18,p.z,p.yaw);}
  function zebra(zc){for(let o=-9.05;o<=9.1;o+=1.05){if(Math.abs(o)<.8)continue;const p=frame(zc,o);box(.55,.02,3.6,paint,p.x,.18,p.z,p.yaw);}}
  zebra(32.5);zebra(-27);
  // Twin-arm street lights on the median, warm at night.
  const lampPoints=[];
  for(let z=-300;z<=300;z+=Math.abs(z)<100?22:33){const p=frame(z);cylinder(.1,8.6,metal,p.x,4.7,p.z);cylinder(.2,.5,concrete,p.x,.6,p.z);for(const side of [-1,1]){const a=frame(z,side*2.8);beam([p.x,8.8,p.z],[a.x,9.15,a.z],.07,metal);box(1.05,.16,.42,warm,a.x,9.08,a.z,p.yaw);}if(Math.abs(z)<100)lampPoints.push([p.x,9,p.z]);}

  // A kept lawn between the road and the sea, and paving along the railway and round the station hall.
  slab(330,(i,s)=>{const z=-440+880*i/330;if(!s)return [coast(z)+5.5,z];const p=frame(z,-13.85);return [p.x,p.z];},.12,.05,M.lawn,{sides:false});
  box(8.6,.06,77,concrete,20.2,.12,-17.5);box(14,.06,58,concrete,50,.12,-19);
  // The promenade along the sea wall, with its railing.
  slab(330,(i,s)=>{const z=-440+880*i/330;return [coast(z)+(s?5.6:.12),z];},.26,0,M.pavers);
  for(let z=-200;z<200;z+=2.2){const x=coast(z)+.35,x2=coast(z+2.2)+.35;cylinder(.04,1.05,metal,x,.78,z);beam([x,1.28,z],[x2,1.28,z+2.2],.035,metal);beam([x,.86,z],[x2,.86,z+2.2],.025,metal);}

  // The access road into the station precinct: kerbs, footpaths, a zebra crossing and a car park.
  box(59.4,.09,8.7,M.asphalt,36.3,.125,43);
  const along=(x0,x1,z0,z1)=>(i,s)=>[x0+(x1-x0)*i/60,s?z1:z0];
  slab(60,along(6.8,66,38.1,38.65),.31,.08,M.kerb,{vScale:2.2});slab(60,along(6.8,66,47.35,47.9),.31,.08,M.kerb,{vScale:2.2});
  slab(60,along(10.4,66,32.4,38.1),.3,.08,M.pavers);slab(60,along(10.4,66,47.9,50.6),.3,.08,M.pavers);
  for(let x=17;x<64;x+=6)box(2.6,.02,.13,paint,x,.18,43);
  for(let z=39.3;z<47;z+=1.05)box(3.8,.02,.53,paint,12.6,.18,z);
  box(51,.09,9.9,M.asphalt,39.5,.125,55.55);
  for(let x=15.4;x<64.5;x+=2.7)box(.12,.02,5,paint,x,.18,57.9);box(49,.02,.12,paint,39.9,.18,60.35);
  box(51,.42,.3,concrete,39.5,.3,60.65);

  // Palms on the coastal strip, flowering street trees on the city side, mangroves at the water's edge.
  for(let z=-420;z<430;z+=Math.abs(z)<130?13:17){const p=frame(z,-15.2);look.palm(p.x+(rand()-.5),p.z,7.8+rand()*2.4);}
  for(const p of [[16,34.6],[26,34.6],[50,35.4],[63,34.4],[52,-60],[5,-70],[63,62]])look.palm(...p,8+rand()*2);
  for(let z=-118;z<126;z+=14){if((z>34&&z<52)||(z>-27&&z<-8)||(z>0&&z<16))continue;const p=frame(z,15.4);look.tree(p.x,p.z,2.2+rand()*1.2,rand()<.3?'flower':'green');}
  for(const p of [[5,-58],[22,-55],[71,-26],[71,-44],[69,-6],[42,75],[24,74],[12,72],[-30,50],[-31,62],[-35,-60],[-36,-72],[-27,24]])look.tree(...p,2.2+rand()*1.3,rand()<.35?'flower':'green');
  for(let z=-86;z<=86;z+=3)if(rand()<.62)look.shrub(...[frame(z).x,frame(z).z],.75+rand()*.4);
  for(let z=-118;z<120;z+=3.4+rand()*3)look.shrub(coast(z)+6.4+rand()*.6,z,.8+rand()*.5);

  // Residential fabric, after the reference images AD Media supplied (v16):
  // - "society": beige plaster with terracotta corner bands and sunshades, grilled windows, a central bay of
  //   balconies with black railings, an open stilt floor for parking, a parapet, a stair room and black tanks;
  // - "tower": white with pale green bands, glass balconies, a three-level parking podium and white tanks;
  // - "plain": the earlier plastered block with ground-floor shutters.
  const beige=look.triplanar(new THREE.MeshStandardMaterial({color:'#e9d4ae',roughness:.92}),T.plaster,7);
  const terracotta=look.triplanar(new THREE.MeshStandardMaterial({color:'#a95a3b',roughness:.88}),T.plaster,6);
  const towerWhite=look.triplanar(new THREE.MeshStandardMaterial({color:'#eeede6',roughness:.85}),T.plaster,8);
  const towerGreen=new THREE.MeshStandardMaterial({color:'#b3cd93',roughness:.8});
  const whiteTank=new THREE.MeshStandardMaterial({color:'#e9e9e4',roughness:.5});
  function building(x,z,w,d,floors,variant=0,style='plain'){
    const fh=3.1,h=floors*fh,society=style==='society',tower=style==='tower',open=society||tower;
    const wall=society?beige:tower?towerWhite:M.plaster(variant),accent=society?terracotta:tower?towerGreen:concreteLight,ledge=society?terracotta:concreteLight;
    const grillChance=society?(low?.45:.7):low?.18:.32,base=tower?3:open?1:0,y0=base*fh+.1;
    box(w+.7,.4,d+.7,concrete,x,.25,z);
    if(open){
      // Towers: a parking podium, dark inside behind white parapets on each deck; societies: an open stilt floor
      // around the lift and stair core.
      if(tower){box(w-.9,base*fh,d-.9,M.concreteDark,x,base*fh/2+.1,z);for(let b=1;b<base;b++){box(w+.14,1.05,.18,wall,x,b*fh+.79,z+d/2+.02);box(w+.14,1.05,.18,wall,x,b*fh+.79,z-d/2-.02);box(.18,1.05,d+.14,wall,x+w/2+.02,b*fh+.79,z);box(.18,1.05,d+.14,wall,x-w/2-.02,b*fh+.79,z);}}
      else box(w*.4,base*fh,d*.34,M.concreteDark,x,base*fh/2+.1,z);
      for(let b=1;b<=base;b++)box(w+.12,.34,d+.12,b===base?accent:concrete,x,b*fh+.1,z);
      const cols=Math.max(2,Math.round(w/3.6));
      for(let i=0;i<=cols;i++)for(const cz of [-d/2+.3,d/2-.3]){const cx=-w/2+.3+(w-.6)*i/cols;box(.5,base*fh,.5,concrete,x+cx,base*fh/2+.1,z+cz);box(.54,.7,.54,accent,x+cx,.6,z+cz);}
      for(const cx of [-w/2+.3,w/2-.3])box(.5,base*fh,.5,concrete,x+cx,base*fh/2+.1,z);
    }
    box(w,h-base*fh,d,wall,x,(h+base*fh)/2+.1,z);
    for(let f=base+1;f<=floors;f++)box(w+.26,.2,d+.26,f===floors?ledge:concreteLight,x,f*fh+.1,z);
    if(society)for(const sx of [-1,1])for(const sz of [-1,1])box(.62,h-base*fh,.62,accent,x+sx*(w/2-.22),(h+base*fh)/2+.1,z+sz*(d/2-.22));
    const faces=[[w,d,0],[d,w,Math.PI/2]],bayHalf=open?1.9:0;
    for(const [span,depth,rot] of faces)for(const side of [-1,1]){
      const place=(along,out,y,sx,sy,sz,mat,r=rot)=>{const lx=rot?side*out:along,lz=rot?along:side*out;box(sx,sy,sz,mat,x+lx,y,z+lz,r);};
      const bay=open&&rot===0,columns=[];for(let a=-span/2+1.6;a<=span/2-1.5;a+=3)columns.push(a);
      const middle=columns.reduce((best,a)=>Math.abs(a)<Math.abs(best)?a:best,columns[0]);
      if(bay){for(const s of [-1,1])place(middle+s*(bayHalf-.32+.28),depth/2+.06,(h+base*fh)/2+.1,.56,h-base*fh,.14,accent);}
      if(tower&&rot!==0)for(const s of [-1,1])place(s*span/4,depth/2+.05,(h+base*fh)/2+.1,.9,h-base*fh,.12,accent);
      for(const a of columns){
        if(!open){place(a,depth/2+.05,1.45,2.6,2.4,.08,shutter);place(a,depth/2+.3,3.0,2.9,.08,.6,concreteLight);}
        const inBay=bay&&a===middle;
        for(let f=base;f<floors;f++){
          const y=f*fh+.1+1.5,r=rand();
          if(inBay){
            place(a,depth/2+.03,y-.2,2.2,2.1,.06,glass);place(a,depth/2+.5,y-.95,2.6,.14,1.0,society?accent:concreteLight);
            if(tower)place(a,depth/2+.98,y-.45,2.6,.9,.04,M.glassLight);
            else{place(a,depth/2+.98,y-.08,2.6,.05,.05,darkMetal);if(!low)for(let g=-1.2;g<=1.21;g+=.3)place(a+g,depth/2+.98,y-.5,.03,.84,.03,darkMetal);}
            continue;
          }
          place(a,depth/2+.03,y,1.5,1.4,.06,glass);place(a,depth/2+.24,y+.86,1.8,.08,.5,ledge);
          if(r<grillChance){/* v27: on phones the 3 cm bars are thinner than a pixel from every shot and only shimmered; the window box stays */if(!low){for(const g of [-.7,-.35,0,.35,.7])place(a+g,depth/2+.33,y,.03,1.42,.03,darkMetal);for(const gy of [-.7,0,.7])place(a,depth/2+.33,y+gy,1.44,.03,.03,darkMetal);}place(a,depth/2+.18,y-.72,1.5,.05,.32,darkMetal);}
          else if(!open&&r<grillChance+.18){place(a,depth/2+.48,y-.93,2.1,.12,.95,concreteLight);place(a,depth/2+.94,y-.45,2.1,.05,.05,metal);if(!low)for(const g of [-1,-.5,0,.5,1])place(a+g,depth/2+.94,y-.68,.03,.5,.03,metal);}
          if(r>.8)place(a+.45,depth/2+.19,y-1.02,.82,.5,.32,acUnit);
        }
      }
    }
    for(const side of [-1,1]){box(w+.26,.9,.2,wall,x,h+.55,z+side*(d/2+.03));box(.2,.9,d+.26,wall,x+side*(w/2+.03),h+.55,z);box(w+.4,.14,.34,ledge,x,h+1.06,z+side*(d/2+.03));box(.34,.14,d+.4,ledge,x+side*(w/2+.03),h+1.06,z);}
    const sw=Math.min(4.2,w*.38),sd=Math.min(3.8,d*.34),sx=x+w*.18,sz=z-d*.14;
    box(sw,2.7,sd,wall,sx,h+1.45,sz);box(sw+.3,.15,sd+.3,ledge,sx,h+2.85,sz);
    const tanks=Math.max(1,Math.floor((sw-.1)/1.75));
    if(tower)for(let j=0;j<3;j++)cylinder(.85,1.6,whiteTank,x-w*.25+j*1.9,h+1.0,z+d*.2);
    else{box(Math.min(w*.45,4.2),.5,2.2,concrete,x-w*.18,h+.45,z+d*.22);for(let j=0;j<2;j++)cylinder(.82,1.5,M.tank,x-w*.18+(j-.5)*1.8,h+1.45,z+d*.22);for(let j=0;j<tanks;j++)cylinder(.82,1.45,M.tank,sx+(j-(tanks-1)/2)*1.75,h+3.68,sz);}
    cylinder(.04,3.4,metal,x-w*.3,h+1.8,z+d*.3);
  }
  building(62,-53,11,12,22,0,'tower');building(62,-34,11,11,8,1,'society');building(62,-15,10,12,10,2,'society');
  building(14,-62,10,10,11,3,'society');building(45,-67,10,9,8,4);building(50,67,12,10,18,5,'tower');building(33,68,11,10,6,6,'society');
  building(62,14,10,12,7,7,'society');building(60,29,9,7,5,2);

  // A market street: two-storey shophouses with glazed fronts, awnings and painted sign boards.
  function signTexture(text,bg,fg){const c=document.createElement('canvas');c.width=512;c.height=72;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,72);x.fillStyle=fg;x.font='700 38px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(text,256,38,480);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;return tx;}
  const shopSigns=[['SAI GENERAL STORES','#f3efe4','#1d3540'],['NEW CITY MEDICAL','#1f6b45','#fff'],['MUMBAI TEA HOUSE','#b8332b','#fff3d6'],['STAR MOBILES','#1f4e8c','#fff'],['SHREE SWEETS','#f2c230','#5a1d14']];
  for(let i=0;i<5;i++){
    const x=15+i*7.6,wall=M.plaster(i+3),h=7.4;
    box(7.3,h,6.5,wall,x,h/2+.1,29);box(7.5,.22,6.9,concreteLight,x,3.75,29);
    box(5.9,2.45,.07,glass,x,1.6,32.29);box(6.3,.75,.14,shutter,x,3.2,32.32);
    instance(unitBox,awnings[i],[x,3.42,33.05],[6.9,.07,1.6],tilt(.22));
    const sign=mesh(new THREE.PlaneGeometry(6.2,.86),new THREE.MeshStandardMaterial({map:signTexture(...shopSigns[i]),roughness:.5}),root,false);sign.position.set(x,4.28,32.45);
    for(const dx of [-1.7,1.7]){box(1.5,1.35,.06,glass,x+dx,5.7,32.29);box(1.75,.07,.45,concreteLight,x+dx,6.55,32.5);for(const g of [-.5,0,.5])box(.03,1.38,.03,darkMetal,x+dx+g,5.7,32.42);}
    box(7.5,.7,.18,wall,x,h+.4,32.27);cylinder(.72,1.35,M.tank,x+1.6,h+.78,28);
  }

  // Campaign surfaces remain real image/video textures; every board has engineered support.
  const loader=new THREE.TextureLoader(new THREE.LoadingManager(()=>scene.userData.invalidate?.())),boards=[],billboardMaterials=[],videos=[];
  // v25: the city's boards carry campaign creatives only (AD Media's story and the three fictional demo campaigns);
  // real site photographs are shown in the marketplace, never on the illustrative city's boards.
  function canvasTexture(text,sub,bg='#f16c3f',fg='#fff8e9'){const c=document.createElement('canvas');c.width=1280;c.height=640;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1280,640);ctx.strokeStyle=fg+'22';ctx.lineWidth=2;for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(1170,550,230+i*65,0,Math.PI*2);ctx.stroke();}ctx.fillStyle=fg;ctx.font='600 32px Arial';ctx.fillText('AD MEDIA',65,73);ctx.font='700 105px Arial';text.split('|').forEach((line,i)=>ctx.fillText(line,60,255+i*119));ctx.font='22px Arial';ctx.fillText(sub,65,575);const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;return tx;}
  const brandTexture=canvasTexture('THE CITY.|YOUR CANVAS.','OUTDOOR  /  TRANSIT  /  MUMBAI');
  // v24: the city's own boards tell a story, each line selling what outdoor does. The AD Media logo is drawn in once it loads.
  const logoImage=new Image(),logoDraws=[];logoImage.decoding='async';logoImage.onload=()=>{for(const draw of logoDraws)draw();scene.userData.invalidate?.();};logoImage.src=new URL('../brand/admedia-logo.png',import.meta.url).href;
  function drawLogo(ctx,right,top,height){if(!logoImage.complete||!logoImage.naturalWidth)return;const w=height*logoImage.naturalWidth/logoImage.naturalHeight,pad=height*.18;ctx.fillStyle='#ffffff';ctx.fillRect(right-w-pad*2,top-pad,w+pad*2,height+pad*2);ctx.drawImage(logoImage,right-w-pad,top,w,height);}
  function storyTexture(lines,sub,{w=1280,h=640,bg='#f16c3f',fg='#fff8e9',accent='#ffd166',size=104}={}){
    const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
    const draw=()=>{ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.strokeStyle=fg+'22';ctx.lineWidth=2;for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(w*.92,h*.88,Math.min(w,h)*.36+i*Math.min(w,h)*.1,0,Math.PI*2);ctx.stroke();}
      const pad=w*.05;ctx.fillStyle=accent;ctx.fillRect(pad,h*.2,Math.min(w,h)*.12,Math.max(4,h*.012));ctx.fillStyle=fg;ctx.font=`600 ${Math.round(Math.min(w,h)*.05)}px Arial`;ctx.fillText('AD MEDIA',pad,h*.15);
      drawLogo(ctx,w-pad,h*.07,Math.min(w,h)*.1);
      let fs=size;ctx.font=`800 ${fs}px Arial`;while(fs>40&&Math.max(...lines.map(l=>ctx.measureText(l).width))>w-pad*2){fs-=4;ctx.font=`800 ${fs}px Arial`;}
      const lh=fs*1.12,top=h*.52-((lines.length-1)*lh)/2+fs*.36;lines.forEach((line,i)=>{ctx.fillStyle=i===lines.length-1?accent:fg;ctx.fillText(line,pad,top+i*lh);});
      ctx.fillStyle=fg;ctx.font=`${Math.round(Math.min(w,h)*.036)}px Arial`;ctx.fillText(sub,pad,h*.92);tx.needsUpdate=true;};
    draw();logoDraws.push(draw);return tx;
  }
  // A long strip for a bridge face: one line, the logo at the right.
  function storyStrip(text,{bg='#16255c',fg='#fff8ec',accent='#f25a38'}={}){
    const c=document.createElement('canvas');c.width=2048;c.height=192;const ctx=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
    const draw=()=>{ctx.fillStyle=bg;ctx.fillRect(0,0,2048,192);ctx.fillStyle=accent;ctx.fillRect(0,0,26,192);ctx.fillRect(0,176,2048,16);
      let fs=96;ctx.font=`800 ${fs}px Arial`;while(fs>40&&ctx.measureText(text).width>1560){fs-=4;ctx.font=`800 ${fs}px Arial`;}ctx.fillStyle=fg;ctx.textBaseline='middle';ctx.fillText(text,70,92);drawLogo(ctx,2010,40,104);tx.needsUpdate=true;};
    draw();logoDraws.push(draw);return tx;
  }
  // v26: the home page keeps AD Media's own story on every board in every chapter, so the three demo campaigns
  // (stills and films) load only if something asks for them.
  let maps=null,videoMaps=null;
  function demoMedia(){
    if(maps)return;
    maps={brand:brandTexture,daybreak:loader.load('/experience/assets/campaigns/daybreak.jpg'),launch:loader.load('/experience/assets/campaigns/aster.jpg'),living:loader.load('/experience/assets/campaigns/tideline.jpg')};for(const tx of Object.values(maps)){tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;}
    videoMaps={};for(const [mode,name] of [['daybreak','daybreak'],['launch','aster'],['living','tideline']]){const v=document.createElement('video');v.src=`/experience/assets/campaigns/${name}.mp4`;v.muted=true;v.loop=true;v.playsInline=true;v.preload='metadata';const tx=new THREE.VideoTexture(v);tx.colorSpace=THREE.SRGBColorSpace;videoMaps[mode]=tx;videos.push(v);v.addEventListener('error',()=>{for(const b of billboardMaterials)if(b.map===tx){b.map=maps[mode];b.emissiveMap=maps[mode];b.needsUpdate=true;}});v.addEventListener('loadeddata',()=>showReadyVideo(mode));}
  }
  function billboard(x,z,w=19,h=8.5,y=12,angle=-.2,story=null){
    const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=angle;root.add(group);const parts=new THREE.Group();
    const localBox=(a,b,c,m,px,py,pz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),m);o.position.set(px,py,pz);parts.add(o);return o;};
    const localBeam=(a,b,r,m=metal)=>{const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),dir=bv.clone().sub(av);const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,dir.length(),8),m);o.position.copy(av).add(bv).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,dir.normalize());parts.add(o);return o;};
    localBox(w+.5,h+.5,.65,darkMetal,0,y,0);const lower=y-h/2;
    for(const sx of [-w*.3,w*.3]){localBox(1.8,.6,2.1,concrete,sx,.35,0);for(const sz of [-.65,.65])localBeam([sx,.6,sz],[sx,lower,sz],.16,darkMetal);for(let sy=1;sy<lower;sy+=1.5){localBeam([sx,sy,-.65],[sx,Math.min(sy+1.5,lower),.65],.075);localBeam([sx,sy,.65],[sx,Math.min(sy+1.5,lower),-.65],.075);}}
    for(let sx=-w/2;sx<w/2;sx+=3){localBeam([sx,lower,-.5],[sx+3,y+h/2,-.5],.055);localBeam([sx,y+h/2,-.5],[sx+3,lower,-.5],.055);}
    localBox(w+1,.15,1.25,metal,0,lower-.2,.45);localBox(w+1,.06,.06,metal,0,lower+.7,1.04);for(let sx=-w/2;sx<=w/2;sx+=2.3)localBox(.055,.9,.055,metal,sx,lower+.25,1.04);
    for(const sx of [-w*.4,0,w*.4]){localBeam([sx,lower-.1,.1],[sx,lower-.4,1.5],.05);localBox(.65,.22,.42,warm,sx,lower-.37,1.5);}
    for(const {material,geometry} of look.bake(parts))mesh(geometry,material,group);
    const material=new THREE.MeshStandardMaterial({map:story||brandTexture,emissiveMap:story||brandTexture,emissive:'#fff6dd',emissiveIntensity:.12,roughness:.65});material.userData.brand=story||brandTexture;billboardMaterials.push(material);
    const face=mesh(new THREE.PlaneGeometry(w,h),material,group,false);face.position.set(0,y,.34);boards.push(group);return group;
  }
  billboard(-28,13,21,9.5,14,-.17,storyTexture(['MUMBAI LOOKS UP.','BE WHAT IT SEES.'],'HOARDINGS  /  SCREENS  /  STATIONS  /  TRAINS'));billboard(10,-40,15,7,12,-.45,storyTexture(['THE CITY.','YOUR CANVAS.'],'OUTDOOR  /  TRANSIT  /  MUMBAI',{bg:'#1d3f8f',accent:'#ffd166'}));

  // A bus shelter on the city-side footpath: cantilever roof, glass back, bench and an illuminated panel.
  {const f=frame(-4,12.1),g=new THREE.Group();g.position.set(f.x,.3,f.z);g.rotation.y=f.yaw;root.add(g);const parts=new THREE.Group();
   const part=(sx,sy,sz,m,px,py,pz)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(px,py,pz);parts.add(o);};
   part(2.5,.1,7.6,concrete,.1,.05,0);part(2.7,.12,7.9,metal,-.05,2.75,0);for(const pz of [-3.5,0,3.5])part(.12,2.7,.12,metal,1.05,1.37,pz);
   part(.04,2.1,7.2,M.glassLight,1.1,1.45,0);part(.45,.07,4,darkMetal,.75,.62,-.6);for(const pz of [-2.3,1.1])part(.06,.55,.06,metal,.75,.33,pz);
   part(1.35,2.4,.22,navy,.25,1.35,3.75);
   for(const {material,geometry} of look.bake(parts))mesh(geometry,material,g);
   const shelterStory=storyTexture(['EVERY','WAIT','IS A','VIEW.'],'BUS SHELTERS',{w:640,h:1176,size:132}),shelterAd=mesh(new THREE.PlaneGeometry(1.2,2.2),new THREE.MeshStandardMaterial({map:shelterStory,emissiveMap:shelterStory,emissive:'#fff',emissiveIntensity:.15}),g,false);shelterAd.position.set(.25,1.38,3.87);shelterAd.material.userData.brand=shelterStory;billboardMaterials.push(shelterAd.material);}
  // A gantry sign over the road, carried from the median.
  {const p=frame(-7),sign=mesh(new THREE.PlaneGeometry(6,3),new THREE.MeshStandardMaterial({map:canvasTexture('CITY|TRANSIT','ILLUSTRATIVE NETWORK','#1f5a3c','#f4eedc'),roughness:.7}),root,false),a=frame(-7,5.6);
   cylinder(.16,8.4,metal,p.x,4.4,p.z);beam([p.x,8.2,p.z],[frame(-7,7.4).x,8.2,frame(-7,7.4).z],.12,metal);sign.position.set(a.x,6.6,a.z+.15);sign.rotation.y=p.yaw;}

  // v24: a foot-over-bridge across the road, like the ones AD Media sells: stair towers, a covered deck and a long
  // panel on each face, facing the traffic both ways.
  const storyFaces=[];{
    const z0=30,a=frame(z0,-16.5),b=frame(z0,15.5),c=frame(z0,-.5),yaw=c.yaw,ax=Math.sin(yaw),az=Math.cos(yaw);
    // open steel stair towers: four posts, a half landing, two flights (the upper one rising under the deck),
    // handrails and a canopy
    for(const t of [a,b]){
      const m=t===a?1:-1,P=(lx,lz,y)=>[t.x+m*lx*az+lz*ax,y,t.z-m*lx*ax+lz*az];
      for(const lx of [-1.95,1.95])for(const lz of [-1.95,1.95])beam(P(lx,lz,0),P(lx,lz,9.1),.12,darkMetal);
      box(4.2,.24,2.0,concrete,...P(0,1.15,3.2),yaw);box(4.6,.5,1.2,concreteLight,...P(0,-2.5,.25),yaw);
      box(1.75,.2,5.0,concrete,...P(-1.02,-.35,1.6),tilt(-.7,yaw));box(1.75,.2,5.0,concrete,...P(1.02,0,4.8),tilt(.7,yaw));
      for(const lx of [-1.92,-.12])beam(P(lx,-2.1,1.0),P(lx,1.7,4.2),.05,metal);
      for(const lx of [.12,1.92])beam(P(lx,1.7,4.27),P(lx,-2.1,7.47),.05,metal);
      box(4.8,.3,4.8,metal,...P(0,0,9.2),yaw);
    }
    box(32,.45,3.4,concrete,c.x,6.4,c.z,yaw);box(32.6,.24,3.9,metal,c.x,9.2,c.z,yaw);
    for(const s of [-1,1])box(32,1.05,.1,metal,c.x+ax*s*1.66,7.15,c.z+az*s*1.66,yaw);
    for(const off of [-12,-6,0,6,12]){const p=frame(z0,off-.5);for(const s of [-1,1])cylinder(.09,2.7,metal,p.x+ax*s*1.62,7.8,p.z+az*s*1.62);}
    for(const [s,text] of [[1,'CAN\u2019T SKIP. CAN\u2019T SCROLL. OUTDOOR IS ALWAYS ON.'],[-1,'EVERY CROSSING SEES YOU.']]){
      const tex=storyStrip(text,s>0?{}:{bg:'#f25a38',accent:'#16255c'}),m=new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:'#fff6dd',emissiveIntensity:.15,roughness:.6});storyFaces.push(m);
      const face=mesh(new THREE.PlaneGeometry(24,2.25),m,root,false);face.position.set(c.x+ax*s*1.98,7.8,c.z+az*s*1.98);face.rotation.y=yaw+(s>0?0:Math.PI);}
  }
  // v24: a digital screen on the sea side, cycling the city's story (it keeps its own creatives in every chapter).
  billboard(-30,74,16,8,12.5,-1.15);const screenMaterial=billboardMaterials.pop(),screenStories=[
    storyTexture(['SEE THE PLACE.','BOOK IT RIGHT.'],'AD MEDIA  /  PHYGITAL OUTDOOR',{bg:'#101a33',accent:'#f25a38'}),
    storyTexture(['DAY OR NIGHT.','ALWAYS ON.'],'DIGITAL SCREENS  /  AD MEDIA',{bg:'#f25a38',accent:'#ffd166'}),
    storyTexture(['NO SKIP BUTTON.','JUST YOUR BRAND.'],'HOARDINGS  /  SCREENS  /  STATIONS  /  TRAINS',{bg:'#1d3f8f',accent:'#ffd166'}),
  ];let screenIndex=0;screenMaterial.map=screenMaterial.emissiveMap=screenStories[0];screenMaterial.emissiveIntensity=.55;storyFaces.push(screenMaterial);

  // An observation gate visually explains counting without displaying invented data.
  const observationZ=53,of=frame(observationZ);for(const side of [-1,1]){const p=frame(observationZ,side*11.5);cylinder(.15,7.8,metal,p.x,4.2,p.z);}const ol=frame(observationZ,-11.5),or=frame(observationZ,11.5);beam([ol.x,8,ol.z],[or.x,8,or.z],.16,metal);for(const side of [-1,1]){const p=frame(observationZ,side*6);box(.48,.34,.9,concreteLight,p.x,7.75,p.z);box(.31,.2,.04,navy,p.x,7.73,p.z+.47);}const scanMaterial=new THREE.MeshBasicMaterial({color:'#f0784b',transparent:true,opacity:.06,side:THREE.DoubleSide,depthWrite:false});const scan=mesh(new THREE.PlaneGeometry(20,7),scanMaterial,root,false);scan.position.set(of.x,3.9,of.z);scan.rotation.y=of.yaw;scan.receiveShadow=false;

  // People give a consistent human scale: at the shelter, the shops, the promenade and the car park.
  // People are photo cut-outs (v16) from the images AD Media supplied, turned to face the camera.
  function person(x,z,i=0,y0=.3){look.sprite(i%2?'woman':'man',x,y0,z,i%2?1.58+((i*37)%7)/50:1.68+((i*37)%7)/45);}
  {let i=0;const at=(z,o)=>{const p=frame(z,o);return [p.x,p.z];};
   for(const [z,o] of [[-6,11.2],[-3.6,11],[-1.5,11.4],[0,11.9],[-9,12.6],[20,11.6],[24,12.2],[60,11.1],[-40,-12],[-62,-11.5]])person(...at(z,o),i++);
   for(const [x,z] of [[13,34],[18,35],[22.6,33.6],[31,34.4],[37.5,35],[44,33.8],[55,36],[59,34.6],[20,49],[33,49.4],[47,48.6]])person(x,z,i++);
   for(let z=-100;z<110;z+=rand()*16+6)person(coast(z)+2+rand()*3,z,i++,.26);}
  for(const p of [[15.5,33.2],[39,33.2],[61.5,33.2]]){cylinder(.34,.9,metal,p[0],.75,p[1]);cylinder(.37,.07,navy,p[0],1.24,p[1]);}

  // Station generator works in local coordinates, on the east side of the same site.
  const stationParent=new THREE.Group();stationParent.position.set(30,0,-18);root.add(stationParent);const station=createStation(THREE,stationParent,look);
  // v24: the platform panels carry their own lines of the story in the brand chapters.
  {const lines=[storyTexture(['MOVE','WITH THE','CITY.'],'STATIONS  /  PLATFORMS',{w:768,h:1024,size:150}),storyTexture(['WAIT.','LOOK.','REMEMBER.'],'STATION PANELS',{w:768,h:1024,size:150,bg:'#1d3f8f'})];
   (station.adMaterials||[]).forEach((m,i)=>{const t=lines[i%2];m.map=m.emissiveMap=t;m.userData.brand=t;m.needsUpdate=true;});}
  billboardMaterials.push(...(station.adMaterials||[]));

  // Traffic: cars, kaali-peeli taxis, auto-rickshaws and buses keep to the left, lane by lane, never overlapping.
  // One instanced mesh per vehicle kind and material, so the whole fleet costs a few dozen draw calls.
  const kinds=look.vehicleKinds(),fleet=[],parked=[],LOOP=440,perLane=low?5:8,lanes=[2,5,8],laneSpeed=[9.4,8.1,6.6];
  const pattern=['hatch','taxi','sedan','auto','suv','tempo','taxi','hatch','sedan','auto','taxi','bus','hatch','sedan','taxi','tempo'];let next=0;
  for(const direction of [1,-1])for(let li=0;li<3;li++)for(let j=0;j<perLane;j++){
    let kind=pattern[(next++)%pattern.length];if((kind==='bus'||kind==='tempo')&&li===0)kind='sedan';if(kind==='bus'&&li===1)kind='tempo';if(kind==='auto'&&li===0)kind='hatch';
    fleet.push({kind,lane:lanes[li]*direction,direction,speed:laneSpeed[li],offset:j*LOOP/perLane+rand()*(LOOP/perLane-17),colour:look.carColours[(next*7)%look.carColours.length]});
  }
  for(let b=0;b<18;b++)if(rand()<.55)parked.push({kind:['hatch','sedan','suv','taxi'][b%4],x:15.4+1.35+b*2.7,z:57.6,yaw:rand()<.5?0:Math.PI,colour:look.carColours[(b*3)%look.carColours.length]});
  for(const [x,yaw] of [[24,0],[29,0],[41,Math.PI],[52,Math.PI]])parked.push({kind:'auto',x,z:x<35?40.1:45.9,yaw:yaw+Math.PI/2,colour:'#000'});
  const foot={},kindMeshes={},m4=new THREE.Matrix4(),qv=new THREE.Quaternion(),pv=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),tint=new THREE.Color();
  for(const [name,info] of Object.entries(kinds)){
    const members=[...fleet,...parked].filter(v=>v.kind===name);if(!members.length)continue;members.forEach((v,i)=>{v.slot=i;});
    // Only the parts big enough to matter cast shadows (body, cabin glass, wheels), not lamps and trims.
    const whole=new THREE.Box3().setFromObject(info.group).getSize(new THREE.Vector3()),volume=whole.x*whole.y*whole.z,part=new THREE.Vector3();foot[name]=whole;
    kindMeshes[name]=look.bake(info.group).map(({material,geometry})=>{const im=new THREE.InstancedMesh(geometry,material,members.length);geometry.computeBoundingBox();geometry.boundingBox.getSize(part);im.castShadow=!look.bakeShadows&&part.x*part.y*part.z>volume*.08;im.receiveShadow=true;im.frustumCulled=false;im.name='Traffic: '+name;if(info.tint&&material===info.group.userData.paint)members.forEach(v=>im.setColorAt(v.slot,tint.set(v.colour)));root.add(im);return im;});
  }
  // v19, lighter tier: the sun's shadow map is drawn once there, so each vehicle carries a soft contact shadow
  // (offset a little away from the sun) instead of a live shadow.
  let blobs=null;
  if(look.bakeShadows){const all=[...fleet,...parked];all.forEach((v,i)=>{v.blob=i;});blobs=new THREE.InstancedMesh(look.blobGeometry,look.blobMaterial(.5),all.length);blobs.name='Traffic contact shadows';blobs.frustumCulled=false;blobs.renderOrder=1;root.add(blobs);}
  const shrink=new THREE.Vector3(),blobSize=new THREE.Vector3();
  function placeVehicle(v,x,y,z,yaw,scale=1){qv.setFromAxisAngle(up,yaw);m4.compose(pv.set(x,y,z),qv,scale===1?one:shrink.setScalar(Math.max(.001,scale)));for(const im of kindMeshes[v.kind])im.setMatrixAt(v.slot,m4);
    if(blobs){const f=foot[v.kind],k=Math.max(.001,scale);m4.compose(pv.set(x-.3,y+.025,z-.4),qv,blobSize.set((f.x+.5)*k,1,(f.z+.45)*k));blobs.setMatrixAt(v.blob,m4);}}
  for(const v of parked)placeVehicle(v,v.x,.17,v.z,v.yaw);

  flush();
  let mode='brand',night=false,playing=true,appliedMode=null,mediaGeneration=0,disposed=false;
  let mediaVisible=!document.hidden;
  // v24: in the brand chapters every board shows its own line of the story.
  function brandBoards(){for(const material of billboardMaterials){const map=material.userData.brand||brandTexture;material.map=map;material.emissiveMap=map;material.needsUpdate=true;}scene.userData.invalidate?.();}
  function mapBoards(map){for(const material of billboardMaterials){if(material.map===map&&material.emissiveMap===map)continue;material.map=map;material.emissiveMap=map;material.needsUpdate=true;}scene.userData.invalidate?.();}
  function activeVideo(){return videoMaps?.[mode]?.image||null;}
  function showReadyVideo(requested){const video=videoMaps?.[requested]?.image;if(!disposed&&mode===requested&&video?.readyState>=2)mapBoards(videoMaps[requested]);}
  function syncMedia(){
    const generation=++mediaGeneration,requested=mode,video=activeVideo();
    for(const other of videos)if(other!==video||!playing||!mediaVisible)other.pause();
    if(!video||!playing||!mediaVisible||disposed)return;
    // Keep the poster visible until a decoded frame exists. Never rewind a campaign.
    Promise.resolve(video.play()).then(()=>{
      if(disposed||video!==activeVideo()||!playing||!mediaVisible){video.pause();return;}
      if(generation===mediaGeneration)showReadyVideo(requested);
    }).catch(()=>{if(!disposed&&generation===mediaGeneration&&mode===requested)mapBoards(maps[requested]);});
  }
  function setCampaign(next){
    const requested=['brand','daybreak','launch','living'].includes(next)?next:'brand';
    if(appliedMode===requested)return;
    mode=requested;appliedMode=requested;if(requested==='brand')brandBoards();else{demoMedia();mapBoards(maps[requested]);}syncMedia();
  }
  function setPlaying(value){const next=!!value;if(playing===next)return;playing=next;syncMedia();}
  function visibilityChanged(){mediaVisible=!document.hidden;syncMedia();}
  document.addEventListener('visibilitychange',visibilityChanged);
  // v26: night is a level from 0 (early evening) to 1 (after dark), so the city can light up gradually.
  function setNight(value){const n=Math.max(0,Math.min(1,typeof value==='number'?value:value?1:0)),L=(a,b)=>a+(b-a)*n;night=n>.5;glass.emissiveIntensity=L(0,.36);warm.emissiveIntensity=L(.12,2);for(const m of billboardMaterials)m.emissiveIntensity=L(.12,.85);for(const m of storyFaces)m.emissiveIntensity=m===screenMaterial?L(.55,1.25):L(.15,.9);station.setNight?.(n);look.setNight(n);}
  // v26: the story moments the home page drives (the train's arrival and departure, the platform panels lighting up).
  function setStory(story){station.setStory?.(story||{});scene.userData.invalidate?.();}
  function update(time,camera){
    for(const v of fleet){const z=(((time*v.speed*v.direction+v.offset)%LOOP)+LOOP)%LOOP-LOOP/2,p=frame(z,v.lane),edge=Math.min(1,(LOOP/2-Math.abs(z))/24);placeVehicle(v,p.x,.17,p.z,p.yaw+(v.direction<0?Math.PI:0),edge*edge*(3-2*edge));}
    for(const list of Object.values(kindMeshes))for(const im of list)im.instanceMatrix.needsUpdate=true;
    if(blobs)blobs.instanceMatrix.needsUpdate=true;
    station.update?.(time);scanMaterial.opacity=.04+Math.sin(time*.7)*.02;look.update(time,camera);
    {const next=Math.floor(time/6)%screenStories.length;if(next!==screenIndex){screenIndex=next;screenMaterial.map=screenMaterial.emissiveMap=screenStories[next];}}
  }
  // v26: five shots, one subject each. Every shot has its own lens (fov, degrees, for a landscape screen; portrait screens
  // widen it in scene.js) and may arc through `via` on its way to the next, to clear the bridge, the train and the
  // canopies. 0 the city from the sea; 1 the "MUMBAI LOOKS UP" hoarding, three-quarter view from over the road;
  // 2 the platform as the local pulls in; 3 on the platform among the commuters and panels; 4 the whole district from
  // high up, for the lights coming on.
  // v27: `lift` is how far up a phone's frame the shot rides (a share of its height), so the subject sits above the card;
  // `shift` moves the picture sideways there (a share of the width), to bring a subject at the frame's edge into view.
  const views=[
    {position:[-150,56,150],target:[10,10,-6],fov:42,lift:.12},
    {position:[-8.7,10,61.3],target:[-27,13.6,13],fov:34,via:[-6,17,24],lift:.12},
    {position:[19,4.5,6],target:[28.5,2.4,-20],fov:40,via:[30,9,18],lift:.12},
    {position:[38.4,2.9,10.5],target:[43.2,2.0,-11],fov:46,via:[26,34,30],lift:.17,shift:.11},
    {position:[-185,105,175],target:[12,4,-14],fov:40,lift:.12},
  ];
  // v27: small tags name the formats in frame while a shot holds (format names only: no numbers, no site names).
  // `at` is a point just above the format, in metres; `chapters` are the shots that show it.
  const tagBridge=frame(30,-.5),tagShelter=frame(-4,12.1);
  const tags=[
    {label:'Hoarding',at:[-28,19.7,13],chapters:[0,1,4]},
    {label:'Digital screen',at:[-30,17.4,74],chapters:[0,4]},
    {label:'Foot-over-bridge',at:[tagBridge.x,10.6,tagBridge.z],chapters:[0,1,4]},
    {label:'Station & trains',at:[46,8.2,-14],chapters:[0,4]},
    {label:'Bus shelter',at:[tagShelter.x,4,tagShelter.z],chapters:[1]},
    {label:'Train wrap',at:()=>station.train.visible?[27,5.5,station.train.position.z-18]:null,chapters:[2]},
    {label:'Platform panel',at:[42.2,3.8,-7],chapters:[3]},
  ];
  // The surrounding city stays clear of this detailed district, the road and the railway.
  const city=look.addSurroundings(root,(x,z,hw,hd)=>{
    if(x+hw>-50&&x-hw<76&&z+hd>-84&&z-hd<82)return true;
    if(Math.abs(x-roadX(z))<16+hw)return true;
    return z-hd<-46&&z+hd>-470&&Math.abs(x-30)<7.5+hw;
  },{frontage:z=>roadX(z)+13.9});
  // A few more trees among the surrounding blocks.
  for(const [x,z] of city.open.filter(([x,z])=>Math.hypot(x-10,z)<(low?380:560)))for(let k=0;k<3;k++)look.tree(x+(rand()-.5)*12,z+(rand()-.5)*14,2.8+rand()*1.6,rand()<.2?'flower':'green');
  for(let i=0;i<(low?40:90);i++){const a=rand()*6.28,r=90+rand()*300,x=10+Math.cos(a)*r,z=Math.sin(a)*r*1.2;if(x<coast(z)+10||Math.abs(x-roadX(z))<16||(Math.abs(x-30)<12&&z<-46)||city.placed.some(p=>Math.abs(p.x-x)<p.w/2+3&&Math.abs(p.z-z)<p.d/2+3))continue;look.tree(x,z,2.6+rand()*1.6,rand()<.25?'flower':'green');}
  look.flushTrees(root);
  // v16: the road, kerbs, footpaths, lawn and markings were about sixty separate meshes. They never move, so
  // they are merged into one mesh per material: about fifty fewer draw calls every frame.
  {
    const still=new Set([M.asphalt,M.kerb,M.pavers,M.lawn,M.soil,M.paint,M.yellowPaint,M.concrete,M.concreteLight,M.concreteDark,M.ground,M.gravel,paint,concrete,concreteLight]);
    const byMaterial=new Map();root.updateMatrixWorld(true);
    for(const o of [...root.children]){
      if(!o.isMesh||o.isInstancedMesh||o.castShadow||!still.has(o.material))continue;
      const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrix);
      if(!byMaterial.has(o.material))byMaterial.set(o.material,[]);byMaterial.get(o.material).push(g);root.remove(o);
    }
    for(const [material,list] of byMaterial){const mesh=new THREE.Mesh(look.merge(list),material);mesh.receiveShadow=true;mesh.name='Ground, merged';root.add(mesh);}
  }
  update(0);
  return {root,views,tags,update,setCampaign,setNight,setStory,setPlaying,station,boards,lampPoints,description:'Illustrative Mumbai city with outdoor, train and station advertising; no surveyed locations or inventory implied.',dispose(){disposed=true;++mediaGeneration;document.removeEventListener('visibilitychange',visibilityChanged);videos.forEach(v=>{v.pause();v.removeAttribute('src');v.load();});Object.values(maps||{}).forEach(tx=>tx.dispose());Object.values(videoMaps||{}).forEach(tx=>tx.dispose());root.traverse(o=>{if(o.isMesh){o.geometry?.dispose();}});scene.remove(root);}};
}
