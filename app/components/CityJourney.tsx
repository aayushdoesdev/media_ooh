'use client';
import {useCallback,useEffect,useLayoutEffect,useRef,useState,type KeyboardEvent,type ReactNode,type TouchEvent} from 'react';
import {ArrowDown,ArrowUpRight} from 'lucide-react';
import './city-journey.css';

// Chapter 0 carries the positioning AD Media approved on 18 November 2026 (headline and support line): physical media,
// with digital planning, preview and booking around it. v26 changes only its eyebrow (plain words: what and where) and
// its buttons. Each chapter names where its button leads; {sites} and {stations} are live counts, left out when unknown.
type Action={label:string;href:string};
type Counts={sites?:number;stations?:number};
// v27: `short` is the one line phones show in place of `copy` (the opening chapter keeps its approved line everywhere).
type Chapter={name:string;rail:string;eyebrow:string;title:ReactNode;copy:(c:Counts)=>string;short?:(c:Counts)=>string;primary:(c:Counts)=>Action;secondary?:Action;long?:boolean};
const exploreLabel=(c:Counts)=>c.sites?`Explore ${c.sites} sites`:'Explore sites';
const CHAPTERS:Chapter[]=[
 {name:'The city',rail:'The city',eyebrow:'OUTDOOR MEDIA · MUMBAI & MMR',title:<>Phygital outdoor.<br/><em>See the place before you book it.</em></>,copy:()=>'Experience the location. Understand the audience potential. Book with confidence.',primary:c=>({label:exploreLabel(c),href:'/explore'}),secondary:{label:'Share a brief',href:'#contact'},long:true},
 {name:'Hoardings',rail:'Hoardings',eyebrow:'01 / HOARDINGS & SCREENS',title:<>Big canvas.<br/><em>Bigger presence.</em></>,copy:()=>'Roadside hoardings and LED screens on the roads Mumbai travels every day. Look around, then try your own artwork on one.',short:()=>'Hoardings and LED screens on Mumbai’s roads.',primary:()=>({label:'Explore hoardings and screens',href:'/explore'})},
 {name:'In motion',rail:'Trains',eyebrow:'02 / LOCAL TRAINS',title:<>The city moves.<br/><em>Move with it.</em></>,copy:()=>'Exterior wraps, inside panels and route maps on Western, Central and Harbour line locals.',short:()=>'Wraps and inside panels on Mumbai’s locals.',primary:()=>({label:'See train media',href:'/explore?type=transit'})},
 {name:'Stations',rail:'Stations',eyebrow:'03 / STATION MEDIA',title:<>Next stop.<br/><em>Your brand.</em></>,copy:c=>c.stations?`Platform, foot-over-bridge and concourse boards at ${c.stations} stations, where commuters wait and walk.`:'Platform, foot-over-bridge and concourse boards at stations across the region, where commuters wait and walk.',short:c=>c.stations?`Platform and concourse boards at ${c.stations} stations.`:'Platform and concourse boards across the region.',primary:()=>({label:'Find your station',href:'#stations'})},
 {name:'The bigger picture',rail:'Plan',eyebrow:'04 / SHORTLIST · PREVIEW · ENQUIRE',title:<>Day or night.<br/><em>One plan, every format.</em></>,copy:()=>'Shortlist hoardings, screens, station and train media on the map, compare rates and dates, then send one enquiry. The team confirms availability.',short:()=>'Shortlist on the map. Send one enquiry.',primary:()=>({label:'Start your plan',href:'/explore'}),secondary:{label:'Share a brief',href:'#contact'}},
];

