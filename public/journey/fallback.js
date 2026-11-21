/* Original, dependency-free SVG miniature. Shared controls with the WebGL journey. */
const NS = 'http://www.w3.org/2000/svg';
const SX = .866, SY = .45;
const point = (x, y, z = 0) => [SX * (x - y), SY * (x + y) - z];
const fmt = n => Number(n.toFixed(2));
const pts = list => list.map(p => p.map(fmt).join(',')).join(' ');
const project = list => list.map(p => point(...p));
const polygon = (list, fill, extra = '') => `<polygon points="${pts(project(list))}" fill="${fill}" ${extra}/>`;
const line = (a, b, stroke, width = 1, extra = '') => `<path d="M${pts([point(...a)])}L${pts([point(...b)])}" fill="none" stroke="${stroke}" stroke-width="${width}" ${extra}/>`;
const plane = (x, y, z, w, h, content, extra = '') => {
  const [px, py] = point(x, y, z + h);
  return `<g transform="matrix(${SX} ${SY} 0 1 ${fmt(px)} ${fmt(py)})" ${extra}>${content}</g>`;
};
const box = (x, y, z, w, d, h, top = 'var(--roof)', front = 'var(--wall)', side = 'var(--wall-side)', extra = '') => `<g ${extra}>
  ${polygon([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]], front)}
  ${polygon([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]], side)}
  ${polygon([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]], top)}</g>`;

function tower(x, y, w, d, h, variant = 0) {
  let out = box(x-4,y-4,0,w+8,d+8,4,'#d9d9cd','#cbcfc4','#bbc5bd');
  out += box(x,y,4,w,d,h);
  for (let z = 15; z < h-6; z += 18) {
    out += line([x,y+d+.25,z-4],[x+w,y+d+.25,z-4],'var(--mullion)',1.1);
    out += line([x+w+.25,y,z-4],[x+w+.25,y+d,z-4],'var(--mullion)',1.1);
    for (let a=6, c=0; a<w-8; a+=12,c++) {
      const dim = (c + z + variant) % 4 === 0;
      out += polygon([[x+a,y+d+.3,z],[x+a+7,y+d+.3,z],[x+a+7,y+d+.3,z+10],[x+a,y+d+.3,z+10]],dim?'var(--glass-dark)':'var(--glass)');
      out += line([x+a+1,y+d+.5,z+8],[x+a+5,y+d+.5,z+8],'var(--glass-shine)',.6);
    }
    for (let a=6,c=0;a<d-7;a+=12,c++) out+=polygon([[x+w+.3,y+a,z],[x+w+.3,y+a+7,z],[x+w+.3,y+a+7,z+10],[x+w+.3,y+a,z+10]],(c+z)%3?'var(--glass-dark)':'var(--glass)');
  }
  out += box(x-1,y-1,h+4,w+2,d+2,3,'var(--roof)','var(--ledge)','var(--ledge)');
  out += box(x+8,y+7,h+7,w*.43,d*.5,11,'#dae0da','#a9b8b5','#849994');
  for(let i=0;i<3;i++) out+=box(x+w*.62,y+8+i*9,h+7,10,6,3,'#a6b8b8','#879c9a','#667e7e');
  out += line([x+w*.32,y+d*.45,h+18],[x+w*.32,y+d*.45,h+33],'#70837f',1);
  if(variant%2) out+=polygon([[x+w-4,y+d+.6,8],[x+w-1,y+d+.6,8],[x+w-1,y+d+.6,h+3],[x+w-4,y+d+.6,h+3]],'var(--accent)');
  return out;
}

function palm(x, y, h=53, seed=0) {
  const [bx,by]=point(x,y),[tx,ty]=point(x+3,y-2,h);
  let out=`<ellipse cx="${bx+6}" cy="${by+3}" rx="15" ry="5" fill="var(--shadow)" opacity=".14"/><path d="M${bx-2},${by}Q${bx+5},${by-h*.5} ${tx-1.2},${ty}L${tx+1.4},${ty}Q${bx+10},${by-h*.5} ${bx+2},${by}Z" fill="#9c8a63"/>`;
  for(let j=0;j<7;j++) {
    const a=j*Math.PI*2/7+seed*.31, len=28+(j%3)*6;
    const [ex,ey]=point(x+3+Math.cos(a)*len,y-2+Math.sin(a)*len,h-11);
    const dx=ex-tx,dy=ey-ty;
    out+=`<path d="M${tx},${ty}Q${tx+dx*.46},${ty+dy*.25-14} ${ex},${ey}Q${tx+dx*.62},${ty+dy*.75-7} ${tx},${ty}Z" fill="${j%2?'var(--leaf)':'var(--leaf-light)'}"/>`;
    out+=`<path d="M${tx},${ty}Q${tx+dx*.53},${ty+dy*.42-8} ${ex},${ey}" fill="none" stroke="var(--leaf-vein)" stroke-width=".55"/>`;
  }
  return out;
}

