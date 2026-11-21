import fs from 'node:fs';
import * as THREE from '../../../public/experience/vendor/three.module.js';
import {createStation} from '../../../public/journey/station.js';
globalThis.document={createElement(){return {width:0,height:0,getContext(){return {fillRect(){},fillText(){}};}};}};
const root=new THREE.Group();const station=createStation(THREE,root);root.updateMatrixWorld(true);
const geometries={},materials={},objects=[];let index=0;
root.traverse(o=>{
 if(!o.isMesh)return;
 if(o.parent!==station.group && o.parent!==station.train)return; // omit schematic person meshes
 let q=o,isTrain=false;while(q){if(q===station.train){isTrain=true;break;}q=q.parent;}
 const g=o.geometry;g.computeBoundingBox();
 if(!geometries[g.uuid])geometries[g.uuid]={positions:Array.from(g.attributes.position.array),indices:g.index?Array.from(g.index.array):null,uv:g.attributes.uv?Array.from(g.attributes.uv.array):null};
 const m=Array.isArray(o.material)?o.material[0]:o.material;
 if(!materials[m.uuid])materials[m.uuid]={color:m.color?.getHexString()??'ffffff',roughness:m.roughness??.5,metalness:m.metalness??0,emissive:m.emissive?.getHexString()??'000000',map:!!m.map};
 for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
  const matrix=o.matrixWorld.clone();if(o.isInstancedMesh){const im=new THREE.Matrix4();o.getMatrixAt(i,im);matrix.multiply(im);}
  let b=g.boundingBox.clone().applyMatrix4(matrix);
  if(isTrain && b.max.y<1.05){const gauge=new THREE.Matrix4().makeTranslation(-3,0,0).multiply(new THREE.Matrix4().makeScale(.84/1.27,1,1)).multiply(new THREE.Matrix4().makeTranslation(3,0,0));matrix.premultiply(gauge);b=g.boundingBox.clone().applyMatrix4(matrix);}
  if(isTrain && (b.min.z< -6.1 || b.max.z>6.1))continue;
  // The nearest canopy modules are omitted to open the human-height camera toward the city.
  if(!isTrain && b.min.x>5.8 && b.max.x<13.8 && b.min.y>4.7 && b.min.z>2)continue;
  objects.push({name:(isTrain?'train':'station')+'_'+index++,train:isTrain,geometry:g.uuid,material:m.uuid,matrix:matrix.toArray()});
 }
});
fs.writeFileSync(new URL('./station-meshes.json',import.meta.url),JSON.stringify({geometries,materials,objects}));
console.log(objects.length+' mesh instances exported');
