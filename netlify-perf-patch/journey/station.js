/** Original architectural railway station (a terminus), in metres. With `look` (v14) it uses the realistic
 *  surface materials: concrete platforms, gravel ballast, corrugated canopies and painted-steel coaches. */
export function createStation(THREE, parent, look = null) {
  const group = new THREE.Group(); group.name = 'Mumbai railway miniature'; parent.add(group);
  const train = new THREE.Group(); train.name = 'Five-car suburban train'; group.add(train);
  // v26: five coaches (about 61 m), so the train reads as a Mumbai local rather than a short shuttle.
  const COACHES = [-24.7, -12.35, 0, 12.35, 24.7], HALF = 24.7 + 5.91;
  const cream = look ? new THREE.MeshPhysicalMaterial({color:0xe9e6dc,roughness:.35,metalness:.3,clearcoat:look.low?0:.6,clearcoatRoughness:.2}) : new THREE.MeshStandardMaterial({color:0xe8e4d9,roughness:.76});
  const chalk = new THREE.MeshStandardMaterial({color:0xf5f0e4,roughness:.79});
  const stone = look ? look.M.concrete : new THREE.MeshStandardMaterial({color:0xc7c6bc,roughness:.91});
  const edge = look ? look.M.concreteLight : new THREE.MeshStandardMaterial({color:0xe5e0d2,roughness:.85});
  const roofSheet = look ? look.M.sheet : edge, platformTop = look ? look.M.concreteLight : chalk, hallWall = look ? look.M.plaster(2) : cream;
  const steel = new THREE.MeshStandardMaterial({color:0x5b6668,roughness:.48,metalness:.5});
  const paleSteel = new THREE.MeshStandardMaterial({color:0xaeb5af,roughness:.53,metalness:.45});
  const railMat = new THREE.MeshStandardMaterial({color:0x858a86,roughness:.35,metalness:.82});
  const ballast = look ? look.M.gravel : new THREE.MeshStandardMaterial({color:0xa9aaa2,roughness:.97});
  const sleeperMat = look ? look.M.concrete : new THREE.MeshStandardMaterial({color:0xc1beb2,roughness:.93});
  const dark = new THREE.MeshStandardMaterial({color:0x283638,roughness:.62});
  const rubber = new THREE.MeshStandardMaterial({color:0x303737,roughness:.87});
  const glass = new THREE.MeshStandardMaterial({color:0x294748,roughness:.24,metalness:.4,emissive:0x223b36,emissiveIntensity:.08});
  const purple = new THREE.MeshStandardMaterial({color:0x7a4a78,roughness:.32,metalness:.3});
  const yellow = new THREE.MeshStandardMaterial({color:0xe7bb3c,roughness:.36,metalness:.2});
  const ochre = new THREE.MeshStandardMaterial({color:0xc9ac65,roughness:.87});
  const wood = new THREE.MeshStandardMaterial({color:0x9b8b6a,roughness:.9});
  const lamp = new THREE.MeshStandardMaterial({color:0xfff7cf,emissive:0xffdf9b,emissiveIntensity:.35,roughness:.4});
  const redLamp = new THREE.MeshStandardMaterial({color:0xb55141,emissive:0xd65a34,emissiveIntensity:.2});
  const greenLamp = new THREE.MeshStandardMaterial({color:0x5a8d73,emissive:0x67bd84,emissiveIntensity:.5});
  const boxGeo=new THREE.BoxGeometry(1,1,1), cylGeo=new THREE.CylinderGeometry(1,1,1,10), ballGeo=new THREE.SphereGeometry(1,10,7);
  const batches = new Map(), matrix = new THREE.Matrix4(), quaternion = new THREE.Quaternion(), euler = new THREE.Euler();
  function part(p,geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
    const key=p.uuid+geo.uuid+mat.uuid;
    if(!batches.has(key))batches.set(key,{p,geo,mat,matrices:[]});
    quaternion.setFromEuler(euler.set(rx,ry,rz));
    matrix.compose(new THREE.Vector3(x,y,z),quaternion,new THREE.Vector3(sx,sy,sz));
    batches.get(key).matrices.push(matrix.clone());
  }
  function box(p,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){part(p,boxGeo,mat,x,y,z,w,h,d,rx,ry,rz);}
  function cyl(p,mat,x,y,z,r,h,rx=0,ry=0,rz=0){part(p,cylGeo,mat,x,y,z,r,h,r,rx,ry,rz);}
  function ball(p,mat,x,y,z,r){part(p,ballGeo,mat,x,y,z,r,r,r);}
  function rod(p,mat,a,b,r=.045){
    const va=new THREE.Vector3(...a), vb=new THREE.Vector3(...b), delta=vb.clone().sub(va);
    const key=p.uuid+cylGeo.uuid+mat.uuid;
    if(!batches.has(key))batches.set(key,{p,geo:cylGeo,mat,matrices:[]});
    quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
    matrix.compose(va.add(vb).multiplyScalar(.5),quaternion,new THREE.Vector3(r,delta.length(),r));batches.get(key).matrices.push(matrix.clone());
  }
  function label(text, sub='', background='#173c3e', foreground='#f3eddf', width=1024,height=256){
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const c=canvas.getContext('2d');c.fillStyle=background;c.fillRect(0,0,width,height);c.fillStyle=foreground;c.textAlign='center';c.textBaseline='middle';
    c.font=`600 ${sub ? height*.33 : height*.45}px Arial`;c.fillText(text,width/2,sub?height*.36:height*.5,width*.92);
    if(sub){c.font=`400 ${height*.15}px Arial`;c.fillText(sub,width/2,height*.76,width*.92);}
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  function panel(p,tex,x,y,z,w,h,ry=0,emissive=.04){
    const mat=new THREE.MeshStandardMaterial({map:tex,roughness:.65,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:emissive});
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);mesh.position.set(x,y,z);mesh.rotation.y=ry;mesh.castShadow=false;mesh.receiveShadow=true;p.add(mesh);return mat;
  }

  // Individual concrete sleepers, twin running rails, fastenings, and gravel shoulders.
  for(const x of [-3,3]){
    box(group,ballast,x,.045,0,4.75,.16,80);
    for(let z=-39.5;z<40;z+=.68){
      box(group,sleeperMat,x,.17,z,2.7,.15,.24);
      if(!look?.low)for(const side of [-1,1]){box(group,steel,x+side*.84,.28,z,.21,.055,.28);} // v27: rail fastenings (21 cm) are left out on phones
    }
    for(const side of [-1,1]){
      box(group,railMat,x+side*.84,.31,0,.075,.18,80);
      box(group,railMat,x+side*.84,.41,0,.135,.055,80);
    }
    for(let z=-39;z<40;z+=4.2){
      box(group,stone,x-2.13,.13,z,.32,.19,2.8);
      box(group,stone,x+2.13,.13,z,.32,.19,2.8);
    }
  }
  if(look){
    // The line runs on south, out of sight; the north end is a terminus with buffer stops.
    for(const x of [-3,3]){
      box(group,ballast,x,.045,-240,4.75,.16,400);
      for(let z=look.low?-200.14:-439.5;z<-39.6;z+=.68)box(group,sleeperMat,x,.17,z,2.7,.15,.24); // v27: phones lay sleepers for 160 m of the approach (they are thinner than a pixel beyond)
      for(const side of [-1,1]){box(group,railMat,x+side*.84,.31,-240,.075,.18,400);box(group,railMat,x+side*.84,.41,-240,.135,.055,400);}
      box(group,steel,x,.75,39.4,2.3,.9,.35);box(group,redLamp,x,.98,39.2,2.0,.22,.06);
      for(const side of [-1,1]){cyl(group,steel,x+side*.84,.95,38.95,.09,.6,Math.PI/2);rod(group,steel,[x+side*.84,.4,39.9],[x+side*.84,.95,39.4],.06);}
    }
  }
  // Platform coping, tactile safety strip, paving joints, and drainage.
  box(group,stone,9.5,.39,0,7,.78,58);
  box(group,platformTop,9.5,.815,0,7.08,.10,58.05);
  box(group,edge,6.08,.68,0,.27,.36,58.12);
  box(group,yellow,6.35,.875,0,.24,.023,57.6);
  for(let z=-28.5;z<29;z+=1.35){
    box(group,stone,9.6,.872,z,6.6,.008,.018);
    if(!look?.low)for(let xx=6.29;xx<=6.43;xx+=.065)cyl(group,ochre,xx,.897,z,.025,.01); // v27: the 2.5 cm tactile studs are left out on phones (the yellow strip stays)
  }
  for(const x of [8,10,12])box(group,stone,x,.873,0,.02,.01,57.9);
  for(let z=-26;z<=26;z+=5.2){box(group,dark,6.58,.875,z,.24,.014,.55);for(let dz=-.22;dz<=.25;dz+=.11)box(group,paleSteel,6.58,.89,z+dz,.23,.014,.024);}
  // Tapered end ramps.
  for(const end of [-1,1]){
    const ramp=new THREE.Mesh(new THREE.BoxGeometry(7,.18,5.7),stone);ramp.position.set(9.5,.43,end*31.6);ramp.rotation.x=end*.12;ramp.receiveShadow=true;group.add(ramp);
    for(const x of [6.08,12.9]){rod(group,paleSteel,[x,1.7,end*28.7],[x,1.05,end*34.2],.035);}
  }

  // Five articulated cars (v26; three before). The shell has softly rounded roof corners.
  const bodyShape=new THREE.Shape();
  bodyShape.moveTo(-1.42,0);bodyShape.lineTo(1.42,0);bodyShape.quadraticCurveTo(1.55,0,1.55,.18);bodyShape.lineTo(1.55,2.34);bodyShape.quadraticCurveTo(1.55,2.79,1.12,2.79);bodyShape.lineTo(-1.12,2.79);bodyShape.quadraticCurveTo(-1.55,2.79,-1.55,2.34);bodyShape.lineTo(-1.55,.18);bodyShape.quadraticCurveTo(-1.55,0,-1.42,0);
  const bodyGeo=new THREE.ExtrudeGeometry(bodyShape,{depth:11.8,steps:1,bevelEnabled:false,curveSegments:5});bodyGeo.translate(0,0,-5.9);
  // v24: an AD Media wrap on every coach, the way Mumbai locals carry full-train branding: printed film over the body,
  // the doors and (as perforated film) the windows, which therefore read a shade darker. Each coach tells one line.
  const WRAP={top:3.40,bottom:1.24,length:11.8,offset:1.68},wrapMaterials=[],wrapRedraws=[];
  const wrapLogo=new Image();wrapLogo.decoding='async';wrapLogo.onload=()=>{for(const draw of wrapRedraws)draw();};wrapLogo.src=new URL('../brand/admedia-logo.png',import.meta.url).href;
  function roundedRect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}
  function truckArt(c,x0,x1,y0,h){
    const colours=['#e63946','#2a9d8f','#3a86ff','#ff7b00','#8338ec','#06d6a0'],step=h*.95;c.fillStyle='#121212';c.fillRect(x0,y0,x1-x0,h);
    for(let x=x0,i=0;x<x1;x+=step,i++){c.fillStyle=colours[i%6];c.beginPath();c.moveTo(x,y0+h*.8);c.lineTo(x+step/2,y0+h*.2);c.lineTo(x+step,y0+h*.8);c.closePath();c.fill();c.fillStyle='#fff6d8';c.beginPath();c.arc(x+step/2,y0+h*.58,h*.08,0,6.2832);c.fill();}
    c.fillStyle='#ffd23f';c.fillRect(x0,y0,x1-x0,h*.1);c.fillRect(x0,y0+h*.9,x1-x0,h*.1);
  }
  const wrapDesigns=[
    {bg:'#f9c80e',crown:'#141414',ink:'#141414',accent:'#141414',lines:['YOUR BRAND','RIDES THE CITY.'],sub:'TRAIN BRANDING  ·  AD MEDIA',band:true},
    {bg:'#16255c',crown:'#f25a38',ink:'#fff8ec',accent:'#ffd166',lines:['EVERY STOP,','A NEW CROWD.'],sub:'LOCAL TRAINS  ·  STATIONS  ·  MUMBAI',band:false},
    {bg:'#f25a38',crown:'#16255c',ink:'#fff8ec',accent:'#16255c',lines:['THIS COULD BE','YOUR TRAIN.'],sub:'TRAIN ADVERTISING  ·  AD MEDIA',band:true},
  ];
  function wrapTexture(design){
    const W=2048,H=Math.round(W*(WRAP.top-WRAP.bottom)/WRAP.length),k=W/WRAP.length; // v27: full size on phones too (the lettering is the subject of the train shot)
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');
    const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
    const X=z=>(z+WRAP.length/2)*k,Y=y=>(WRAP.top-y)*k;
    const draw=()=>{
      c.fillStyle=design.bg;c.fillRect(0,0,W,H);c.fillStyle=design.crown;c.fillRect(0,0,W,Y(3.2));
      if(design.band)truckArt(c,0,W,Y(1.47),Y(1.24)-Y(1.47));else{c.fillStyle=design.crown;c.fillRect(0,Y(1.40),W,Y(1.24)-Y(1.40));}
      // diagonal speed stripes behind the lettering
      c.save();c.globalAlpha=.13;c.fillStyle=design.ink;for(let x=X(-1.5);x<W+H;x+=.55*k){c.beginPath();c.moveTo(x,Y(3.2));c.lineTo(x+.22*k,Y(3.2));c.lineTo(x+.22*k-.9*k,Y(1.5));c.lineTo(x-.9*k,Y(1.5));c.closePath();c.fill();}c.restore();
      // the logo on a white sticker at the leading end
      const lh=.62*k,lw=lh*(wrapLogo.naturalWidth||768)/(wrapLogo.naturalHeight||311),lx=X(-5.6),ly=Y(2.62)-lh/2;
      c.fillStyle='#ffffff';roundedRect(c,lx-.1*k,ly-.1*k,lw+.2*k,lh+.2*k,.12*k);c.fill();if(wrapLogo.complete&&wrapLogo.naturalWidth)c.drawImage(wrapLogo,lx,ly,lw,lh);
      // the headline, two lines, as large as the side allows
      const left=X(-5.55)+lw+.45*k,maxW=X(5.6)-left;let fs=.82*k;c.font=`900 ${fs}px Arial, Helvetica, sans-serif`;
      while(fs>.4*k&&Math.max(...design.lines.map(l=>c.measureText(l).width))>maxW){fs-=.02*k;c.font=`900 ${fs}px Arial, Helvetica, sans-serif`;}
      c.textBaseline='alphabetic';design.lines.forEach((line,i)=>{c.fillStyle=i===1&&design.accent!==design.ink?design.accent:design.ink;c.fillText(line,left,Y(i?1.78:2.62)+fs*.36);});
      c.fillStyle=design.band?design.ink:design.accent;c.font=`700 ${.16*k}px Arial, Helvetica, sans-serif`;c.fillText(design.sub,lx,Y(3.2)-.06*k+(design.band?0:0));
      // windows under perforated film read a little darker; door leaves show their outline and the shut line
      // (v27: lighter than before, so the headline reads cleanly across them)
      for(const dz of [-5.02,-2,2,5.02]){const half=(Math.abs(dz)>4?1.05:1.3)/2;c.fillStyle='rgba(8,18,22,.2)';roundedRect(c,X(dz-half),Y(3.13),2*half*k,(3.13-2.19)*k,.05*k);c.fill();
        c.fillStyle='rgba(0,0,0,.1)';for(let yy=Y(3.11);yy<Y(2.2);yy+=.07*k)for(let xx=X(dz-half)+.035*k;xx<X(dz+half);xx+=.07*k)c.fillRect(xx,yy,.02*k,.02*k);}
      c.strokeStyle='rgba(0,0,0,.3)';c.lineWidth=Math.max(1.5,.018*k);
      for(const dz of [-3.62,0,3.62]){c.strokeRect(X(dz-.525),Y(3.305),1.05*k,2.05*k);c.beginPath();c.moveTo(X(dz),Y(3.305));c.lineTo(X(dz),Y(1.255));c.stroke();
        c.fillStyle='rgba(8,18,22,.2)';for(const d of [-.28,.28])c.fillRect(X(dz+d-.2),Y(3.19),.4*k,.72*k);}
      tex.needsUpdate=true;
    };
    draw();wrapRedraws.push(draw);return tex;
  }
  for(const design of wrapDesigns){const map=wrapTexture(design);wrapMaterials.push(look?new THREE.MeshPhysicalMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.03,roughness:.36,metalness:.08,clearcoat:look.low?0:.5,clearcoatRoughness:.25}):new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.03,roughness:.5}));}
  const wrapGeo=new THREE.PlaneGeometry(WRAP.length,WRAP.top-WRAP.bottom);
  // both sides of a coach in one draw call
  function mergeFlat(list){const out=new THREE.BufferGeometry();for(const name of ['position','normal','uv']){const size=list[0].attributes[name].itemSize,data=new Float32Array(list.reduce((n,g)=>n+g.attributes[name].array.length,0));let o=0;for(const g of list){data.set(g.attributes[name].array,o);o+=g.attributes[name].array.length;}out.setAttribute(name,new THREE.BufferAttribute(data,size));}out.computeBoundingSphere();return out;}
  for(const [coach,z] of COACHES.entries()){
    part(train,bodyGeo,cream,-3,1.06,z,1,1,1);
    {const films=[];for(const side of [-1,1]){const m=new THREE.Matrix4().compose(new THREE.Vector3(-3+side*WRAP.offset,(WRAP.top+WRAP.bottom)/2,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),side*Math.PI/2),new THREE.Vector3(1,1,1));films.push(wrapGeo.toNonIndexed().applyMatrix4(m));}
     const film=new THREE.Mesh(mergeFlat(films),wrapMaterials[coach%wrapMaterials.length]);film.name='Coach wrap, both sides';film.receiveShadow=true;film.castShadow=false;train.add(film);}
    box(train,dark,-3,.95,z,2.66,.32,11.5);
    box(train,purple,-3,1.58,z,3.13,.45,11.78);
    box(train,purple,-3,3.34,z,3.125,.1,11.79); // v24: kept under the top edge of the wrap
    box(train,paleSteel,-3,3.845,z,2.35,.13,11.65);
    for(const side of [-1,1]){
      const sx=-3+side*1.565;
      for(const dz of [-5.02,-2.0,2.0,5.02]){
        const winLength=Math.abs(dz)>4?1.05:1.3;
        box(train,paleSteel,sx,2.63,z+dz,.05,1.13,winLength+.14);
        box(train,glass,sx+side*.033,2.66,z+dz,.04,.94,winLength);
        box(train,cream,sx+side*.06,2.65,z+dz,.03,.96,.028);
        for(const yy of [2.39,2.56,2.73,2.90])box(train,steel,sx+side*.063,yy,z+dz,.022,.018,winLength);
      }
      for(const dz of [-3.62,0,3.62]){
        box(train,purple,sx,2.31,z+dz,.062,2.13,1.34); // v24: the frame stops under the wrap's top edge
        box(train,paleSteel,sx+side*.04,2.28,z+dz,.026,2.05,1.05);
        box(train,dark,sx+side*.06,2.32,z+dz,.02,2.03,.038);
        for(const d of [-.28,.28])box(train,glass,sx+side*.065,2.83,z+dz+d,.024,.72,.40);
        for(const d of [-.46,.46])rod(train,steel,[sx+side*.11,1.63,z+dz+d],[sx+side*.11,2.43,z+dz+d],.025);
        box(train,steel,sx+side*.12,1.18,z+dz,.34,.08,1.34);
      }
      // Small class lettering panels and an applied lower-body advertisement.
      const classTex=label('II','','#e8e4d9','#395250',128,128);
      panel(train,classTex,sx+side*.08,3.18,z-1.13,.38,.30,side*Math.PI/2,0);
    }
    for(const bz of [-3.84,3.84]){
      box(train,dark,-3,.64,z+bz,2.04,.38,2.28);
      for(const dz of [-.73,.73]){
        cyl(train,steel,-3,.60,z+bz+dz,.095,2.78,0,0,Math.PI/2);
        for(const side of [-1,1]){
          cyl(train,rubber,-3+side*1.27,.59,z+bz+dz,.37,.21,0,0,Math.PI/2);
          cyl(train,railMat,-3+side*1.40,.59,z+bz+dz,.235,.025,0,0,Math.PI/2);
        }
      }
      for(const side of [-1,1])box(train,paleSteel,-3+side*1.13,.82,z+bz,.16,.11,2.0);
    }
    for(const dz of [-4.1,4.1]){
      box(train,paleSteel,-3,4.00,z+dz,1.7,.27,1.5);
      for(let zz=-.58;zz<.66;zz+=.18)box(train,steel,-3,4.15,z+dz+zz,1.46,.02,.055);
    }
    box(train,stone,-3,4.01,z,1.15,.18,2.4);
  }
  // Flexible gangways and mechanical couplers between cars.
  for(const z of [-18.525,-6.175,6.175,18.525]){
    box(train,rubber,-3,2.27,z,2.38,2.26,.49);
    for(let dz=-.20;dz<=.22;dz+=.095)box(train,steel,-3,2.28,z+dz,2.5,2.34,.026);
    box(train,dark,-3,.84,z,.38,.3,.8);
  }
  const destination=label('MUMBAI LOCAL','','#233b3c','#fff4c6',1024,160),trainLamps=[];
  for(const end of [-1,1]){
    const endLamp=(end===1?lamp:redLamp).clone();trainLamps.push({end,material:endLamp});
    const zz=end*(HALF+.35);
    box(train,yellow,-3,2.30,zz,3.015,2.19,.04);
    box(train,purple,-3,1.28,zz+end*.025,2.99,.31,.05);
    box(train,cream,-3,3.44,zz,2.98,.16,.035);
    for(const dx of [-.66,.66]){
      box(train,dark,-3+dx,2.87,zz+end*.045,1.13,.77,.04);
      box(train,glass,-3+dx,2.91,zz+end*.074,.97,.59,.026);
      rod(train,steel,[-3+dx-.32,2.63,zz+end*.101],[-3+dx+.19,2.91,zz+end*.101],.018);
      cyl(train,dark,-3+dx*1.52,1.94,zz+end*.05,.14,.055,Math.PI/2);
      cyl(train,endLamp,-3+dx*1.52,1.94,zz+end*.10,.096,.028,Math.PI/2);
    }
    panel(train,destination,-3,3.53,zz+end*.055,2.25,.28,end===1?0:Math.PI,.18);
    box(train,dark,-3,1.055,zz+end*.23,.46,.27,.68);
    for(const dx of [-1.2,1.2])rod(train,steel,[-3+dx,1.5,zz+end*.12],[-3+dx,2.33,zz+end*.12],.024);
  }
  // Pantograph, insulators, roof cables: an unmistakable suburban electric train silhouette.
  for(const z of [-11.3,13.4]){
    for(const xx of [-3.64,-2.36])cyl(train,wood,xx,4.18,z,.13,.22);
    rod(train,steel,[-3.65,4.25,z-.6],[-3,5.3,z],.046);rod(train,steel,[-2.35,4.25,z-.6],[-3,5.3,z],.046);
    rod(train,steel,[-3,5.3,z],[-3.65,6.18,z+.6],.042);rod(train,steel,[-3,5.3,z],[-2.35,6.18,z+.6],.042);
    rod(train,steel,[-3.94,6.18,z+.6],[-2.06,6.18,z+.6],.045);
  }
  rod(train,dark,[-3,4.12,-HALF+1.6],[-3,4.12,HALF-1.6],.025);

  // Modular shallow-pitch platform canopies with exposed rafters and corrugated skins.
  for(const z of [-24,-16,-8,0,8,16,24]){
    cyl(group,cream,10.15,2.94,z,.105,4.2);
    box(group,edge,10.15,.94,z,.51,.17,.51);
    rod(group,paleSteel,[10.15,3.79,z],[6.12,5.18,z],.065);
    rod(group,paleSteel,[10.15,3.79,z],[13.44,5.18,z],.065);
    rod(group,paleSteel,[6.02,5.18,z],[10.15,5.76,z],.052);
    rod(group,paleSteel,[10.15,5.76,z],[13.55,5.18,z],.052);
    rod(group,paleSteel,[6.02,5.18,z],[13.55,5.18,z],.045);
    for(const xx of [7.45,8.9,11.6])rod(group,paleSteel,[xx,5.18,z],[xx+.45,5.43,z],.028);
    box(group,lamp,8.2,4.91,z,.12,.06,1.8);
  }
  for(const z of [-18,0,18]){
    box(group,roofSheet,8.08,5.49,z,4.17,.10,16.45,0,0,.139);
    box(group,roofSheet,11.85,5.49,z,3.52,.10,16.45,0,0,-.168);
    for(let zz=z-8;zz<z+8.2;zz+=look?.low?.84:.42){ // v27: every other rafter on phones
      rod(group,stone,[5.99,5.21,zz],[10.15,5.80,zz],.015);
      rod(group,stone,[10.15,5.80,zz],[13.59,5.22,zz],.015);
    }
    box(group,paleSteel,5.99,5.21,z,.13,.13,16.6);
    box(group,paleSteel,13.56,5.21,z,.13,.13,16.6);
    box(group,paleSteel,10.15,5.81,z,.14,.08,16.65);
  }
  // Electric portal gantries with lattice braces and fine overhead contact wire.
  for(const z of [-35,-13,13,35]){
    for(const x of [-8,15]){
      box(group,paleSteel,x,3.8,z,.17,7.6,.17);
      box(group,stone,x,.24,z,.7,.48,.7);
      for(let yy=.7;yy<7.1;yy+=1.05){rod(group,paleSteel,[x-.14,yy,z-.14],[x+.14,yy+1.05,z+.14],.025);}
    }
    rod(group,paleSteel,[-8,7.50,z],[15,7.50,z],.09);
    rod(group,paleSteel,[-8,7.03,z],[15,7.03,z],.065);
    for(let x=-7.5;x<14;x+=1.5){rod(group,paleSteel,[x,7.04,z],[x+.75,7.50,z],.029);rod(group,paleSteel,[x+.75,7.50,z],[x+1.5,7.04,z],.029);}
    for(const x of [-3,3]){rod(group,steel,[x,7.05,z],[x,6.22,z],.022);cyl(group,wood,x,6.72,z,.075,.3);}
  }
  for(const x of [-3,3]){
    rod(group,steel,[x,6.21,-40],[x,6.21,40],.016);
    rod(group,paleSteel,[x,6.83,-40],[x,6.83,40],.012);
    for(let z=-38;z<=38;z+=6)rod(group,paleSteel,[x,6.23,z],[x,6.81,z],.011);
  }

  // Station hall beyond the platform, with deep window reveals and entry steps.
  box(group,stone,16.2,.45,4,6.5,.9,19.8);box(group,hallWall,16.2,2.53,4,6.2,3.32,19.5);
  box(group,edge,16.2,4.28,4,6.65,.25,20.0);
  box(group,stone,16.2,4.49,4,6.42,.16,19.75);
  for(let z=-4;z<=12;z+=4){
    box(group,dark,13.072,2.15,z,.035,2.36,2.85);
    for(const dz of [-.71,.71]){
      box(group,glass,13.04,2.18,z+dz,.035,2.12,1.29);
      box(group,paleSteel,13.009,2.18,z+dz,.028,2.12,.032);
      box(group,paleSteel,12.983,1.95,z+dz,.038,.26,.037);
    }
    box(group,edge,12.995,3.37,z,.14,.1,3.05);
    box(group,edge,12.995,.96,z,.14,.16,3.05);
  }
  for(let z=-5;z<=13;z+=3)box(group,paleSteel,19.315,2.65,z,.025,1.2,1.55);
  box(group,paleSteel,16.2,4.88,1.5,1.4,.58,2.5);
  for(let z=.4;z<2.7;z+=.25)box(group,steel,16.2,5.18,z,1.25,.02,.04);
  const stationName=label('CITY STATION','MUMBAI METROPOLITAN REGION');
  panel(group,stationName,12.971,3.91,4,8.5,.68,-Math.PI/2,.04);
  const platformName=label('01','PLATFORM', '#e6b84c','#26383a',384,256);
  for(const z of [-18,18]){
    box(group,dark,8.2,4.17,z,1.2,.74,.11);
    panel(group,platformName,8.2,4.17,z+.061,1.13,.66,0,.08);
    panel(group,platformName,8.2,4.17,z-.061,1.13,.66,Math.PI,.08);
    rod(group,steel,[7.79,4.55,z],[7.79,5.18,z],.022);rod(group,steel,[8.61,4.55,z],[8.61,5.18,z],.022);
  }
  const adTexture=label('MOVE WITH THE CITY.','AD MEDIA  /  OUT OF HOME', '#f16c3c','#fff5dd',768,1024);
  const adMaterials=[];
  for(const z of [-23,-11,11,23]){
    box(group,dark,12.45,2.27,z,.18,2.50,1.83);
    adMaterials.push(panel(group,adTexture,12.34,2.27,z,1.65,2.28,-Math.PI/2,.1));
    box(group,steel,12.45,1.19,z,.6,.18,2.1);
  }
  // Benches, rubbish bins, waiting passengers, and platform lights.
  for(const z of [-20,-5,9,21]){
    for(const xx of [10.65,10.85,11.05])box(group,wood,xx,1.38,z,.16,.10,2.55);
    for(const yy of [1.65,1.88])box(group,wood,11.18,yy,z,.11,.15,2.55);
    for(const dz of [-.93,.93]){
      rod(group,steel,[10.62,.88,z+dz],[10.62,1.34,z+dz],.035);
      rod(group,steel,[11.10,.88,z+dz],[11.10,1.93,z+dz],.035);
      rod(group,steel,[10.53,1.63,z+dz],[11.17,1.63,z+dz],.032);
    }
    cyl(group,paleSteel,11.65,1.21,z+2,.26,.65);
    cyl(group,dark,11.65,1.55,z+2,.235,.035);
  }
  for(const end of [-1,1]){
    const z=end*31.2;
    cyl(group,paleSteel,9.3,2.5,z,.065,5);
    rod(group,paleSteel,[9.3,4.98,z],[8.3,4.98,z],.04);
    box(group,lamp,8.28,4.93,z,.7,.08,.28);
  }
  const shirts=[new THREE.MeshStandardMaterial({color:0x9eaaa3,roughness:1}),new THREE.MeshStandardMaterial({color:0xc7b498,roughness:1}),new THREE.MeshStandardMaterial({color:0x657b78,roughness:1}),new THREE.MeshStandardMaterial({color:0xb2a29f,roughness:1})];
  const skin=new THREE.MeshStandardMaterial({color:0x9d816b,roughness:1});
  const walkers=[];
  // v16: with the realism layer, commuters are the photo cut-outs the rest of the city uses (two triangles each,
  // instead of five small meshes per person).
  const at=new THREE.Vector3();
  function person(x,z,index,moving=false){
    if(look?.sprite){
      group.updateWorldMatrix(true,false);at.set(x,.88,z).applyMatrix4(group.matrixWorld);
      const sprite=look.sprite(index%2?'woman':'man',at.x,at.y,at.z,index%2?1.6:1.7);
      if(moving)walkers.push({sprite,x,z,phase:index*.8});
      return;
    }
    const p=new THREE.Group();p.position.set(x,.88,z);p.rotation.y=index*1.19;group.add(p);
    const mat=shirts[index%shirts.length];
    cyl(p,mat,0,.88,0,.18,.52);ball(p,skin,0,1.32,0,.145);
    for(const side of [-1,1]){
      rod(p,dark,[side*.095,.66,0],[side*.105,.12,side*.035],.061);
      box(p,dark,side*.105,.065,.075,.13,.09,.23);
      rod(p,mat,[side*.19,1.06,0],[side*.24,.72,side*.07],.054);
      ball(p,skin,side*.24,.67,side*.07,.06);
    }
    if(index%3===0)box(p,wood,.27,.57,.02,.16,.34,.28);
    if(moving)walkers.push({p,z,phase:index*.8});
  }
  [[7.1,-18],[7.4,-9],[8.2,-8],[8.7,14],[7.2,21],[11.6,-13],[9.3,2],[7.9,7],[10.8,25],[8.6,-25]].forEach((v,i)=>person(v[0],v[1],i,i===2||i===6));
  // Signals and small trackside equipment in the approaches.
  for(const x of [-5.1,5.1]){
    const z=x<0?32:-32;
    cyl(group,paleSteel,x,1.61,z,.065,3.2);box(group,dark,x,3.06,z,.4,.9,.24);
    for(let i=0;i<2;i++){cyl(group,i===0?redLamp:greenLamp,x,3.28-i*.37,z+.14,.105,.035,Math.PI/2);}
    box(group,hallWall,x+.75,.54,z+1.4,.7,1.0,.45);box(group,paleSteel,x+.75,1.06,z+1.4,.75,.06,.5);
  }

  // One draw call per repeated geometry/material/group combination.
  for(const {p,geo,mat,matrices} of batches.values()){
    const mesh=new THREE.InstancedMesh(geo,mat,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;p.add(mesh);
  }
  // v19, lighter tier: the shadow map is drawn once there, so the moving train casts no live shadow; a soft
  // contact shadow under each coach travels with it instead.
  if((look?.low||look?.bakeShadows)&&look.blobMaterial){
    train.traverse(o=>{if(o.isMesh)o.castShadow=false;});
    const shade=look.blobMaterial(.42);
    for(const z of COACHES){const b=new THREE.Mesh(look.blobGeometry,shade);b.scale.set(3.7,1,12.7);b.position.set(-3,.27,z);b.renderOrder=1;b.name='Coach contact shadow';train.add(b);}
  }
  let night=false,nightLevel=0,arrival=0,panelsOn=0;
  // v26: the home page drives the train and the platform panels with the story (see CityJourney.tsx):
  // `train` 0..1 is the arrival (braking from out of sight in the south to a stop at the platform), 1..2 the departure
  // (pulling away south). `panels` 0..1 lights the platform panels one after another, nearest the north end first.
  const FAR=175,panelOrder=[3,2,1,0];
  function placeTrain(u){
    const a=Math.max(0,Math.min(2,u)),arriving=a<1,k=arriving?1-a:a-1;
    train.position.z=-FAR*k*k; train.visible=k<.995;
    for(const item of trainLamps){const head=item.end===(arriving?1:-1),source=head?lamp:redLamp;item.material.color.copy(source.color);item.material.emissive.copy(source.emissive);item.material.emissiveIntensity=source.emissiveIntensity;}
  }
  function lightPanels(){
    adMaterials.forEach((m,i)=>{const o=panelOrder[i%4]/4*.75,b=Math.max(0,Math.min(1,(panelsOn-o)/.3)),boost=b*b*(3-2*b);m.emissiveIntensity=Math.max(.1+.8*nightLevel,.1+1.05*boost);});
  }
  placeTrain(0);
  return {
    group, train, adMaterials, wrapMaterials,
    views:{train:{position:[-24,16,31],target:[-3,2,1]},station:{position:[-22,26,35],target:[5,2,0]}},
    setStory({train:u,panels}={}){
      if(Number.isFinite(u)&&u!==arrival){arrival=u;placeTrain(u);}
      if(Number.isFinite(panels)&&panels!==panelsOn){panelsOn=panels;lightPanels();}
    },
    update(t){
      for(const w of walkers){
        const z=w.z+Math.sin(t*.15+w.phase)*.65;
        if(w.sprite){at.set(w.x,.88,z).applyMatrix4(group.matrixWorld);look.placeSprite(w.sprite,at.x,at.y,at.z);}
        else{w.p.position.z=z;w.p.rotation.y=Math.sin(t*.15+w.phase)>0?0:Math.PI;}
      }
      greenLamp.emissiveIntensity=night?1.1:.35;
    },
    setNight(level){const n=Math.max(0,Math.min(1,typeof level==='number'?level:level?1:0));nightLevel=n;night=n>.5;lamp.emissiveIntensity=.35+2.15*n;redLamp.emissiveIntensity=.2+n;glass.emissiveIntensity=.08+.37*n;for(const m of wrapMaterials)m.emissiveIntensity=.03+.12*n;lightPanels();placeTrain(arrival);}
  };
}