function tree(x,y,size=20) {
  const [a,b]=point(x,y,0),[cx,cy]=point(x,y,size+7);
  return `<ellipse cx="${a+5}" cy="${b+3}" rx="${size*.86}" ry="${size*.29}" fill="var(--shadow)" opacity=".12"/><path d="M${a},${b}L${cx},${cy}" stroke="#938467" stroke-width="3"/><g><ellipse cx="${cx}" cy="${cy+1}" rx="${size}" ry="${size*.76}" fill="var(--leaf)"/><circle cx="${cx-size*.39}" cy="${cy-size*.3}" r="${size*.61}" fill="var(--leaf-light)"/><circle cx="${cx+size*.33}" cy="${cy-size*.19}" r="${size*.62}" fill="var(--leaf)"/><ellipse cx="${cx+1}" cy="${cy-size*.49}" rx="${size*.61}" ry="${size*.43}" fill="var(--leaf-top)"/></g>`;
}

function car(x,y,color='#f6f1df',type='car') {
  const len=type==='bus'?38:20,d=type==='bus'?10:9,h=type==='bus'?10:5;
  let out=polygon([[x+3,y+2,0],[x+len+5,y+2,0],[x+len+5,y+d+4,0],[x+3,y+d+4,0]],'#1f3532','opacity=".2"');
  out+=box(x,y,2,len,d,h,color,color,type==='bus'?'#9b4d37':'#a6aca6');
  out+=box(x+len*.24,y+1,h+2,len*.52,d-2,4,color,'#5a7379','#49636b');
  out+=polygon([[x+len*.24,y+1,h+6],[x+len*.33,y+1,h+6],[x+len*.33,y+d-1,h+6],[x+len*.24,y+d-1,h+6]],'#58727b');
  for(const xx of [x+4,x+len-4]){const [cx,cy]=point(xx,y+d,2);out+=`<ellipse cx="${cx}" cy="${cy}" rx="2.3" ry="2.8" fill="#344349"/><ellipse cx="${cx}" cy="${cy}" rx=".9" ry="1.1" fill="#a6afac"/>`;}
  out+=line([x+len,y+1,4],[x+len,y+3,4],'#fff7c5',1.7);
  out+=line([x+len,y+d-3,4],[x+len,y+d-1,4],'#fff7c5',1.7);
  return out;
}

function train() {
  let out='';
  for(let k=0;k<4;k++) {
    const x=k*62;
    out+=box(x,0,3,58,16,16,'#e6e7dd','#f6efdf','#b8b3ad');
    out+=polygon([[x,16.2,4],[x+58,16.2,4],[x+58,16.2,10],[x,16.2,10]],'#8a317a');
    out+=box(x+3,2,19,51,12,2,'#bec8c4','#a9b9b6','#9cadaa');
    for(let j=0;j<6;j++) out+=polygon([[x+5+j*8,16.4,12],[x+10+j*8,16.4,12],[x+10+j*8,16.4,17],[x+5+j*8,16.4,17]],'#405c65');
    for(let j of [17,40])out+=line([x+j,16.6,4],[x+j,16.6,19],'#ddcfbd',1);
    for(let j of [8,48]){const[cx,cy]=point(x+j,16,3);out+=`<ellipse cx="${cx}" cy="${cy}" rx="3.2" ry="3" fill="#485057"/>`;}
    if(k===3){out+=polygon([[x+58.3,1,4],[x+58.3,15,4],[x+58.3,15,18],[x+58.3,1,18]],'#f3bf45');out+=polygon([[x+58.5,3,12],[x+58.5,13,12],[x+58.5,13,17],[x+58.5,3,17]],'#3b5964');}
    if(k<3)out+=line([x+58,8,8],[x+62,8,8],'#575f60',3);
  }
  return out;
}

