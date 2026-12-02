'use client';
// v30: one of the public site's inner pages, in the dark shell (see SiteChrome.tsx). Nothing here is invented: no case
// studies, team or company facts are shown until AD Media supplies them.
import { ArrowUpRight } from 'lucide-react';
import Studio from '../Studio';
import { ROUTES, exploreMap } from '../../lib/routes';
import Next from './Next';
import { SitePage } from './SiteChrome';

// ---------------------------------------------------------------------------------------------------------------
// Try your ad: the campaign studio
// ---------------------------------------------------------------------------------------------------------------
export default function StudioPage() {
  return <SitePage active="studio" className="nx-inner">
    <div className="p-site nx-legacy"><Studio as="h1"/></div>
    <Next title={<>Now try it<br/>on a real site.</>} text="Every roadside listing opens with its own photographs and a 3D view of that location. Add your artwork there to see it on the site itself.">
      <a className="nx-button" href={ROUTES.explore}>Explore media<ArrowUpRight size={18} aria-hidden="true"/></a><a className="nx-button nx-button-ghost" href={exploreMap()}>Open the map</a>
    </Next>
  </SitePage>;
}
