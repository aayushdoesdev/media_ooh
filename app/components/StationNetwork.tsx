'use client';
import {useEffect,useState,type CSSProperties} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {primaryLine,RAIL_LINES,RAIL_LINE_NAME,type RailLine,type StationSummary} from '../lib/stations';

// Station badges, grouped by line. Every count is a count of media listed in the marketplace
// at or outside that station. A station marked "Enquire" has no listing online yet. The badge
// is AD Media's own design: it is not a railway sign and shows no live train information.
export type StationOverview={stations:StationSummary[];totals:{media:number;static:number;digital:number;stationMedia:number;stationsWithMedia:number;station?:number;transit:number;activation:number;street:number;photosAwaited?:number;rated?:number;photographed?:number}};
// Colours only tell the lines apart on this page; every badge also names its line in words.
export const LINE_COLOR:Record<RailLine,string>={western:'#1f6fb2',central:'#b4442b',harbour:'#0b7f6f','trans-harbour':'#7b55b0',port:'#9a6a05'};

export function useStationOverview(){
 const [data,setData]=useState<StationOverview|null>(null),[error,setError]=useState(false);
 useEffect(()=>{const controller=new AbortController();fetch('/api/marketplace/stations',{signal:controller.signal}).then(response=>{if(!response.ok)throw new Error('Unavailable');return response.json() as Promise<StationOverview>;}).then(setData).catch(cause=>{if(cause.name!=='AbortError')setError(true);});return()=>controller.abort();},[]);
 return {data,error};
}
// v26: what a folded line holds, e.g. "18 stations · 64 media" (listed media only; "Enquire" stations add to the station count).
const lineCount=(list:StationSummary[])=>{const media=list.reduce((sum,station)=>sum+station.media,0);return `${list.length} ${list.length===1?'station':'stations'}${media?` · ${media} media`:''}`;};
const countLabel=(station:StationSummary)=>station.digital===station.media?`${station.media} ${station.media===1?'screen':'screens'}`:`${station.media} media`;
/** Asks the brief form to note this station, so the visitor does not have to type it again. */
const prefill=(areas:string)=>window.dispatchEvent(new CustomEvent('ad-brief-prefill',{detail:{areas,format:'station'}}));

