import * as THREE from 'three';

/** A small perspective-correct z-buffer renderer for devices without WebGL.
 * It uses the same scene, cameras, materials and billboard uploads as the GPU
 * version. Texture alpha is respected, so foliage never becomes opaque cards.
 */
export class SoftwareRenderer {
  constructor() {
    this.domElement = document.createElement('canvas');
    this.ctx = this.domElement.getContext('2d', { alpha: false });
    this.bufferCanvas = document.createElement('canvas');
    this.bufferCtx = this.bufferCanvas.getContext('2d', { alpha: false });
    this.shadowMap = {};
    this.capabilities = { getMaxAnisotropy: () => 1 };
    this.ratio = 1;
    this.last = 0;
    this.view = new THREE.Matrix4();
    this.matrix = new THREE.Matrix4();
    this.instance = new THREE.Matrix4();
    this.world = new THREE.Matrix4();
    this.normalMatrix = new THREE.Matrix3();
    this.geometries = new WeakMap();
    this.textures = new WeakMap();
    this.color = new THREE.Color();
    this.sun = new THREE.Vector3(-.4, .8, .3).normalize();
    this.instanceColor = new THREE.Color();
    this.shadowSize=192; this.shadowExtent=360;
    this.groundShadow=new Float32Array(this.shadowSize*this.shadowSize);
    this.shadowScratch=new Float32Array(this.groundShadow.length);
    this.shadowUpdated=-Infinity;this.shadowCenter=new THREE.Vector3();
    this.worldCamera=new THREE.Vector3();this.inverseView=new THREE.Matrix4();
    this.shadowBox=new THREE.Box3(); this.corner=new THREE.Vector3();
    this.skyColor=new THREE.Color();this.horizonColor=new THREE.Color();
    this.sunView=new THREE.Vector3();

  }
  setPixelRatio(r) { this.ratio = Math.min(r, 1.5); }
  setSize(w, h) {
    this.w = w; this.h = h;
    this.domElement.width = Math.round(w * this.ratio);
    this.domElement.height = Math.round(h * this.ratio);
    this.domElement.style.width = `${w}px`; this.domElement.style.height = `${h}px`;
    // Limit raster cost. The GPU renderer still uses the full device resolution.
    const scale = Math.min(1, 1200 / w, 800 / h);
    this.rw = Math.max(1, Math.round(w * scale));
    this.rh = Math.max(1, Math.round(h * scale));
    this.bufferCanvas.width = this.rw; this.bufferCanvas.height = this.rh;
    this.frame = this.bufferCtx.createImageData(this.rw, this.rh);
    this.zbuffer = new Float32Array(this.rw * this.rh);
    this.fogTable = new Float32Array(4096);
    this.groundMask=new Uint8Array(this.rw*this.rh);
    this.skyCache=new Uint8ClampedArray(this.rw*this.rh*4);this.skyKey=null;
  }
  textureData(map) {
    if (!map?.image) return null;
    const image = map.image;
    const width = image.videoWidth || image.naturalWidth || image.width;
    const height = image.videoHeight || image.naturalHeight || image.height;
    if (!width || !height) return null;
    const previous = this.textures.get(map);
    if (previous && previous.version === map.version) {
      previous.repeatX=map.repeat.x; previous.repeatY=map.repeat.y;
      previous.offsetX=map.offset.x; previous.offsetY=map.offset.y;
      return previous;
    }
    const max = 1024, scale = Math.min(1, max / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
    const canvas = previous?.canvas || document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    try {
      context.clearRect(0, 0, w, h); context.drawImage(image, 0, 0, w, h);
      const value = { canvas, data: context.getImageData(0, 0, w, h).data, w, h,
        version: map.version, repeatX: map.repeat.x, repeatY: map.repeat.y,
        offsetX: map.offset.x, offsetY: map.offset.y, wrapS: map.wrapS, wrapT: map.wrapT,
        flipY: map.flipY !== false };
      // Build alpha-correct mip levels once per texture revision. This avoids
      // sparkling windows, noisy tarmac and broken small lettering at distance.
      value.levels=[{data:value.data,w,h}];
      let level=value.levels[0];
      while(level.w>8 && level.h>8){
        const nw=Math.max(1,level.w>>1),nh=Math.max(1,level.h>>1),cached=previous?.levels?.[value.levels.length];
        const pixels=cached&&cached.w===nw&&cached.h===nh?cached.data:new Uint8ClampedArray(nw*nh*4),old=level.data;
        for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){
          const dst=(y*nw+x)*4,xx=x*2,yy=y*2;
          const i0=(yy*level.w+xx)*4,i1=(yy*level.w+Math.min(xx+1,level.w-1))*4,i2=(Math.min(yy+1,level.h-1)*level.w+xx)*4,i3=(Math.min(yy+1,level.h-1)*level.w+Math.min(xx+1,level.w-1))*4;
          const a0=old[i0+3],a1=old[i1+3],a2=old[i2+3],a3=old[i3+3],aa=a0+a1+a2+a3;
          pixels[dst+3]=aa/4;if(aa){pixels[dst]=(old[i0]*a0+old[i1]*a1+old[i2]*a2+old[i3]*a3)/aa;pixels[dst+1]=(old[i0+1]*a0+old[i1+1]*a1+old[i2+1]*a2+old[i3+1]*a3)/aa;pixels[dst+2]=(old[i0+2]*a0+old[i1+2]*a1+old[i2+2]*a2+old[i3+2]*a3)/aa;}
        }
        level={data:pixels,w:nw,h:nh};value.levels.push(level);
      }
      this.textures.set(map, value); return value;
    } catch { return previous || null; }
  }
  render(scene, camera) {
    const now = performance.now();
    if (now - this.last < 65) return;
    this.last = now;
    scene.updateMatrixWorld(); camera.updateMatrixWorld();
    this.view.copy(camera.matrixWorldInverse);
    this.f = this.rh / (2 * Math.tan(camera.fov * Math.PI / 360));
    this.cx = this.rw / 2; this.cy = this.rh / 2;
    this.zbuffer.fill(Infinity);this.groundMask.fill(0);
    this.inverseView.copy(camera.matrixWorld);this.worldCamera.setFromMatrixPosition(camera.matrixWorld);
    const background = scene.background?.isColor ? scene.background : new THREE.Color('#b4cbd2');
    this.color.copy(background).convertLinearToSRGB();
    this.fogColor = [this.color.r * 255, this.color.g * 255, this.color.b * 255];
    this.fogDensity = scene.fog?.density ?? .002;
    for(let i=0;i<4096;i++)this.fogTable[i]=1-Math.exp(-i*i*.25*this.fogDensity*this.fogDensity);
    let sunlight = 2;
    scene.traverse(o => { if (o.isDirectionalLight && o.visible) {
      sunlight = o.intensity; this.sun.copy(o.position).sub(o.target.position).normalize();
    }});
    this.night = sunlight < .8;
    const headlights=scene.userData.headlights;
    this.headlightBeam=null;
    if(headlights?.enabled&&headlights.position?.length===3&&headlights.target?.length===3){
      const p=headlights.position,t=headlights.target,dx=t[0]-p[0],dz=t[2]-p[2],length=Math.hypot(dx,dz)||1;
      this.headlightBeam={x:p[0],z:p[2],dx:dx/length,dz:dz/length};
    }
    const data = this.frame.data;
    this.drawSky(scene,camera);
    if(now-this.shadowUpdated>300||this.shadowCenter.distanceToSquared(this.worldCamera)>36){
      this.buildGroundShadows(scene);this.shadowUpdated=now;this.shadowCenter.copy(this.worldCamera);
    }
    const visible = o => {
      for (let p=o; p; p=p.parent) if (!p.visible || p.userData?.softwareSkip) return false;
      return true;
    };
    scene.traverse(o => {
      if ((!o.isMesh && !o.isSprite) || !visible(o)) return;
      if (o.isSprite) { this.sprite(o); return; }
      if (o.isInstancedMesh) {
        for (let i=0; i<o.count; i++) {
          o.getMatrixAt(i, this.instance); this.world.multiplyMatrices(o.matrixWorld, this.instance);
          if (o.instanceColor) o.getColorAt(i, this.instanceColor); else this.instanceColor.set(0xffffff);
          this.mesh(o, this.world, this.instanceColor);
        }
      } else this.mesh(o, o.matrixWorld, null);
    });
    this.applyContactShading();
    this.bufferCtx.putImageData(this.frame, 0, 0);
    this.ctx.imageSmoothingEnabled = true; this.ctx.imageSmoothingQuality = 'high';
    this.ctx.drawImage(this.bufferCanvas, 0, 0, this.domElement.width, this.domElement.height);
  }
  drawSky(scene,camera){
    const sky=scene.userData.sky||{},pixels=this.frame.data,w=this.rw,h=this.rh;
    const q=camera.quaternion,key=JSON.stringify([sky,this.night,Math.round(q.x*150),Math.round(q.y*150),Math.round(q.z*150),Math.round(q.w*150)]);
    if(this.skyKey===key){pixels.set(this.skyCache);return;}this.skyKey=key;
    this.skyColor.set(sky.top||(this.night?'#0b172b':'#6f9fc4')).convertLinearToSRGB();
    this.horizonColor.set(sky.horizon||(this.night?'#203849':'#cfdbdc')).convertLinearToSRGB();
    const top=[this.skyColor.r*255,this.skyColor.g*255,this.skyColor.b*255],bottom=[this.horizonColor.r*255,this.horizonColor.g*255,this.horizonColor.b*255];
    const worldUp=new THREE.Vector3(0,1,0).transformDirection(camera.matrixWorldInverse);
    const horizon=this.cy+worldUp.z/Math.max(.2,worldUp.y)*this.f;
    const sunDirection=sky.sunDirection?new THREE.Vector3(...sky.sunDirection):this.sun;
    this.sunView.copy(sunDirection).transformDirection(camera.matrixWorldInverse);
    const visible=this.sunView.z<-.03;const sunX=this.cx+this.sunView.x*this.f/-this.sunView.z,sunY=this.cy-this.sunView.y*this.f/-this.sunView.z;
    const strength=sky.sunStrength??(this.night?.07:.9),clouds=sky.clouds??.22;
    for(let y=0;y<h;y++){
      const vertical=Math.max(0,Math.min(1,(horizon-y)/Math.max(1,this.f)));const t=Math.pow(vertical,.6);
      for(let x=0;x<w;x++){
        let r=bottom[0]+(top[0]-bottom[0])*t,g=bottom[1]+(top[1]-bottom[1])*t,b=bottom[2]+(top[2]-bottom[2])*t;
        // Soft layered sky noise: horizontal wisps, no texture download required.
        if(!this.night&&y<horizon&&clouds>0){
          const nx=x/w,ny=y/h;const n=Math.sin(nx*14+Math.sin(ny*9)*2)+.55*Math.sin(nx*31-ny*13)+.2*Math.sin(nx*81+ny*26);
          const band=Math.exp(-Math.pow((vertical-.38)/.23,2));const cloud=Math.max(0,n-.5)*clouds*.32*band;
          r+=(248-r)*cloud;g+=(249-g)*cloud;b+=(248-b)*cloud;
        }
        if(visible){const dx=(x-sunX)/this.f,dy=(y-sunY)/this.f,d2=dx*dx+dy*dy;
          const halo=strength*.33*Math.exp(-d2/.026),core=Math.min(1,strength)*Math.exp(-d2/.000024);
          r+=(255-r)*halo+100*core;g+=(235-g)*halo+95*core;b+=(199-b)*halo+75*core;
        }
        const i=(y*w+x)*4;pixels[i]=r;pixels[i+1]=g;pixels[i+2]=b;pixels[i+3]=255;
      }
    }
    this.skyCache.set(pixels);
  }
  buildGroundShadows(scene){
    const size=this.shadowSize,extent=this.shadowExtent,map=this.groundShadow;map.fill(0);
    this.shadowOriginX=this.worldCamera.x-extent/2;this.shadowOriginZ=this.worldCamera.z-extent/2;
    const cell=size/extent,sunY=Math.max(.25,this.sun.y),dx=-this.sun.x/sunY,dz=-this.sun.z/sunY;
    const ellipse=(x,z,rx,rz,strength)=>{
      const cx=(x-this.shadowOriginX)*cell,cy=(z-this.shadowOriginZ)*cell,ax=Math.max(1,rx*cell),ay=Math.max(1,rz*cell);
      const x0=Math.max(0,Math.floor(cx-ax)),x1=Math.min(size-1,Math.ceil(cx+ax)),y0=Math.max(0,Math.floor(cy-ay)),y1=Math.min(size-1,Math.ceil(cy+ay));
      for(let iy=y0;iy<=y1;iy++)for(let ix=x0;ix<=x1;ix++){const q=(ix-cx)*(ix-cx)/(ax*ax)+(iy-cy)*(iy-cy)/(ay*ay);if(q<1){const v=strength*Math.min(1,(1-q)*3);const k=iy*size+ix;if(v>map[k])map[k]=v;}}
    };
    const visit=(obj,world)=>{
      if(!obj.castShadow&&!obj.isSprite)return;
      const e=world.elements,x=e[12],z=e[14];if(Math.abs(x-this.worldCamera.x)>extent*.7||Math.abs(z-this.worldCamera.z)>extent*.7)return;
      let height,width,depth,baseY;
      if(obj.isSprite){width=Math.hypot(e[0],e[1],e[2]);height=Math.hypot(e[4],e[5],e[6]);depth=width*.7;baseY=e[13];}
      else {const geo=obj.geometry;if(!geo?.attributes.position)return;if(!geo.boundingBox)geo.computeBoundingBox();this.shadowBox.copy(geo.boundingBox).applyMatrix4(world);height=this.shadowBox.max.y-this.shadowBox.min.y;width=this.shadowBox.max.x-this.shadowBox.min.x;depth=this.shadowBox.max.z-this.shadowBox.min.z;baseY=this.shadowBox.min.y;
        if(!((height>4&&width>3&&depth>3)||(height>.3&&height<3&&Math.max(width,depth)>2&&baseY<2)))return;
      }
      const shiftX=dx*(height+Math.max(0,baseY))*.5,shiftZ=dz*(height+Math.max(0,baseY))*.5;
      const plant=obj.isSprite||obj.userData.shadowKind==='plant';
      ellipse(x+shiftX,z+shiftZ,width*.55+Math.abs(shiftX),depth*.55+Math.abs(shiftZ),plant?.44:.65);
      // Tight ambient contact where the form meets the ground.
      ellipse(x,z,width*.4,depth*.4,plant?.32:.5);
    };
    scene.traverse(o=>{if(!o.isMesh&&!o.isSprite)return;for(let q=o;q;q=q.parent)if(!q.visible||q.userData?.softwareSkip)return;
      if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,this.instance);this.world.multiplyMatrices(o.matrixWorld,this.instance);visit(o,this.world);}}else visit(o,o.matrixWorld);
    });
    // Small separable blur softens the 1.875m shadow cells.
    const scratch=this.shadowScratch;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){const k=y*size+x;scratch[k]=(map[y*size+Math.max(0,x-1)]+map[k]*2+map[y*size+Math.min(size-1,x+1)])/4;}
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){const k=y*size+x;map[k]=(scratch[Math.max(0,y-1)*size+x]+scratch[k]*2+scratch[Math.min(size-1,y+1)*size+x])/4;}
  }
  applyContactShading(){
    const w=this.rw,h=this.rh,z=this.zbuffer,data=this.frame.data;
    // A conservative depth contact term at silhouettes. It only darkens the
    // receiver, not the foreground object, and ignores distant horizon gaps.
    for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
      const k=y*w+x,d=z[k];if(!Number.isFinite(d)||d>220)continue;
      const radius=Math.max(1,Math.min(3,Math.round(50/d)));let occ=0;
      const limit=Math.max(2,d*.06);let diff=d-z[k-radius];if(diff>.12&&diff<limit)occ++;diff=d-z[k+radius];if(diff>.12&&diff<limit)occ++;diff=d-z[k-radius*w];if(diff>.12&&diff<limit)occ++;diff=d-z[k+radius*w];if(diff>.12&&diff<limit)occ++;
      if(occ){const shade=1-occ*.022;const i=k*4;data[i]*=shade;data[i+1]*=shade;data[i+2]*=shade;}
    }
  }
  mesh(object, world, tint) {
    const geometry = object.geometry;
    if (!geometry?.attributes.position) return;
    this.matrix.multiplyMatrices(this.view, world);
    const e = this.matrix.elements;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const sphere = geometry.boundingSphere;
    const radius = sphere.radius * Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]));
    const centerZ = e[2]*sphere.center.x+e[6]*sphere.center.y+e[10]*sphere.center.z+e[14];
    if (centerZ > radius-.2 || centerZ < -1400-radius) return;
    const centerX = e[0]*sphere.center.x+e[4]*sphere.center.y+e[8]*sphere.center.z+e[12];
    if (Math.abs(centerX) > -centerZ * this.rw/(2*this.f)+radius*2) return;
    let cache = this.geometries.get(geometry);
    if (!cache) {
      cache = { p: geometry.attributes.position.array, n: geometry.attributes.normal?.array,
        uv: geometry.attributes.uv?.array, idx: geometry.index?.array,
        transformed: new Float32Array(geometry.attributes.position.count * 5), vertices: Array.from({length:geometry.attributes.position.count},()=>[0,0,0,0,0]) };
      this.geometries.set(geometry,cache);
    }
    const {p,n,uv,idx,transformed:v} = cache;
    for (let j=0,k=0;j<p.length;j+=3,k+=5) {
      v[k]=e[0]*p[j]+e[4]*p[j+1]+e[8]*p[j+2]+e[12];
      v[k+1]=e[1]*p[j]+e[5]*p[j+1]+e[9]*p[j+2]+e[13];
      v[k+2]=e[2]*p[j]+e[6]*p[j+1]+e[10]*p[j+2]+e[14];
      const ti=j/3*2; v[k+3]=uv?uv[ti]:0;v[k+4]=uv?uv[ti+1]:0; const q=cache.vertices[j/3];q[0]=v[k];q[1]=v[k+1];q[2]=v[k+2];q[3]=v[k+3];q[4]=v[k+4];
    }
    this.normalMatrix.getNormalMatrix(world);
    const ne=this.normalMatrix.elements;
    const materials=Array.isArray(object.material)?object.material:[object.material];
    const groups=Array.isArray(object.material)&&geometry.groups.length?geometry.groups:[{start:0,count:idx?idx.length:p.length/3,materialIndex:0}];
    for(const group of groups){
      const m=materials[group.materialIndex||0];
      if (!m || m.visible===false || m.isShaderMaterial || (m.transparent&&m.opacity<.015)) continue;
      this.color.copy(m.color||new THREE.Color(0xffffff)); if(tint)this.color.multiply(tint); this.color.convertLinearToSRGB();
      const color=[this.color.r*255,this.color.g*255,this.color.b*255];
      const tex=this.textureData(m.map);const opacity=m.opacity??1;const emissiveTexture=m.emissiveMap?this.textureData(m.emissiveMap):null;
      const emissive=(m.emissiveIntensity||0)*(m.emissive?Math.max(m.emissive.r,m.emissive.g,m.emissive.b):0);
      const isBasic=m.isMeshBasicMaterial;
      for(let i=group.start,end=Math.min(group.start+group.count,idx?idx.length:p.length/3);i<end;i+=3){
        const i0=idx?idx[i]:i,i1=idx?idx[i+1]:i+1,i2=idx?idx[i+2]:i+2;
        const a=i0*5,b=i1*5,c=i2*5;
        if(v[a+2]>-.3&&v[b+2]>-.3&&v[c+2]>-.3)continue;
        if(v[a+2]<-1200&&v[b+2]<-1200&&v[c+2]<-1200)continue;
        let light=isBasic?1:(this.night?.21:.61);let normalY=0;
        if(n&&!isBasic){const ni=i0*3,nx=n[ni],ny=n[ni+1],nz=n[ni+2];
          const wx=ne[0]*nx+ne[3]*ny+ne[6]*nz,wy=ne[1]*nx+ne[4]*ny+ne[7]*nz,wz=ne[2]*nx+ne[5]*ny+ne[8]*nz;
          const len=Math.hypot(wx,wy,wz)||1;normalY=wy/len;const dot=(wx*this.sun.x+wy*this.sun.y+wz*this.sun.z)/len;
          light+=Math.max(0,dot)*(this.night?.12:.42);
        }
        if(emissive>.1&&!emissiveTexture)light=Math.max(light,Math.min(1.15,.55+emissive*.55));
        const vertices=[cache.vertices[i0],cache.vertices[i1],cache.vertices[i2]];
        const we=world.elements;const avgY=(p[i0*3+1]+p[i1*3+1]+p[i2*3+1])/3;
        const averageWorldY=we[1]*(p[i0*3]+p[i1*3]+p[i2*3])/3+we[5]*avgY+we[9]*(p[i0*3+2]+p[i1*3+2]+p[i2*3+2])/3+we[13];
        const receiveGround=object.receiveShadow&&normalY>.65&&averageWorldY<1.4&&!m.transparent;

        let polygon=vertices;
        if(vertices.some(q=>q[2]>-.3)){
          polygon=[];
          for(let k=0;k<3;k++){const p0=vertices[k],p1=vertices[(k+1)%3],inside0=p0[2]<=-.3,inside1=p1[2]<=-.3;
            if(inside0)polygon.push(p0);if(inside0!==inside1){const t=(-.3-p0[2])/(p1[2]-p0[2]);polygon.push(p0.map((x,j)=>x+(p1[j]-x)*t));}}
        }
        for(let k=1;k<polygon.length-1;k++)this.triangle(polygon[0],polygon[k],polygon[k+1],color,tex,light,opacity,m.side,m.alphaTest||.08,m.depthWrite!==false,receiveGround,emissiveTexture,emissive);
      }
    }
  }
  sprite(object){
    const material=object.material;
    this.matrix.multiplyMatrices(this.view,object.matrixWorld);const e=this.matrix.elements;
    const x=e[12],y=e[13],z=e[14];if(z>-.3||z<-1200)return;
    const we=object.matrixWorld.elements;
    const sx=Math.hypot(we[0],we[1],we[2]),sy=Math.hypot(we[4],we[5],we[6]);
    const center=object.center||{x:.5,y:.5};
    const left=x-sx*center.x,right=left+sx,bottom=y-sy*center.y,top=bottom+sy;
    const reachX=-z*this.rw/(2*this.f),reachY=-z*this.rh/(2*this.f);
    if(right< -reachX||left>reachX||top< -reachY||bottom>reachY)return;
    const tex=this.textureData(material.map);if(!tex)return;
    const a=[left,top,z,0,1],b=[left,bottom,z,0,0],c=[right,top,z,1,1],d=[right,bottom,z,1,0];
    this.color.copy(material.color||new THREE.Color(0xffffff)).convertLinearToSRGB();
    const color=[this.color.r*255,this.color.g*255,this.color.b*255];const light=this.night?.32:1;
    this.triangle(a,b,c,color,tex,light,material.opacity??1,THREE.DoubleSide,material.alphaTest||.12,material.depthWrite!==false);
    this.triangle(b,d,c,color,tex,light,material.opacity??1,THREE.DoubleSide,material.alphaTest||.12,material.depthWrite!==false);
  }
  triangle(a,b,c,color,texture,light,opacity,side,alphaTest,depthWrite=true,receiveGround=false,emissiveTexture=null,emission=0){
    const iz0=-1/a[2],iz1=-1/b[2],iz2=-1/c[2];
    const x0=this.cx+a[0]*this.f*iz0,y0=this.cy-a[1]*this.f*iz0;
    const x1=this.cx+b[0]*this.f*iz1,y1=this.cy-b[1]*this.f*iz1;
    const x2=this.cx+c[0]*this.f*iz2,y2=this.cy-c[1]*this.f*iz2;
    const area=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);
    if(Math.abs(area)<.05||(side===THREE.FrontSide&&area>0)||(side===THREE.BackSide&&area<0))return;
    const minX=Math.max(0,Math.floor(Math.min(x0,x1,x2))),maxX=Math.min(this.rw-1,Math.ceil(Math.max(x0,x1,x2)));
    const minY=Math.max(0,Math.floor(Math.min(y0,y1,y2))),maxY=Math.min(this.rh-1,Math.ceil(Math.max(y0,y1,y2)));
    if(minX>maxX||minY>maxY)return;
    const invArea=1/area;
    const aa=(y1-y2)*invArea,ab=(x2-x1)*invArea,ac=(x1*y2-x2*y1)*invArea;
    const ba=(y2-y0)*invArea,bb=(x0-x2)*invArea,bc=(x2*y0-x0*y2)*invArea;
    const u0=a[3]*iz0,u1=b[3]*iz1,u2=c[3]*iz2,v0=a[4]*iz0,v1=b[4]*iz1,v2=c[4]*iz2;
    const pixels=this.frame.data,depths=this.zbuffer;const fr=this.fogColor[0],fg=this.fogColor[1],fb=this.fogColor[2];
    let sample=texture;
    if(texture?.levels){
      const uvArea=Math.abs((b[3]-a[3])*(c[4]-a[4])-(b[4]-a[4])*(c[3]-a[3]))*Math.abs(texture.repeatX*texture.repeatY)*texture.w*texture.h;
      const footprint=Math.sqrt(uvArea/Math.max(1,Math.abs(area)));
      const mip=Math.max(0,Math.min(texture.levels.length-1,Math.floor(Math.log2(Math.max(1,footprint)))));
      sample=texture.levels[mip];
    }
    let emissionSample=emissiveTexture;
    if(emissiveTexture?.levels){const ua=Math.abs((b[3]-a[3])*(c[4]-a[4])-(b[4]-a[4])*(c[3]-a[3]))*Math.abs(emissiveTexture.repeatX*emissiveTexture.repeatY)*emissiveTexture.w*emissiveTexture.h;const footprint=Math.sqrt(ua/Math.max(1,Math.abs(area)));const level=Math.max(0,Math.min(emissiveTexture.levels.length-1,Math.floor(Math.log2(Math.max(1,footprint)))));emissionSample=emissiveTexture.levels[level];}
    const fogTable=this.fogTable;
    const ie=this.inverseView.elements, cam=this.worldCamera;
    const cell=this.shadowSize/this.shadowExtent;
    const originX=this.shadowOriginX,originZ=this.shadowOriginZ;

    const cr=color[0]/255*light,cg=color[1]/255*light,cb=color[2]/255*light;
    for(let y=minY;y<=maxY;y++){
      let w0=aa*(minX+.5)+ab*(y+.5)+ac,w1=ba*(minX+.5)+bb*(y+.5)+bc;
      for(let x=minX,index=y*this.rw+minX;x<=maxX;x++,index++,w0+=aa,w1+=ba){
        const w2=1-w0-w1;if(w0<-.0001||w1<-.0001||w2<-.0001)continue;
        const invZ=w0*iz0+w1*iz1+w2*iz2,z=1/invZ;
        if(z>=depths[index])continue;
        let r=color[0]*light,g=color[1]*light,bv=color[2]*light,alpha=opacity;
        if(texture){
          let u=(w0*u0+w1*u1+w2*u2)*z*texture.repeatX+texture.offsetX;
          let v=(w0*v0+w1*v1+w2*v2)*z*texture.repeatY+texture.offsetY;
          u=texture.wrapS===THREE.RepeatWrapping?u-Math.floor(u):Math.max(0,Math.min(.999999,u));
          v=texture.wrapT===THREE.RepeatWrapping?v-Math.floor(v):Math.max(0,Math.min(.999999,v));
          if(texture.flipY)v=1-v;
          const px=u*sample.w-.5,py=v*sample.h-.5,ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy;
          const xA=Math.max(0,Math.min(sample.w-1,ix)),xB=Math.max(0,Math.min(sample.w-1,ix+1)),yA=Math.max(0,Math.min(sample.h-1,iy)),yB=Math.max(0,Math.min(sample.h-1,iy+1));
          const p0=(yA*sample.w+xA)*4,p1=(yA*sample.w+xB)*4,p2=(yB*sample.w+xA)*4,p3=(yB*sample.w+xB)*4,td=sample.data;
          const f0=(1-fx)*(1-fy),f1=fx*(1-fy),f2=(1-fx)*fy,f3=fx*fy;
          const a0=f0*td[p0+3],a1=f1*td[p1+3],a2=f2*td[p2+3],a3=f3*td[p3+3],ta=a0+a1+a2+a3;
          alpha*=ta/255;if(alpha<alphaTest)continue;
          const ai=1/Math.max(.001,ta);
          r=(td[p0]*a0+td[p1]*a1+td[p2]*a2+td[p3]*a3)*ai*cr;
          g=(td[p0+1]*a0+td[p1+1]*a1+td[p2+1]*a2+td[p3+1]*a3)*ai*cg;
          bv=(td[p0+2]*a0+td[p1+2]*a1+td[p2+2]*a2+td[p3+2]*a3)*ai*cb;
        }
        if(emissionSample&&emission>.01){
          let eu=(w0*u0+w1*u1+w2*u2)*z*emissiveTexture.repeatX+emissiveTexture.offsetX;
          let ev=(w0*v0+w1*v1+w2*v2)*z*emissiveTexture.repeatY+emissiveTexture.offsetY;
          eu=emissiveTexture.wrapS===THREE.RepeatWrapping?eu-Math.floor(eu):Math.max(0,Math.min(.999999,eu));
          ev=emissiveTexture.wrapT===THREE.RepeatWrapping?ev-Math.floor(ev):Math.max(0,Math.min(.999999,ev));if(emissiveTexture.flipY)ev=1-ev;
          const ei=(Math.min(emissionSample.h-1,Math.floor(ev*emissionSample.h))*emissionSample.w+Math.min(emissionSample.w-1,Math.floor(eu*emissionSample.w)))*4;
          r+=emissionSample.data[ei]*emission;g+=emissionSample.data[ei+1]*emission;bv+=emissionSample.data[ei+2]*emission;
        }
        if(receiveGround){
          const rx=(x-this.cx)/this.f,ry=(this.cy-y)/this.f;
          const wx=cam.x+z*(ie[0]*rx+ie[4]*ry-ie[8]);
          const wz=cam.z+z*(ie[2]*rx+ie[6]*ry-ie[10]);
          if(!this.night){
            const sx=Math.floor((wx-originX)*cell),sz=Math.floor((wz-originZ)*cell);
            if(sx>=0&&sz>=0&&sx<this.shadowSize&&sz<this.shadowSize){const shade=1-this.groundShadow[sz*this.shadowSize+sx]*.62;r*=shade;g*=shade;bv*=shade;}
          }
          const beam=this.headlightBeam;
          if(beam){
            const dx=wx-beam.x,dz=wz-beam.z,along=dx*beam.dx+dz*beam.dz;
            if(along>1&&along<85){
              const across=Math.abs(dx*beam.dz-dz*beam.dx),width=1.7+along*.14;
              if(across<width*1.4){
                const q=across/width,edge=Math.max(0,1-q*q*.6),fade=Math.min(1,(along-1)/5)*Math.min(1,(85-along)/25);
                const gain=(this.night?3.1:.12)*edge*edge*fade/(1+along*along/1100);
                r*=1+gain;g*=1+gain*.87;bv*=1+gain*.62;
              }
            }
          }
          this.groundMask[index]=1;
        }
        const fog=fogTable[Math.min(4095,Math.max(0,Math.round(z*2)))];r+= (fr-r)*fog;g+=(fg-g)*fog;bv+=(fb-bv)*fog;
        const i=index*4;if(alpha<.99){pixels[i]=pixels[i]*(1-alpha)+r*alpha;pixels[i+1]=pixels[i+1]*(1-alpha)+g*alpha;pixels[i+2]=pixels[i+2]*(1-alpha)+bv*alpha;}else{pixels[i]=r;pixels[i+1]=g;pixels[i+2]=bv;}
        if(depthWrite&&alpha>.3)depths[index]=z;
      }
    }
  }
}
