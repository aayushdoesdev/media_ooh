'use client';
import {useEffect,type CSSProperties,type RefObject} from 'react';
import '../motion.css';

// v15 scroll motion for the home page, after the two reference videos arpan shared: headings clear from a
// blur word by word, offer cards stack as you scroll on phones, and promise cards slide across on their own.
// Without JavaScript, and under "reduce motion", everything simply sits in place.
const reduceMotion=()=>typeof window==='undefined'||matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A line of a heading split into words that clear from a blur one after another (see useReveal). */
export function BlurText({text,start=0}:{text:string;start?:number}){
 const words=text.split(' ');
 return <>{words.map((word,i)=><span key={i}><span className="mo-word" style={{'--w':start+i} as CSSProperties}>{word}</span>{i<words.length-1?' ':''}</span>)}</>;
}

/** Marks a section data-in="false" until it scrolls into view, then "true" (once). CSS does the rest. */
export function useReveal(ref:RefObject<HTMLElement|null>,threshold=.16){
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  if(reduceMotion()||typeof IntersectionObserver==='undefined'){el.dataset.in='true';return;}
  const box=el.getBoundingClientRect();
  if(box.top<innerHeight*.9&&box.bottom>0){el.dataset.in='false';requestAnimationFrame(()=>requestAnimationFrame(()=>{el.dataset.in='true';}));return;}
  el.dataset.in='false';
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){el.dataset.in='true';observer.disconnect();}},{threshold,rootMargin:'0px 0px -8% 0px'});
  observer.observe(el);return()=>observer.disconnect();
 },[ref,threshold]);
}

/** Phones: cards in this list stick under the header and stack; each covered card eases back a little. */
export function useStackCards(ref:RefObject<HTMLElement|null>,query='(max-width: 900px)'){
 useEffect(()=>{
  const list=ref.current;if(!list)return;
  const media=matchMedia(query),shown:string[]=[];let frame=0,near=true,top='';
  const update=()=>{
   frame=0;const cards=[...list.children] as HTMLElement[];
   if(!media.matches){if(top){list.style.removeProperty('--stack-top');top='';}cards.forEach((card,i)=>{if(shown[i]){card.style.removeProperty('--stack-p');shown[i]='';}});return;}
   // Read every position first, then write: one layout per frame instead of one per card. Heights are the
   // untransformed ones (cards shrink from their top edge), so the shrink never feeds back into itself.
   const header=document.querySelector('header')?.getBoundingClientRect().bottom??0,still=reduceMotion();
   const tops=still?[]:cards.map(card=>card.getBoundingClientRect().top),heights=still?[]:cards.map(card=>card.offsetHeight);
   const nextTop=`${Math.round(Math.max(0,header)+14)}px`;
   if(nextTop!==top){top=nextTop;list.style.setProperty('--stack-top',top);}
   cards.forEach((card,i)=>{
    const value=still?'':i===cards.length-1?'0':Math.min(1,Math.max(0,(tops[i]+heights[i]-tops[i+1])/Math.max(1,heights[i]))).toFixed(3);
    if((shown[i]??'')===value)return;shown[i]=value;
    if(value)card.style.setProperty('--stack-p',value);else card.style.removeProperty('--stack-p');
   });
  };
  const schedule=()=>{if(near&&!frame)frame=requestAnimationFrame(update);};
  // Only work while the list is within a screen of the viewport.
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{near=entries.some(entry=>entry.isIntersecting);schedule();},{rootMargin:'100% 0px'});
  observer?.observe(list);
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);media.addEventListener('change',schedule);schedule();
  return()=>{observer?.disconnect();removeEventListener('scroll',schedule);removeEventListener('resize',schedule);media.removeEventListener('change',schedule);cancelAnimationFrame(frame);};
 },[ref,query]);
}

/** Phones: a horizontal snap list that moves on by one card every few seconds while it is on screen.
 *  It stops for good once the visitor touches, scrolls, hovers or focuses it, and never runs under "reduce motion". */
export function useAutoSlide(ref:RefObject<HTMLElement|null>,every=3200,query='(max-width: 760px)'){
 useEffect(()=>{
  const track=ref.current;if(!track||reduceMotion())return;
  const media=matchMedia(query);let visible=false,stopped=false;
  const step=()=>{
   if(stopped||!visible||!media.matches||document.hidden)return;
   const cards=[...track.children] as HTMLElement[];if(cards.length<2)return;
   const pad=parseFloat(getComputedStyle(track).scrollPaddingLeft)||0,left=track.scrollLeft;
   let current=0,best=Infinity;cards.forEach((card,i)=>{const d=Math.abs(card.offsetLeft-pad-left);if(d<best){best=d;current=i;}});
   const atEnd=left>=track.scrollWidth-track.clientWidth-2;const next=atEnd||current+1>=cards.length?0:current+1;
   track.scrollTo({left:cards[next].offsetLeft-pad,behavior:'smooth'});
  };
  const stop=()=>{stopped=true;};
  const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);},{threshold:.6});observer.observe(track);
  const events=['pointerdown','touchstart','wheel','focusin','mouseenter','keydown'] as const;
  for(const name of events)track.addEventListener(name,stop,{passive:true});
  const timer=window.setInterval(step,every);
  return()=>{clearInterval(timer);observer.disconnect();for(const name of events)track.removeEventListener(name,stop);};
 },[ref,every,query]);
}

/** v26: every other section heading on the page rises in once as it scrolls into view (the two v15 headings keep
 *  their word-by-word blur). Set by script only, so without JavaScript, and under "reduce motion", headings just show. */
export function useHeadingReveal(root:RefObject<HTMLElement|null>){
 useEffect(()=>{
  const host=root.current;if(!host||reduceMotion()||typeof IntersectionObserver==='undefined')return;
  const heads=[...host.querySelectorAll<HTMLElement>('section h2')].filter(h=>!h.querySelector('.mo-word')&&!h.closest('#journey'));
  const below=heads.filter(h=>h.getBoundingClientRect().top>innerHeight*.92);
  below.forEach(h=>{h.dataset.reveal='out';});
  const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){(e.target as HTMLElement).dataset.reveal='in';observer.unobserve(e.target);}},{rootMargin:'0px 0px -10% 0px'});
  below.forEach(h=>observer.observe(h));
  return()=>observer.disconnect();
 },[root]);
}