function billboard(x,y,w=128,h=61,z=59,videoSurface=false) {
  let out='';
  for(let xx of [x+17,x+w-17]) {
    out+=box(xx-6,y-6,0,12,13,3,'#c8cec6','#bbc5bd','#a6b6ad');
    out+=box(xx-1.5,y,3,3,4,z+h*.45,'#a9b6b3','#7a8e8b','#596f70');
  }
  for(let i=0;i<4;i++){const yy=z+i*h/4;out+=line([x,y,yy],[x+w,y,yy],'#839793',1);out+=line([x+i*w/4,y,z],[x+(i+1)*w/4,y,z+h],'#92a09a',1.2);out+=line([x+i*w/4,y,z+h],[x+(i+1)*w/4,y,z],'#92a09a',1.2);}
  out+=box(x-3,y+2,z-3,w+6,4,h+6,'#5f7272','#19383e','#4b6468');
  const art=`<rect width="${w}" height="${h}" fill="var(--campaign)"/><path d="M${w*.69},-12Q${w*.96},${h*.39} ${w*.68},${h+12}M${w*.85},-12Q${w*1.12},${h*.39} ${w*.84},${h+12}" stroke="white" stroke-width="${w*.1}" fill="none" opacity=".16"/><text x="10" y="13" fill="white" font-size="6" font-weight="700" letter-spacing="1.2">AD MEDIA</text><text x="10" y="${h*.52}" fill="white" font-size="${w*.102}" font-weight="800" letter-spacing="-.4" data-headline-one="">HERE, EVERY</text><text x="10" y="${h*.76}" fill="white" font-size="${w*.102}" font-weight="800" letter-spacing="-.4" data-headline-two="">DAY.</text><rect x="10" y="${h-7}" width="22" height="1" fill="white" opacity=".85"/><circle cx="${w-11}" cy="${h-10}" r="3" fill="none" stroke="white" stroke-width=".8"/><path d="M${w-13},${h-10}h4m-2,-2 2,2 -2,2" fill="none" stroke="white" stroke-width=".7"/>`;
  const media=videoSurface?`<image class="f-video-poster" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" style="display:none;pointer-events:none"/><foreignObject class="f-video-surface" x="0" y="0" width="${w}" height="${h}" style="visibility:hidden;pointer-events:none;overflow:hidden"><video xmlns="http://www.w3.org/1999/xhtml" class="f-campaign-video" muted="" loop="" playsinline="" webkit-playsinline="" preload="metadata" aria-hidden="true" style="display:block;width:100%;height:100%;object-fit:cover;pointer-events:none"></video></foreignObject>`:'';
  out+=plane(x,y+6.1,z,w,h,art+media,'class="f-billboard"');
  out+=box(x-5,y+8,z-7,w+10,10,2,'#aab5ab','#82958a','#6b7d74');
  for(let xx of [x+18,x+w-18]){out+=line([xx,y+11,z+h],[xx,y+16,z+h+6],'#4c676a',1.2);out+=box(xx-4,y+14,z+h+6,8,3,1.5,'#a8b8ac','#eff0d0','#788d85');}
  return out;
}