// v26: the story timeline. Each chapter holds (the camera rests and the card can be read), then moves on to the next
// shot; the last chapter holds longest while the city's lights come on. Weights are shares of the scroll travel
// (the section's height sets the travel: about 4.4 screens on larger screens and 4 on phones, city-journey.css).
const SEGMENTS:Array<{chapter:number;kind:'hold'|'move';weight:number}>=[
 {chapter:0,kind:'hold',weight:.42},{chapter:0,kind:'move',weight:.5},
 {chapter:1,kind:'hold',weight:.42},{chapter:1,kind:'move',weight:.5},
 {chapter:2,kind:'hold',weight:.6},{chapter:2,kind:'move',weight:.46},
 {chapter:3,kind:'hold',weight:.44},{chapter:3,kind:'move',weight:.52},
 {chapter:4,kind:'hold',weight:.74},
];
const TOTAL=SEGMENTS.reduce((sum,s)=>sum+s.weight,0);
const STARTS=SEGMENTS.reduce<number[]>((list,s,i)=>{list.push(i?list[i-1]+SEGMENTS[i-1].weight:0);return list;},[]);
const segmentAt=(kind:'hold'|'move',chapter:number)=>{const i=SEGMENTS.findIndex(s=>s.kind===kind&&s.chapter===chapter);return {start:STARTS[i],weight:SEGMENTS[i].weight};};
const span=(x:number,a:number,b:number)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
// The moments, as positions on the timeline: the local pulls in as the camera reaches the platform and stops early in
// that hold; the platform panels light up as the camera steps onto the platform; the train leaves as the camera rises;
// the lights come on during the last hold. None of them changes a board: every board keeps AD Media's story.
const M12=segmentAt('move',1),H2=segmentAt('hold',2),M23=segmentAt('move',2),H3=segmentAt('hold',3),M34=segmentAt('move',3),H4=segmentAt('hold',4);
const MOMENTS={
 arrive:[M12.start+M12.weight*.55,H2.start+H2.weight*.6],
 leave:[M34.start,M34.start+M34.weight],
 panels:[M23.start+M23.weight*.5,H3.start+H3.weight*.5],
 lights:[H4.start+H4.weight*.15,H4.start+H4.weight*.75],
} as const;
/** The story at a share r (0..1) of the scroll travel: the camera's chapter position and the moments. */
export function storyAt(r:number){
 const x=Math.max(0,Math.min(1,r))*TOTAL;let progress=4;
 for(let i=0;i<SEGMENTS.length;i++){const s=SEGMENTS[i],end=STARTS[i]+s.weight;if(x<=end||i===SEGMENTS.length-1){progress=s.kind==='hold'?s.chapter:s.chapter+span(x,STARTS[i],end);break;}}
 const train=x<MOMENTS.leave[0]?span(x,...MOMENTS.arrive):1+span(x,...MOMENTS.leave);
 return {x,progress,train,panels:span(x,...MOMENTS.panels),lights:span(x,...MOMENTS.lights)};
}
/** How far through chapter c the visitor is, 0..1: from the middle of the move into it to the middle of the move out. */
function fillOf(c:number,x:number){
 const from=c===0?0:segmentAt('move',c-1).start+segmentAt('move',c-1).weight/2;
 const to=c===4?TOTAL:segmentAt('move',c).start+segmentAt('move',c).weight/2;
 return span(x,from,to);
}
/** The scroll share at which chapter c reads best: a third of the way into its hold. */
const holdShare=(c:number)=>{const h=segmentAt('hold',c);return (h.start+h.weight*(c===4?.08:.35))/TOTAL;};

// v27, phones: a still of each chapter's shot, by day and by night (drawn from the phone's own version of the city).
// They show while the live city loads, cross-fade as the visitor scrolls, and stand in for it altogether on a slow
// connection, with data saving on, with reduced motion, or on a phone that cannot keep the live city smooth.
const STILLS=['0','1','2','3','4','0n','1n','2n','3n','4n'];
const smooth=(a:number,b:number,x:number)=>{const t=span(x,a,b);return t*t*(3-2*t);};

