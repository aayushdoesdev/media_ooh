/** GPU material lighting. Does not alter the visible sky or camera geometry. */
export function createRenderQuality({THREE,renderer,scene}) {
  if(!renderer.isWebGLRenderer)return {updateEnvironment(){},dispose(){}};
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const generator=new THREE.PMREMGenerator(renderer);
  const captureScene=new THREE.Scene();
  const material=new THREE.ShaderMaterial({
    side:THREE.BackSide,
    uniforms:{
      top:{value:new THREE.Color('#85afd0')},horizon:{value:new THREE.Color('#d7ddda')},
      sunColor:{value:new THREE.Color('#fff0cf')},sunDirection:{value:new THREE.Vector3(-.5,.6,.3).normalize()},
      sunStrength:{value:4.5},night:{value:0}
    },
    vertexShader:'varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vDirection;uniform vec3 top;uniform vec3 horizon;uniform vec3 sunColor;uniform vec3 sunDirection;uniform float sunStrength;uniform float night;
      void main(){vec3 d=normalize(vDirection);float h=clamp(d.y,0.,1.);vec3 radiance=mix(horizon,top,pow(h,.42));radiance*=mix(.36,1.,smoothstep(-.25,.2,d.y));float sun=max(0.,dot(d,sunDirection));radiance+=sunColor*(pow(sun,70.)*.18+pow(sun,1500.))*sunStrength;gl_FragColor=vec4(radiance*mix(1.,.17,night),1.);}`
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(20,24,12),material);captureScene.add(sky);
  let previous=null,lastKey='';
  function updateEnvironment(skyState=scene.userData.sky||{}){
    const isNight=!!skyState.night;
    const direction=skyState.sunDirection||[-.5,.6,.3];
    const key=JSON.stringify([skyState.top,skyState.horizon,direction.map(v=>Math.round(v*10)/10),isNight]);
    if(key===lastKey)return;lastKey=key;
    material.uniforms.top.value.set(skyState.top||(isNight?'#233c5b':'#86b0d0'));
    material.uniforms.horizon.value.set(skyState.horizon||(isNight?'#2a4057':'#d4d9d1'));
    material.uniforms.sunColor.value.set(skyState.sunColor||'#ffebbf');
    material.uniforms.sunDirection.value.fromArray(direction).normalize();
    material.uniforms.sunStrength.value=isNight?.35:4.2;
    material.uniforms.night.value=isNight?1:0;
    const next=generator.fromScene(captureScene,.04,.1,100);
    scene.environment=next.texture;
    scene.environmentIntensity=isNight?.24:.42;
    previous?.dispose();previous=next;
  }
  updateEnvironment();
  return {updateEnvironment,dispose(){previous?.dispose();generator.dispose();material.dispose();sky.geometry.dispose();}};
}