function station(x,y) {
  let out=box(x-12,y-9,0,209,45,4,'#dfddc8','#c6cbbd','#b6c3b8');
  out+=line([x-12,y-8,4.4],[x+197,y-8,4.4],'#efc65a',3,'stroke-dasharray="3 1"');
  for(let i=0;i<8;i++) {
    const xx=x+i*25;
    out+=box(xx,y+9,4,2,2,30,'#97a39b','#75908a','#5b7874');
    out+=line([xx,y+10,24],[xx,y-4,35],'#7f978e',1.2);
    out+=line([xx,y+10,24],[xx,y+30,35],'#7f978e',1.2);
  }
  out+=polygon([[x-8,y-7,35],[x+192,y-7,35],[x+192,y+11,43],[x-8,y+11,43]],'#b8c9c0');
  out+=polygon([[x-8,y+11,43],[x+192,y+11,43],[x+192,y+31,35],[x-8,y+31,35]],'#e1e4d8');
  for(let i=0;i<40;i++)out+=line([x-8+i*5,y+11,43.2],[x-8+i*5,y+31,35.2],'#b6c6ba',.65);
  out+=line([x-8,y+31,35],[x+192,y+31,35],'#7b9288',2);
  out+=plane(x+74,y+31.3,24,48,9,'<rect width="48" height="9" rx="1" fill="#eead45"/><text x="24" y="6.5" text-anchor="middle" font-size="5.2" font-weight="800" fill="#243d41" letter-spacing="1.1">VASHI</text>');
  for(let i=0;i<3;i++){out+=box(x+15+i*64,y+18,6,21,4,4,'#a68c61','#876f4d','#6d6248');out+=plane(x+24+i*60,y+23,12,10,15,'<rect width="10" height="15" fill="var(--campaign)"/><path d="M2 4H8M2 6H7M2 11H8" stroke="#fff" stroke-width="1" opacity=".9"/>');}
  for(let i=0;i<8;i++)out+=person(x+12+i*23,y+14+(i%3)*5,i%2?'#c4684c':'#486e71');
  return out;
}

function person(x,y,color) {
  const[a,b]=point(x,y,4);
  return `<path d="M${a-1.2},${b+2}l-.6,3m2.4,-3 .6,3" stroke="#586b66" stroke-width="1.1"/><path d="M${a},${b-3}v5" stroke="${color}" stroke-width="2.7"/><circle cx="${a}" cy="${b-5}" r="1.6" fill="#b29377"/>`;
}

function shelter(x,y) {
  let out=box(x-3,y-3,0,65,22,2,'#e9e5d7','#cecebf','#c6cbbc');
  for(let xx of [x,x+58])out+=box(xx,y,2,1.5,1.5,29,'#89a09a','#69857f','#5a7571');
  out+=polygon([[x,y,5],[x+58,y,5],[x+58,y,28],[x,y,28]],'#bdd3c9','opacity=".6"');
  for(let i=1;i<3;i++)out+=line([x+i*19,y+.5,4],[x+i*19,y+.5,29],'#90aaa0',1);
  out+=box(x-4,y-5,29,67,22,3,'#385f60','#244b50','#183c43');
  out+=line([x-4,y+17,31],[x+63,y+17,31],'var(--accent)',1.5);
  out+=box(x+8,y+5,6,29,4,2,'#baa078','#907f60','#78816a');
  out+=plane(x+44,y+8,5,13,22,'<rect width="13" height="22" fill="var(--campaign)"/><text x="2" y="7" fill="white" font-size="3.7" font-weight="800">AD</text><path d="M2 11H11M2 13H9M2 18H7" stroke="white" stroke-width=".8"/>');
  out+=person(x+24,y+12,'#ea9560')+person(x+32,y+16,'#58786a');
  return out;
}

function lamp(x,y,h=49) {
  const[cx,cy]=point(x,y,h),[lx,ly]=point(x+11,y,h+3),[gx,gy]=point(x+8,y,0);
  return `<ellipse class="f-light-pool" cx="${gx}" cy="${gy}" rx="29" ry="12" fill="#ffd891"/><path d="M${pts([point(x,y)])}V${cy}Q${cx},${cy-6} ${lx},${ly}" stroke="#8d9f95" stroke-width="1.8" fill="none"/><path d="M${lx-3},${ly}h9" stroke="var(--lamp)" stroke-width="2.8" stroke-linecap="round"/>`;
}

function camera(x,y) {
  let out=box(x-4,y-4,0,8,8,3,'#c6cabc','#b9c5b7','#a9b9ac');
  out+=box(x-1,y-1,3,2.3,2.3,76,'#b2bdb4','#839b91','#6e887e');
  out+=line([x,y,78],[x+13,y,78],'#819b91',2);
  out+=box(x+9,y-4,75,13,7,6,'#edf0df','#d8dfd0','#819d93');
  out+=polygon([[x+22.2,y-3,76],[x+22.2,y+2,76],[x+22.2,y+2,80],[x+22.2,y-3,80]],'#294b50');
  out+=polygon([[x+19,y,73],[x+71,y-25,.3],[x+82,y+45,.3]],'var(--accent)','opacity=".055" class="f-camera-cone"');
  return out;
}

