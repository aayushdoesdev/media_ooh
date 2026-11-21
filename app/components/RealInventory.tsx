'use client';
import {useEffect,useState} from 'react';
import {ArrowUpRight,MapPin} from 'lucide-react';
import './real-inventory.css';
import {photoSet} from './responsive';
type Location={mediaCode:string;name:string;city:string;area:string|null;format:string;imageUrl:string|null;photos:{url:string;thumb?:string;caption:string}[]};
export default function RealInventory(){
 const [data,setData]=useState<{sites:Location[];total:number}|null>(null),[error,setError]=useState(false),[filter,setFilter]=useState('all');
 useEffect(()=>{const controller=new AbortController();fetch('/api/inventory/public',{signal:controller.signal}).then(response=>{if(!response.ok)throw new Error('Unavailable');return response.json() as Promise<{sites:Location[];total:number}>;}).then(setData).catch(e=>{if(e.name!=='AbortError')setError(true);});return()=>controller.abort();},[]);
 const visible=data?.sites.filter(site=>filter==='all'||site.format===filter)||[];
 return <section id="inventory" className="real-inventory p-section tone-white">
  <div className="ri-heading"><div><span className="p-eyebrow"><i/> FROM OUR REAL LOCATIONS</span><h2>The place is real.<br/><em>The possibility is yours.</em></h2></div><div><p>Explore the actual hoardings. See the surroundings. Find the right setting for your next big idea.</p><a className="p-text-link" href="/explore">{data?.total?`Explore all ${data.total} sites on the map`:'Explore the media map'}<ArrowUpRight size={19}/></a></div></div>
  <div className="ri-toolbar"><div role="group" aria-label="Featured location format">{[['all','All formats'],['static','Hoardings'],['digital','Digital screens']].map(([value,label])=><button key={value} onClick={()=>setFilter(value)} aria-pressed={filter===value}>{label}</button>)}</div><span>SELECTED LOCATIONS / SOURCE PHOTOGRAPHY</span></div>
  {data&&visible.length>0?<div className="ri-grid">{visible.map((site,index)=><a className="ri-card" key={site.mediaCode} href={`/explore/${encodeURIComponent(site.mediaCode)}`}><div className="ri-image">{(site.photos[0]?.url||site.imageUrl)?<img {...photoSet(site.photos[0]?.url||site.imageUrl)} sizes="(max-width: 700px) 64vw, 400px" src={site.photos[0]?.url||site.imageUrl||''} alt={site.photos[0]?.caption||site.name} loading="lazy" decoding="async" width="1200" height="900"/>:<span>Site photograph awaiting confirmation</span>}<span className="ri-number">0{index+1}</span><span className="ri-open"><ArrowUpRight size={22}/><span className="ri-sr">View location</span></span><span className="ri-format">{site.format==='digital'?'Digital outdoor':'Outdoor hoarding'}</span></div><div className="ri-card-copy"><span><MapPin size={13}/>{site.city}</span><h3>{site.area||site.name}</h3><p>{site.name}</p><small>{site.mediaCode}</small></div></a>)}</div>:<div className="ri-empty" role="status">{error?'Location previews are temporarily unavailable. Open the media map to try again.':!data?'Loading real locations…':data.sites.length===0?'The supplied inventory is being prepared. Listed sites will appear here and on the media map.':'No featured locations in this format.'}</div>}
  <p className="ri-note">Photographs from AD Media’s supplied catalogues. Displayed campaigns show the photographed site; availability and current creative are confirmed separately.</p>
 </section>;
}