// Layout effects do nothing on the server; this keeps the same order (before passive effects) in the browser.
const useBrowserLayoutEffect=typeof window==='undefined'?useEffect:useLayoutEffect;
export default function CityJourney({inventoryHref='#inventory',counts={}}:{inventoryHref?:string;counts?:Counts}){
 const section=useRef<HTMLElement>(null),stage=useRef<HTMLDivElement>(null),iframe=useRef<HTMLIFrameElement>(null),bars=useRef<Array<HTMLSpanElement|null>>([]);
 const card=useRef<HTMLDivElement>(null),controls=useRef<HTMLSpanElement>(null),skipLink=useRef<HTMLAnchorElement>(null),stills=useRef<Array<HTMLImageElement|null>>([]);
 const zones=useRef<number[][]>([]),wantedRef=useRef(0),movedRef=useRef(false),swaps=useRef(0),choseLive=useRef(false),layer=useRef({on:false,night:false,reduced:true});
 const story=useRef(storyAt(0)),activeRef=useRef(0),topOffset=useRef(93),scrollFrame=useRef(0),touch=useRef<{x:number;y:number}|null>(null);
 const [active,setActive]=useState(0),[shown,setShown]=useState(0),[paused,setPaused]=useState(false),[night,setNight]=useState(false),[dusk,setDusk]=useState(false);
 const [visible,setVisible]=useState(true),[pageVisible,setPageVisible]=useState(true),[preferencesReady,setPreferencesReady]=useState(false),[reduced,setReduced]=useState(true);
 const [ready,setReady]=useState(false),[renderer,setRenderer]=useState(''),[announcement,setAnnouncement]=useState(''),[painted,setPainted]=useState(false),[frameSrc,setFrameSrc]=useState<string|null>(null);
 // v27: `phone` (a narrow screen), `stillsOnly` (the live city is not loaded; the stills stand in), whether the live
 // city can be offered, which stills are wanted (a bit each), and whether the visitor has scrolled yet.
 const [phone,setPhone]=useState(false),[stillsOnly,setStillsOnly]=useState(false),[canLive,setCanLive]=useState(true),[wanted,setWanted]=useState(0),[moved,setMoved]=useState(false);
 const intent=useRef({night:false,playing:false,visible:true,reduced:true});
 // The latest wishes, kept in refs for the scroll and message handlers; updated after each render, before
 // the effects below send them to the city.
 const playing=preferencesReady&&!paused&&visible&&pageVisible;
 const stillsOn=phone&&(stillsOnly||!painted);
 useBrowserLayoutEffect(()=>{intent.current={night,playing,visible:visible&&pageVisible,reduced};activeRef.current=active;layer.current={on:stillsOn,night,reduced};});
 // v26: every board keeps AD Media's own story in every chapter (no switching to demo campaigns).
 const send=useCallback((extra:Record<string,unknown>={})=>{const s=story.current;iframe.current?.contentWindow?.postMessage({type:'ad-journey-state',progress:s.progress,lights:s.lights,train:s.train,panels:s.panels,campaign:'brand',clear:zones.current,...intent.current,...extra},window.location.origin);},[]);
 // v27: where the card and the buttons sit on the stage, as shares of it; the city keeps its format tags clear of them.
 const zone=useCallback(()=>{
  const box=stage.current?.getBoundingClientRect();if(!box||!box.width||!box.height)return;
  zones.current=[card.current,controls.current,skipLink.current].flatMap(el=>{const b=el?.getBoundingClientRect();return b&&b.width?[[(b.left-box.left)/box.width,(b.top-box.top)/box.height,(b.right-box.left)/box.width,(b.bottom-box.top)/box.height].map(v=>Math.round(v*1000)/1000)]:[];});
 },[]);
 // v27: the phone stills follow the story: each chapter's still fades in over the one before as the visitor scrolls
 // towards it (with a slight push in), the night stills over the day ones as the lights come on. Only the stills
 // near the chapter in view are loaded.
 const paintStills=useCallback(()=>{
  const l=layer.current;if(!l.on)return;
  const s=story.current,p=l.reduced?Math.round(s.progress):s.progress,dark=l.night?1:s.lights;let want=0;
  for(let c=0;c<5;c++){
   const near=Math.abs(p-c)<1.3,show=c===0?1:smooth(c-.7,c-.3,p),zoom=`scale(${(l.reduced?1:1+.05*Math.min(1,Math.abs(p-c))).toFixed(4)})`;
   if(near&&c>0)want|=1<<c;if(near&&dark>0)want|=1<<(5+c);
   const day=stills.current[c],dusk=stills.current[5+c];
   if(day){day.style.opacity=show.toFixed(3);day.style.transform=zoom;}
   if(dusk){dusk.style.opacity=(show*dark).toFixed(3);dusk.style.transform=zoom;}
  }
  if(want!==wantedRef.current){wantedRef.current=want;setWanted(want);}
 },[]);
 const jump=useCallback((index:number)=>{
  if(!section.current||!stage.current)return;
  const next=Math.max(0,Math.min(4,index));
  const start=section.current.getBoundingClientRect().top+window.scrollY-topOffset.current;
  const travel=Math.max(1,section.current.offsetHeight-stage.current.offsetHeight);
  window.scrollTo({top:Math.max(0,start+travel*holdShare(next)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  setAnnouncement(`View ${next+1} of 5. ${CHAPTERS[next].name}.`);
 },[]);
 // v26: skip the tour, straight to what follows the city.
 const skip=(event:React.MouseEvent<HTMLAnchorElement>)=>{const after=section.current?.nextElementSibling as HTMLElement|null;if(!after)return;event.preventDefault();const top=after.getBoundingClientRect().top+window.scrollY-topOffset.current;window.scrollTo({top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});after.focus?.({preventScroll:true});};
 useEffect(()=>{
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const device=navigator as Navigator&{connection?:{saveData?:boolean;effectiveType?:string};deviceMemory?:number},connection=device.connection;
  // v27, phones: the stills stand in for the live city with reduced motion, with data saving on, on a slow
  // connection and on phones with very little memory (the visitor can still ask for the live city).
  const lean=()=>media.matches||!!connection?.saveData||/(^|-)[23]g$/.test(connection?.effectiveType||'')||(device.deviceMemory||8)<4;
  const read=()=>{setReduced(media.matches);if(media.matches||connection?.saveData)setPaused(true);const narrow=innerWidth<=700;setPhone(narrow);if(narrow&&lean()&&!choseLive.current)setStillsOnly(true);setPreferencesReady(true);};
  const page=()=>setPageVisible(!document.hidden);
  read();page();media.addEventListener('change',read);document.addEventListener('visibilitychange',page);
  return()=>{media.removeEventListener('change',read);document.removeEventListener('visibilitychange',page);};
 },[]);
 // v26: on phones the live 3D city loads after the page has settled (or at the first touch or scroll), so the opening
 // still, the fonts and the page's own script come first. Larger screens load it at once.
 useEffect(()=>{
  if(!preferencesReady||stillsOnly)return;
  const src='/journey/index.html?v=27';
  if(innerWidth>700||choseLive.current){const frame=requestAnimationFrame(()=>setFrameSrc(src));return()=>cancelAnimationFrame(frame);}
  let done=false,idle=0,timer=0;const go=()=>{if(done)return;done=true;setFrameSrc(src);cleanup();};
  const events=['scroll','touchstart','pointerdown','keydown'] as const;
  const cleanup=()=>{for(const name of events)removeEventListener(name,go);removeEventListener('load',later);clearTimeout(timer);const w=window as Window&{cancelIdleCallback?:(id:number)=>void};if(idle)w.cancelIdleCallback?.(idle);};
  const later=()=>{const w=window as Window&{requestIdleCallback?:(cb:()=>void,o?:{timeout:number})=>number};timer=window.setTimeout(()=>{if(w.requestIdleCallback)idle=w.requestIdleCallback(go,{timeout:2500});else go();},1200);};
  for(const name of events)addEventListener(name,go,{passive:true,once:true});
  if(document.readyState==='complete')later();else addEventListener('load',later,{once:true});
  return cleanup;
 },[preferencesReady,stillsOnly]);
 // v27: back to the stills (a phone that cannot keep up, or one with no 3D at all): the live city is taken down.
 const toStills=useCallback((offerLive:boolean)=>{setStillsOnly(true);setCanLive(offerLive);setFrameSrc(null);setReady(false);setPainted(false);setRenderer('');setAnnouncement('Showing still pictures of the city.');},[]);
 const toLive=()=>{choseLive.current=true;setStillsOnly(false);setAnnouncement('Loading the live 3D city.');};
 useEffect(()=>{
  const node=stage.current;if(!node)return;
  const observer=new IntersectionObserver(entries=>setVisible(entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>.08)),{threshold:[0,.08,.5]});
  observer.observe(node);return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  // perf: the story is clamped at both ends, so once the visitor has scrolled past the city (or not reached it)
  // later scroll frames change nothing; they no longer re-post the state to the city or touch the rail and stills.
  let lastX=NaN;
  const measure=()=>{
   scrollFrame.current=0;if(!section.current||!stage.current)return;
   const rect=section.current.getBoundingClientRect(),travel=Math.max(1,section.current.offsetHeight-stage.current.offsetHeight);
   const s=storyAt((topOffset.current-rect.top)/travel);if(s.x===lastX)return;lastX=s.x;story.current=s;
   setActive(Math.min(4,Math.round(s.progress)));setDusk(s.lights>.5);
   // the chapter rail: transforms on five small bars only, so the scroll costs no style recalculation elsewhere
   bars.current.forEach((bar,c)=>{if(bar)bar.style.transform=`scaleX(${fillOf(c,s.x).toFixed(3)})`;});
   if(!movedRef.current&&s.x>.04){movedRef.current=true;setMoved(true);}
   paintStills();send();
  };
  const schedule=()=>{if(!scrollFrame.current)scrollFrame.current=requestAnimationFrame(measure);};
  const resize=()=>{
   const header=document.querySelector('header');
   const offset=header?Math.max(0,parseFloat(getComputedStyle(header).top)||0)+header.getBoundingClientRect().height:0;
   topOffset.current=Math.min(160,offset);section.current?.style.setProperty('--city-header',`${topOffset.current}px`);zone();lastX=NaN;schedule();
  };
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize);
  const ro=typeof ResizeObserver==='undefined'?null:new ResizeObserver(resize);const header=document.querySelector('header');if(header)ro?.observe(header);
  resize();return()=>{removeEventListener('scroll',schedule);removeEventListener('resize',resize);ro?.disconnect();cancelAnimationFrame(scrollFrame.current);scrollFrame.current=0;};
 },[send,zone,paintStills]);
 useEffect(()=>{paintStills();},[stillsOn,night,reduced,phone,paintStills]);
 // The card changes height with its chapter, and the buttons with the mode: measure again and tell the city.
 useEffect(()=>{zone();send();},[shown,phone,stillsOnly,zone,send]);
 // v26: the card fades out, changes and fades back in at the middle of each camera move (it used to cut). While the
 // chapter on screen differs from the one the scroll has reached, the card is leaving.
 const leaving=active!==shown;
 useEffect(()=>{
  if(active===shown)return;
  const timer=setTimeout(()=>{swaps.current++;setShown(active);},reduced?0:170);
  return()=>clearTimeout(timer);
 },[active,shown,reduced]);
 useEffect(()=>{
  const message=(event:MessageEvent)=>{
   if(event.origin!==location.origin||event.source!==iframe.current?.contentWindow)return;
   if(event.data?.type==='ad-journey-ready'){
    // v27, phones: with no 3D at all the stills are a truer picture than the drawn stand-in.
    if(event.data.renderer==='fallback'&&innerWidth<=700){toStills(false);return;}
    setReady(true);setRenderer(event.data.renderer||'');if(event.data.renderer==='fallback'||event.data.painted===true)setPainted(true);send();}
   // v27: the city reports that this phone cannot keep it smooth even at its lightest; the stills take over.
   // (not after the visitor has asked for the live city: that choice stands)
   if(event.data?.type==='ad-journey-strained'&&innerWidth<=700&&!choseLive.current)toStills(true);
   if(event.data?.type==='ad-journey-painted')setPainted(true);
   if(event.data?.type==='ad-journey-scroll'&&Number.isFinite(event.data.delta))window.scrollBy({top:Math.max(-innerHeight,Math.min(innerHeight,event.data.delta)),behavior:'instant'});
   if(event.data?.type==='ad-journey-step'&&[-1,1].includes(event.data.direction))jump(activeRef.current+event.data.direction);
   if(event.data?.type==='ad-journey-toggle')setPaused(value=>!value);
  };
  addEventListener('message',message);return()=>removeEventListener('message',message);
 },[jump,send,toStills]);
 useEffect(()=>{send();},[paused,night,visible,pageVisible,preferencesReady,reduced,send]);
 useEffect(()=>{if(ready||!frameSrc)return;const timer=setInterval(()=>send({requestReady:true}),600);return()=>clearInterval(timer);},[ready,frameSrc,send]);
 const keyDown=(event:KeyboardEvent<HTMLDivElement>)=>{
  if(event.target!==event.currentTarget||event.altKey||event.ctrlKey||event.metaKey)return;
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();jump(activeRef.current+(event.key==='ArrowRight'?1:-1));}
  if(event.key==='Home'||event.key==='End'){event.preventDefault();jump(event.key==='Home'?0:4);}
  if(event.key===' '){event.preventDefault();setPaused(value=>!value);}
 };
 const touchStart=(event:TouchEvent<HTMLDivElement>)=>{touch.current=null;if(event.touches.length!==1||(event.target instanceof Element&&event.target.closest('button,a,select')))return;const p=event.touches[0];touch.current={x:p.clientX,y:p.clientY};};
 const touchEnd=(event:TouchEvent<HTMLDivElement>)=>{const first=touch.current,last=event.changedTouches[0];touch.current=null;if(event.touches.length!==0||event.changedTouches.length!==1)return;if(first&&last){const dx=last.clientX-first.x,dy=last.clientY-first.y;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.8)jump(activeRef.current+(dx<0?1:-1));}};
 const chapter=CHAPTERS[shown],primary=chapter.primary(counts),dark=night||dusk;
 return <section id="journey" className="city-journey" data-night={dark?'true':undefined} ref={section} aria-label="Explore the AD Media city">
  <div className="city-stage" ref={stage} tabIndex={0} onKeyDown={keyDown} onTouchStart={touchStart} onTouchEnd={touchEnd} onTouchCancel={()=>{touch.current=null;}} aria-describedby="city-keyboard-help">
   <div className="city-world" data-painted={painted?'':undefined}>{frameSrc&&<iframe ref={iframe} src={frameSrc} title="Interactive illustrative city with outdoor, train and station advertising" allow="autoplay" tabIndex={-1} onLoad={()=>send({requestReady:true})}/>}
    {/* v19: a still of the opening view shows at once while the 3D city loads, and fades when the city draws its first frame. */}
    <picture className="city-poster" aria-hidden="true"><source media="(max-width: 700px)" srcSet="/journey/poster-portrait.webp?v=27"/><img src="/journey/poster-wide.webp?v=27" alt="" decoding="async" fetchPriority="high"/></picture>
    {/* v27, phones: the chapter stills, over the opening one (see STILLS) */}
    {phone&&<div className="city-stills" data-cut={reduced?'':undefined} aria-hidden="true">{STILLS.map((name,i)=>i===0?null:<img key={name} ref={el=>{stills.current[i]=el;}} src={wanted>>i&1?`/journey/still-${name}.webp?v=27`:undefined} data-night={i>4?'':undefined} alt="" decoding="async"/>)}</div>}
    {/* v26: a light film grain and vignette over the city, as a camera would record it */}
    <span className="city-film" aria-hidden="true"/>
    {reduced&&<span className="city-cut" key={shown} aria-hidden="true"/>}
   </div>
   <div className="city-copy" ref={card} data-leaving={leaving?'':undefined} data-swap={swaps.current?String(swaps.current%2):undefined}>
    <nav className="city-rail" aria-label="City chapters">{CHAPTERS.map((c,i)=><button key={c.rail} type="button" aria-current={shown===i?'step':undefined} onClick={()=>jump(i)}><span className="city-rail-bar"><span ref={el=>{bars.current[i]=el;}}/></span><span className="city-rail-label">{c.rail}</span></button>)}</nav>
    <span className="city-eyebrow">{chapter.eyebrow}{shown===0&&!moved&&<span className="city-hint" aria-hidden="true">SCROLL<ArrowDown size={13}/></span>}</span><h1 className={chapter.long?'city-title-long':undefined}>{chapter.title}</h1>
    <p>{chapter.short?<><span className="city-copy-long">{chapter.copy(counts)}</span><span className="city-copy-short">{chapter.short(counts)}</span></>:chapter.copy(counts)}</p>
    <div className="city-actions"><a className="city-primary" href={primary.href==='/explore'?inventoryHref:primary.href}>{primary.label} <ArrowUpRight size={18}/></a>{chapter.secondary&&<a className="city-secondary" href={chapter.secondary.href}>{chapter.secondary.label}</a>}</div>
   </div>
   <div className="city-note"><span>{/* v20: the opening still is a picture of the 3D city, so the label shows from the first paint. */}<span className="city-note-a">{renderer&&renderer!=='webgl'?'ILLUSTRATED CITY':'ILLUSTRATIVE 3D CITY'}</span><span className="city-note-dot"> · </span><span className="city-note-b">NOT A REAL SITE</span></span><span className="city-controls" ref={controls}>{/* v23: the city by night, with its sea-front lights */}<button type="button" aria-pressed={night} onClick={()=>setNight(value=>!value)}>{night?'Day':'Night'}<span className="city-wide"> view</span></button>{/* v27: the stills do not move, so Pause gives way to the offer of the live city */stillsOnly?(canLive&&<button type="button" onClick={toLive}>Live 3D</button>):<button type="button" onClick={()=>setPaused(value=>!value)}>{paused?'Play':'Pause'}<span className="city-wide"> motion</span></button>}</span></div>
   {/* v26: a way past the tour for visitors who came for the sites */}
   <a className="city-skip" ref={skipLink} href="#after-city" onClick={skip}>Skip the tour<ArrowDown size={15} aria-hidden="true"/></a>
   <p className="city-sr" id="city-keyboard-help">Scroll to move through five city views, or choose one from the chapter list in the card. Use left and right arrow keys when the scene is focused, or swipe horizontally on mobile. Space pauses city animation. The Night view button shows the same city after dark; the city also lights up in the last view. Every board shows AD Media’s own lines. The city is illustrative, not a surveyed map or a claim of available inventory.</p>
   <p className="city-sr" role="status" aria-live="polite">{announcement}</p>
  </div>
 </section>;
}