function sceneArtwork() {
  let ground=box(-433,-310,-9,878,606,8,'var(--ground)','#e1e2d5','#d0d7cb');
  ground+=`<g transform="matrix(${SX} ${SY} ${-SX} ${SY} 0 0)">
    <path d="M-430 189Q-225 142 -137 214T149 249L298 297H-430Z" fill="var(--water)"/>
    <path d="M-430 178Q-236 131 -130 202T154 238L315 297" fill="none" stroke="var(--grass)" stroke-width="24"/>
    <path d="M-420 72H-65Q35 72 100 22T245-28H455" fill="none" stroke="var(--curb)" stroke-width="104"/>
    <path d="M-420 72H-65Q35 72 100 22T245-28H455" fill="none" stroke="var(--road)" stroke-width="78"/>
    <path d="M-420 72H-65Q35 72 100 22T245-28H455" fill="none" stroke="#b5bc99" stroke-width="7"/>
    <g fill="none" stroke="var(--road-line)" stroke-width="1.7" stroke-dasharray="13 12" opacity=".76"><path d="M-420 53H-67Q24 53 88 6T244-47H455"/><path d="M-420 91H-65Q47 91 112 39T245-9H455"/></g>
    <path d="M-350-168H-74V20M290-176V-82" fill="none" stroke="var(--curb)" stroke-width="38"/><path d="M-350-168H-74V20M290-176V-82" fill="none" stroke="var(--minor-road)" stroke-width="26"/>
    <path d="M-350-168H-74V20M290-176V-82" fill="none" stroke="var(--road-line)" stroke-width="1.1" stroke-dasharray="9 10"/>
    <path d="M-95 117V151H58M-285-113H-183M107 120H274" fill="none" stroke="#d4d8c8" stroke-width="3"/>
    <rect x="78" y="108" width="224" height="102" rx="8" fill="var(--plaza)"/>
    <g fill="none" stroke="#c8d2bf" stroke-width="1">${Array.from({length:8},(_,i)=>`<path d="M${85+i*30} 110V208"/>`).join('')}${[128,148,168,188].map(y=>`<path d="M80 ${y}H299"/>`).join('')}</g>
    <g stroke="#eff0d8" stroke-width="3.8" opacity=".8">${Array.from({length:10},(_,i)=>`<path d="M${-157+i*6} 35v30M${-157+i*6} 80v29"/>`).join('')}</g>
  </g>`;
  // Two ballasted tracks, individual sleepers and a quiet service platform.
  ground+=`<g transform="matrix(${SX} ${SY} ${-SX} ${SY} 0 0)">`;
  for(const yy of [-254,-289]) {
    ground+=`<path d="M-440 ${yy}H445" stroke="#c6c9ba" stroke-width="25"/>`;
    for(let x=-437;x<445;x+=11)ground+=`<path d="M${x} ${yy-10}v20" stroke="#8f998c" stroke-width="3.1"/>`;
    ground+=`<path d="M-440 ${yy-6}H445M-440 ${yy+6}H445" stroke="#687f76" stroke-width="1.8"/><path d="M-440 ${yy-5}H445M-440 ${yy+7}H445" stroke="#e2e1cf" stroke-width=".8"/>`;
  }
  ground+='</g>';
  // Directional shadows are quiet, grounded, and independent of object outlines.
  const buildings=[[-362,-117,64,54,105,0],[-231,-105,69,59,153,1],[133,-185,58,60,187,0],[208,-174,65,59,235,1],[316,-163,61,70,139,0],[-31,-141,57,48,85,0]];
  for(const[x,y,w,d,h]of buildings)ground+=polygon([[x,y,0],[x+w,y,0],[x+w+h*.55,y+d+h*.24,0],[x+h*.55,y+d+h*.24,0]],'var(--shadow)','opacity=".09"');
  ground+=`<defs><clipPath id="journey-train-bounds">${polygon([[-438,-277,32],[440,-277,32],[440,-239,32],[440,-239,0],[-438,-239,0],[-438,-277,0]],'#fff')}</clipPath></defs><g class="f-moving" clip-path="url(#journey-train-bounds)">`;
  const trainStart=point(-666,-260,0),trainEnd=point(445,-260,0);
  ground+=`<g transform="translate(${point(-140,-260)})">${train()}<animateTransform attributeName="transform" type="translate" from="${trainStart}" to="${trainEnd}" dur="38s" begin="-18s" repeatCount="indefinite"/></g></g>`;
  let objects=buildings.map(b=>({depth:b[0]+b[1]+b[3],svg:tower(...b)}));
  objects.push({depth:-242,svg:station(-287,-224)});
  objects.push({depth:130,svg:billboard(-78,171,136,64,60,true)});
  objects.push({depth:228,svg:billboard(315,-94,91,43,64)});
  objects.push({depth:-209,svg:billboard(-357,130,88,43,46)});
  objects.push({depth:140,svg:shelter(24,122)});
  objects.push({depth:255,svg:camera(274,22)});
  // Planting frames the architecture without hiding the media surfaces.
  const palms=[[-397,-60,56],[-302,-45,53],[-199,-16,59],[-352,133,53],[-239,132,56],[-19,15,49],[72,-20,55],[126,81,53],[228,48,57],[349,36,56],[414,22,54],[78,228,58],[239,226,56]];
  palms.forEach((a,i)=>objects.push({depth:a[0]+a[1],svg:palm(...a,i)}));
  const trees=[[-408,-154,19],[-378,-193,18],[-330,-206,16],[-185,-191,18],[-130,-188,19],[43,-130,17],[93,-172,19],[391,-154,20],[425,-108,20],[-373,205,21],[-315,195,20],[-253,204,22],[-201,215,19],[-146,234,20],[16,239,18],[147,224,17],[302,215,19],[345,207,22],[380,201,18]];
  trees.forEach(a=>objects.push({depth:a[0]+a[1],svg:tree(...a)}));
  for(let i=0;i<7;i++) objects.push({depth:135+i*18,svg:tree(97+i*22,123,7)});
  [[-368,18],[-242,18],[-60,126],[165,-91],[281,30],[414,-89]].forEach(a=>objects.push({depth:a[0]+a[1],svg:lamp(...a)}));
  // Catenary frames sit behind the towers and canopy.
  for(let x=-413;x<430;x+=126){let s=line([x,-277,0],[x,-277,61],'#8fa092',1.8)+line([x,-277,60],[x,-245,60],'#8fa092',1.5)+line([x,-277,49],[x,-253,60],'#8fa092',.8);objects.push({depth:x-277,svg:s});}
  ground+=line([-435,-255,54],[442,-255,54],'#8da192',.7,'opacity=".65"');
  for(let i=0;i<5;i++)objects.push({depth:195+i*10,svg:person(160+i*13,164+(i%2)*13,['#a27961','#ed9061','#638a81'][i%3])});
  // Vehicles follow visible road sections in both directions; pause uses SVG's animation clock.
  const vehicles=[[-400,-185,52,'#f5f1df',0],[-390,-177,90,'#e3a456',7],[-380,-179,101,'#8faaa0',16],[210,423,-48,'#e3e8dd',9],[204,430,-8,'#ce6d48',2],[225,424,-39,'#527a7e',18]];
  vehicles.forEach(([a,b,y,color,delay],i)=>{const from=point(i%2?b:a,y),to=point(i%2?a:b,y),duration=18+i*2,initial=from.map((v,k)=>v+(to[k]-v)*delay/duration);objects.push({depth:(a+b)/2+y,svg:`<g class="f-moving"><g transform="translate(${initial})">${car(0,0,color,i===4?'bus':'car')}<animateTransform attributeName="transform" type="translate" from="${from}" to="${to}" dur="${duration}s" begin="-${delay}s" repeatCount="indefinite"/></g></g>`});});
  objects.push({depth:-24,svg:car(-65,101,'#f0ece0')});
  objects.push({depth:207,svg:car(212,-5,'#cd654b','bus')});
  ground+=objects.sort((a,b)=>a.depth-b.depth).map(o=>o.svg).join('');
  return ground;
}

