import type { Metadata } from 'next';
import Landing from './components/Landing';
import { heroOpening, type HeroOpening } from './lib/hero';

// v39: the opening (film, uploaded video or none) is the administrator's choice, read on each request so a change in
// Network admin shows at once; if it cannot be read, the film plays.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  // v26: plain words buyers search for (formats and city); v35: campaigns are the main business, so the title leads with
  // planning one; AD Media's own name comes first.
  title: 'AD Media OOH | Plan an Outdoor Campaign in Mumbai: Hoardings, Screens, Stations',
  description: 'Plan a campaign across Mumbai and MMR from AD Media’s real listings: hoardings, digital screens, station and local train media, with photos and sheet rates. Or book by location, or a moment on a screen. AD Media confirms availability and the price.',
  // v37: the shared picture is the home page's own hero, settled: AD Media's logo, the campaign bar and the preview
  // screen with the sample campaign on it (no 3D city since v37).
  openGraph: { images: [{ url: '/brand/admedia-og.jpg', width: 1200, height: 630, alt: 'AD Media OOH: “Book media. Instantly.”, a box asking what you are promoting and where, and a preview screen showing a sample campaign, “New homes in Thane West”.' }] },
};

export default async function Page() {
  let opening: HeroOpening = { mode: 'film', videoUrl: null };
  try { opening = await heroOpening(); } catch { /* no database (a static copy): the film */ }
  return <Landing opening={opening}/>;
}
