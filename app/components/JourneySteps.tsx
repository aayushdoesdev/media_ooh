import {ArrowUpRight} from 'lucide-react';

// v26: four steps as things stand today, each saying who does it: you, on this website, or the team with you.
// v12–v25 showed seven steps from AD Media's concept note, four of them partly or wholly planned; the roadmap
// (automatic recommendations, online payment, a launch dashboard, campaign reports) is no longer sold on the home page.
// A step links to a page only when that page really does it.
type Who='now'|'team';
const WHO:Record<Who,string>={now:'You, on this website',team:'Our team, with you'};
const STEPS:Array<{title:string;text:string;who:Who;link?:{href:string;label:string}}>=[
 {title:'Pick the places',text:'Search the map by area, station, format and size. Every listed site opens with its photographs, its map pin and an illustrative 3D view.',who:'now',link:{href:'/explore',label:'Explore the map'}},
 {title:'Try your artwork',text:'Put your own poster or key visual on a hoarding, by day and lit up at night. Your file stays on your device.',who:'now',link:{href:'#experience',label:'Try your ad'}},
 {title:'Send one enquiry',text:'Shortlist sites, choose your dates and send one enquiry with your brief. The team confirms availability, the rate and the terms.',who:'team',link:{href:'/plan',label:'Open your plan'}},
 {title:'Go live',text:'Once the campaign is confirmed, the team takes it forward with you to the dates you booked.',who:'team'},
];

export default function JourneySteps(){
 return <section id="how" className="ph-how p-section tone-white" aria-labelledby="how-title">
  <div className="p-section-top"><div><span className="p-eyebrow"><i/> HOW IT WORKS</span><h2 id="how-title">From brief<br/><em>to the street.</em></h2></div><p>Four steps. You take the first two here, today; the team takes the last two with you.</p></div>
  <ol className="ph-steps ph-steps-four">{STEPS.map((step,index)=><li key={step.title} className="ph-step" data-status={step.who}>
   <div className="ph-step-head"><span className="ph-step-number" aria-hidden="true">0{index+1}</span><span className="ph-status" data-status={step.who}><i aria-hidden="true"/>{WHO[step.who]}</span></div>
   <h3>{step.title}</h3><p>{step.text}</p>
   {step.link&&<a className="p-text-link" href={step.link.href}>{step.link.label}<ArrowUpRight size={16}/></a>}
  </li>)}</ol>
 </section>;
}