const STYLES=`
  .journey-fallback{display:block;width:100%;height:100%;overflow:hidden;--ground:#f1f0e2;--wall:#e9e6d7;--wall-side:#bfcac0;--roof:#f7f4e7;--ledge:#d5d9ca;--mullion:#cfdbce;--glass:#8ca8a4;--glass-dark:#708e8b;--glass-shine:#c8d6c7;--road:#687571;--minor-road:#9ca69a;--road-line:#e1e3cf;--curb:#e4e4d2;--plaza:#e7e8d5;--grass:#c4d0ad;--water:#a1c7bd;--leaf:#62927a;--leaf-light:#7ea78a;--leaf-top:#99b594;--leaf-vein:#acc49c;--shadow:#4b6b57;--lamp:#d2d0b1;--accent:#ed7046;--campaign:#ea7149;font-family:Arial,Helvetica,sans-serif}
  .journey-fallback[data-night=true]{--ground:#263b3e;--wall:#778783;--wall-side:#4c6969;--roof:#a3aaa0;--ledge:#536c67;--mullion:#647d72;--glass:#efc180;--glass-dark:#405e64;--glass-shine:#f7dc9b;--road:#273d41;--minor-road:#405653;--road-line:#8e9c8c;--curb:#607570;--plaza:#405854;--grass:#3d6253;--water:#346169;--leaf:#376452;--leaf-light:#4a7b60;--leaf-top:#709574;--leaf-vein:#799a70;--shadow:#061d2a;--lamp:#ffe3a6}
  .journey-fallback .f-world{transform-origin:0 0;will-change:transform}
  .journey-fallback .f-light-pool{opacity:0;transition:opacity .7s}
  .journey-fallback[data-night=true] .f-light-pool{opacity:.15}
  .journey-fallback polygon,.journey-fallback rect{transition:fill .65s}
  .journey-fallback .f-billboard{filter:drop-shadow(0 0 0 transparent);transition:filter .7s}
  .journey-fallback[data-night=true] .f-billboard{filter:drop-shadow(0 0 7px #f6c27d44)}
  .journey-fallback .f-camera-cone{animation:camera-breathe 4s ease-in-out infinite}
  .journey-fallback[data-playing=false] *{animation-play-state:paused!important}
  @keyframes camera-breathe{50%{opacity:.12}}
  @media(prefers-reduced-motion:reduce){.journey-fallback *{transition:none!important}}
`;