export default function StationNetwork({overview,error}:{overview:StationOverview|null;error:boolean}){
 // v26: on larger screens the first line opens by itself; on phones every line starts folded (the list is long there).
 const [wide,setWide]=useState(false);useEffect(()=>{const frame=requestAnimationFrame(()=>setWide(matchMedia('(min-width: 901px)').matches));return()=>cancelAnimationFrame(frame);},[]);
 const stations=overview?.stations??[],listed=overview?.totals.stationMedia??0,withMedia=overview?.totals.stationsWithMedia??0;
 // "Screens" only when every listed station medium is a digital screen; otherwise the neutral word.
 const allDigital=stations.every(station=>station.digital===station.media),noun=allDigital?(listed===1?'screen is':'screens are'):(listed===1?'medium is':'media are');
 const groups=RAIL_LINES.map(line=>({line,stations:stations.filter(station=>primaryLine(station)===line)})).filter(group=>group.stations.length>0);
 const loose=stations.filter(station=>!primaryLine(station));
 const enquiryOnly=stations.some(station=>station.enquiryOnly);
 const badge=(station:StationSummary)=>{
  const lines=station.lines.map(line=>RAIL_LINE_NAME[line]).join(' and ');
  const stripes=<span className="ph-badge-stripes" aria-hidden="true">{(station.lines.length?station.lines:[null]).map((line,index)=><i key={index} style={{background:line?LINE_COLOR[line]:'#8a979b'}}/>)}</span>;
  const names=<span className="ph-badge-names"><strong>{station.name}</strong>{station.local&&<span lang="mr">{station.local}</span>}</span>;
  return station.enquiryOnly
   ?<a key={station.name} className="ph-badge is-enquiry" href="#contact" onClick={()=>prefill(`${station.name} station`)} aria-label={`${station.name}${lines?`, ${lines}`:''}. No listing online yet. Enquire about media at this station.`}>{stripes}{names}<span className="ph-badge-count">Enquire</span></a>
   :<a key={station.name} className="ph-badge" href={`/explore?station=${encodeURIComponent(station.name)}`} aria-label={`${station.name}${lines?`, ${lines}`:''}. ${countLabel(station)} listed. Open them in the marketplace.`}>{stripes}{names}<span className="ph-badge-count">{countLabel(station)}<ArrowUpRight size={14}/></span></a>;
 };
 return <section id="stations" className="ph-stations p-section tone-navy" aria-labelledby="stations-title">
  <div className="p-section-top"><div><span className="p-eyebrow"><i/> STATIONS AND TRAINS</span><h2 id="stations-title">The local network.<br/><em>Station by station.</em></h2></div>
   <p>{listed>0?`${listed} ${noun} listed at or outside ${withMedia} ${withMedia===1?'station':'stations'} today. Choose a station to open its media.`:'Media at and around suburban railway stations, station by station.'}</p></div>
  {overview&&stations.length>0?<div className="ph-lines">{groups.map((group,index)=><details className="ph-line" key={group.line} open={wide&&index===0} style={{'--line-color':LINE_COLOR[group.line]} as CSSProperties}>
    <summary><h3><i aria-hidden="true"/>{RAIL_LINE_NAME[group.line]}</h3><span className="ph-line-count">{lineCount(group.stations)}</span></summary><div className="ph-badges">{group.stations.map(badge)}</div>
   </details>)}{loose.length>0&&<details className="ph-line" style={{'--line-color':'#8a979b'} as CSSProperties}><summary><h3><i aria-hidden="true"/>Other stations</h3><span className="ph-line-count">{lineCount(loose)}</span></summary><div className="ph-badges">{loose.map(badge)}</div></details>}</div>
   :<div className="ph-stations-empty" role="status">{error?<>Station media could not be loaded just now. <a href="/explore">Open the marketplace</a> to search by station.</>:!overview?'Loading stations…':<>No station media is listed yet. <a href="#contact">Tell us the stations you have in mind.</a></>}</div>}
  <p className="ph-stations-note">Counts are media listed in the marketplace, grouped by the station in each listing’s address.{enquiryOnly?' “Enquire” marks a station with no listing online yet.':''} Line groups follow the public station list. Open a line to see its stations.</p>
  <div className="ph-train">
   <figure><img src="/brand/train.webp" alt="Advertising on a Mumbai local train, from AD Media’s portfolio" loading="lazy" width="900" height="600"/><figcaption>PORTFOLIO PHOTOGRAPH</figcaption></figure>
   <div><span className="p-eyebrow"><i/> TRAIN MEDIA</span><h3>Inside the coach.<br/>Along the line.</h3><p>{overview&&overview.totals.transit>0?`${overview.totals.transit} train media are listed: route maps, inside panels and exterior wraps on the Central, Western and Harbour lines, and LED screens inside Western line trains. Rates are from AD Media’s sheet.`:'Interior panels, in-coach branding and other train formats are planned with the team, by enquiry. Tell us the lines and the dates you have in mind.'}</p>
    {overview&&overview.totals.transit>0?<a className="p-text-link" href="/explore?type=transit">Explore train media<ArrowUpRight size={18}/></a>:<a className="p-text-link" href="#contact" onClick={()=>window.dispatchEvent(new CustomEvent('ad-brief-prefill',{detail:{format:'train'}}))}>Ask about train media<ArrowUpRight size={18}/></a>}
    <p className="ph-train-note">The photograph is past work from AD Media’s portfolio. It does not show current availability.</p></div>
  </div>
 </section>;
}
