// The four steps from brief to street, as things stand today, each saying who does it: you, on this website, or the
// team with you. (v26 wrote them; v12–v25 showed seven steps from AD Media's concept note, four of them planned.)
// A step links to a page only when that page really does it. v30: the About page shows them.
export type Who='now'|'team';
export const WHO:Record<Who,string>={now:'You, on this website',team:'Our team, with you'};
export const STEPS:Array<{title:string;text:string;who:Who;link?:{href:string;label:string}}>=[
 {title:'Pick the places',text:'Search the map by area, station, format and size. Every listed site opens with its photographs, its map pin and an illustrative 3D view.',who:'now',link:{href:'/explore',label:'Explore the map'}},
 {title:'Try your artwork',text:'Put your own poster or key visual on a hoarding, by day and lit up at night. Your file stays on your device.',who:'now',link:{href:'/try',label:'Try your ad'}},
 {title:'Send one enquiry',text:'Shortlist sites, choose your dates and send one enquiry with your brief. The team confirms availability, the rate and the terms.',who:'team',link:{href:'/plan',label:'Open your plan'}},
 {title:'Go live',text:'Once the campaign is confirmed, the team takes it forward with you to the dates you booked.',who:'team'},
];