export function createFallback(container, initialChapter=0) {
  const svg=document.createElementNS(NS,'svg');
  svg.setAttribute('class','journey-fallback');svg.setAttribute('role','img');
  svg.setAttribute('aria-label','Isometric Mumbai miniature with roadside advertising, towers, palms and a moving suburban train.');
  svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.innerHTML=`<style>${STYLES}</style><defs><filter id="journey-ground-shadow" x="-40%" y="-50%" width="180%" height="220%"><feGaussianBlur stdDeviation="16"/></filter></defs><g class="f-world"><ellipse cx="18" cy="29" rx="533" ry="259" fill="var(--shadow)" opacity=".08" filter="url(#journey-ground-shadow)"/>${sceneArtwork()}</g>`;
  container.appendChild(svg);
  const world=svg.querySelector('.f-world');
  const video=svg.querySelector('.f-campaign-video');
  const videoSurface=svg.querySelector('.f-video-surface');
  const poster=svg.querySelector('.f-video-poster');
  const supportsVideo=Boolean(video&&typeof video.play==='function'&&typeof SVGForeignObjectElement!=='undefined');
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  let progress=Math.max(0,Math.min(4,Number(initialChapter)||0)),destroyed=false;
  let playing=!media.matches,userControlled=false;
  let campaign='brand',mediaGeneration=0,panX=0,panY=0;
  if(supportsVideo){video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;}
  function showVideo(){
    if(!destroyed&&['daybreak','launch','living'].includes(campaign)&&playing&&!document.hidden&&video.readyState>=2)videoSurface.style.visibility='visible';
  }
  function showPoster(){if(videoSurface)videoSurface.style.visibility='hidden';}
  function playVideo(){
    if(!supportsVideo||destroyed)return;
    if(campaign==='brand'||!playing||document.hidden){video.pause();return;}
    const generation=mediaGeneration;
    try{
      Promise.resolve(video.play()).then(()=>{
        if(destroyed||generation!==mediaGeneration){if(campaign==='brand'||!playing||document.hidden)video.pause();return;}
        if(!playing||document.hidden){video.pause();return;}
        showVideo();
      }).catch(()=>{if(generation===mediaGeneration)showPoster();});
    }catch{showPoster();}
  }
  function posterError(){poster.style.display='none';}
  video?.addEventListener('playing',showVideo);
  video?.addEventListener('error',showPoster);
  poster?.addEventListener('error',posterError);
  document.addEventListener('visibilitychange',playVideo);
  const shots=[{x:15,y:-30,z:0,s:1},{x:-8,y:145,z:62,s:1.54},{x:48,y:-250,z:14,s:1.38},{x:-149,y:-213,z:25,s:1.66},{x:270,y:30,z:50,s:1.58}];
  function frame(smooth=false) {
    if(destroyed)return;
    const r=container.getBoundingClientRect(),width=Math.max(1,r.width),height=Math.max(1,r.height),mobile=width<=700;
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const i=Math.min(3,Math.floor(progress)),t=progress-i,a=shots[i],b=shots[i+1];
    const mix=k=>a[k]+(b[k]-a[k])*t;
    const focus=point(mix('x'),mix('y'),mix('z'));
    const scale=(mobile?Math.min(width/760,height/850):Math.min(width/1510,height/840))*mix('s');
    const tx=width*(mobile?.54:.704)-focus[0]*scale+panX*width*.22,ty=height*(mobile?.69:.585)-focus[1]*scale+panY*height*.4;
    world.style.transition=smooth&&!media.matches?'transform 1100ms cubic-bezier(.22,.61,.36,1)':'none';
    world.style.transform=`translate(${fmt(tx)}px,${fmt(ty)}px) scale(${fmt(scale)})`;
  }
  function updatePlayback(){svg.dataset.playing=String(playing);if(playing)svg.unpauseAnimations?.();else svg.pauseAnimations?.();playVideo();}
  function motionChange(){if(!userControlled){playing=!media.matches;updatePlayback();}}
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>frame(false)):null;
  observer?.observe(container);if(!observer)window.addEventListener('resize',frame);
  media.addEventListener?.('change',motionChange);
  frame();updatePlayback();
  return {
    setChapter(index){progress=Math.max(0,Math.min(4,Number(index)||0));frame(true);},
    setProgress(value){progress=Math.max(0,Math.min(4,Number(value)||0));frame(false);},
    setNight(night){svg.dataset.night=String(Boolean(night));},
    setPan(x,y){panX=x;panY=y;frame(false);},
    setCampaign(mode){
      const campaigns={brand:['#ea7149','HERE, EVERY','DAY.'],daybreak:['#3f6b4f','OUT THERE.','FEEL ALIVE.'],launch:['#a75266','MAKE YOUR','FIRST MOVE.'],living:['#467e76','ROOM TO','DREAM.']};
      const requested=Object.hasOwn(campaigns,mode)?mode:'brand';
      if(destroyed||requested===campaign)return;
      campaign=requested;mediaGeneration++;
      const [color,one,two]=campaigns[campaign];
      svg.style.setProperty('--campaign',color);
      svg.querySelectorAll('[data-headline-one]').forEach(el=>{el.textContent=one;});
      svg.querySelectorAll('[data-headline-two]').forEach(el=>{el.textContent=two;});
      showPoster();
      if(supportsVideo)video.pause();
      if(campaign==='brand'){
        poster.style.display='none';
        if(supportsVideo){video.removeAttribute('src');video.removeAttribute('poster');video.load();}
        return;
      }
      const asset={daybreak:'daybreak',launch:'aster',living:'tideline'}[campaign];
      const base=`/experience/assets/campaigns/${asset}`;
      poster.setAttribute('href',`${base}.jpg`);poster.style.display='';
      if(supportsVideo){video.poster=`${base}.jpg`;video.src=`${base}.mp4`;video.load();playVideo();}
    },
    setPlaying(value){userControlled=true;const next=Boolean(value);if(playing===next)return;playing=next;updatePlayback();},
    destroy(){
      destroyed=true;mediaGeneration++;observer?.disconnect();window.removeEventListener('resize',frame);media.removeEventListener?.('change',motionChange);
      document.removeEventListener('visibilitychange',playVideo);
      video?.removeEventListener('playing',showVideo);video?.removeEventListener('error',showPoster);poster?.removeEventListener('error',posterError);
      if(supportsVideo){video.pause();video.removeAttribute('src');video.load();}
      svg.pauseAnimations?.();svg.remove();
    },
  };
}
