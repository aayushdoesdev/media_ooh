// Subtle near-camera rainfall. Environment lighting and wet materials are separate.
export function createRainLayer(container) {
  const canvas=document.createElement('canvas');
  canvas.className='rain-layer';canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:absolute;inset:0;pointer-events:none;display:none';
  container.appendChild(canvas);
  const ctx=canvas.getContext('2d');
  const drops=Array.from({length:150},(_,i)=>({x:((i*137.509)%1000)/1000,y:((i*73.319)%1000)/1000,z:.2+((i*17)%100)/125}));
  let visible=false;
  return {update(enabled,dt,night=false){
    if(!enabled){if(visible)canvas.style.display='none';visible=false;return;}
    if(!visible){canvas.style.display='block';visible=true;}
    const w=container.clientWidth,h=container.clientHeight;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.clearRect(0,0,w,h);
    for(const d of drops){
      d.y=(d.y+dt*(.45+d.z*.5))%1;d.x=(d.x-dt*.035+1)%1;
      const x=d.x*w,y=d.y*h,len=8+d.z*17;
      ctx.strokeStyle=`rgba(207,223,228,${(night?.07:.10)*d.z})`;
      ctx.lineWidth=.55+d.z*.35;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-2-d.z*2,y+len);ctx.stroke();
    }
  }};
}
