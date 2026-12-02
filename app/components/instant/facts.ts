// The place figures of "Book by Location" on the home page (v35; v34 also had "Did you know?" facts in the opening, which
// left with v37's shorter boot: it shows AD Media's own counts only). Every public figure is in
// app/data/area-knowledge.json with its publisher, date and link (researched 20 Nov 2026); tests/instant.test.mjs checks
// each one against that file. They are public estimates with their own definitions (passengers, footfall), not AD
// Media's measurements.
/** Stations with a public figure and AD Media listings: the short list under "Book by Location". */
export const PLACE_FACTS: ReadonlyArray<{ station: string; figure: string; what: string; source: string }> = [
  { station: 'Thane', figure: '6 lakh+', what: 'passengers a day', source: 'Swarajya, May 2026' },
  { station: 'CSMT', figure: '5.69 lakh', what: 'daily commuter footfall', source: 'Storyboard18, citing railway data, Aug 2024' },
  { station: 'Borivali', figure: '4,54,412', what: 'average daily footfall', source: 'Free Press Journal, May 2025' },
  { station: 'Kalyan', figure: '2 lakh+', what: 'average daily footfall', source: 'Storyboard18, citing railway data, Aug 2024' },
];

/** Where each figure above was published, for the Credits page. Copied from app/data/area-knowledge.json. */
export const FACT_SOURCES: ReadonlyArray<{ claim: string; publisher: string; date: string; href: string }> = [
  { claim: "Thane station: 6 lakh+ passengers a day", publisher: "Swarajya", date: "May 2026", href: "https://swarajyamag.com/amp/story/news-brief%2Funion-railways-ministry-clears-new-suburban-station-between-thane-and-mulund" },
  { claim: "Borivali station: 4,54,412 average daily footfall", publisher: "Free Press Journal", date: "May 2025", href: "https://www.freepressjournal.in/amp/mumbai/western-railway-proposes-access-control-system-at-12-major-stations-including-andheri-borivali-bandra-terminus" },
  { claim: "CSMT: 5.69 lakh daily commuter footfall; Kalyan: 2 lakh+ average daily footfall", publisher: "Storyboard18, citing railway data", date: "Aug 2024 data", href: "https://www.storyboard18.com/advertising/mumbais-railway-advertising-boom-%e2%82%b9219-crore-earned-in-five-years-exclusive-58068.htm" },
];
