'use client';
// v30: one of the public site's inner pages, in the dark shell (see SiteChrome.tsx). Nothing here is invented: no case
// studies, team or company facts are shown until AD Media supplies them.
import { ArrowUpRight } from 'lucide-react';
import StationNetwork, { useStationOverview } from '../StationNetwork';
import { briefHref, exploreType } from '../../lib/routes';
import Next from './Next';
import { SitePage } from './SiteChrome';

// ---------------------------------------------------------------------------------------------------------------
// Stations and trains
// ---------------------------------------------------------------------------------------------------------------
export default function StationsPage() {
  const { data: overview, error } = useStationOverview();
  return <SitePage active="stations" className="nx-inner">
    <div className="p-site nx-legacy"><StationNetwork overview={overview} error={error} as="h1"/></div>
    <Next title={<>A station in mind<br/>that is not listed?</>} text="Tell us the stations, the lines and your dates. The team replies with what is available there.">
      <a className="nx-button" href={briefHref({ format: 'station' })}>Share a brief<ArrowUpRight size={18} aria-hidden="true"/></a><a className="nx-button nx-button-ghost" href={exploreType('station')}>All station media</a>
    </Next>
  </SitePage>;
}
