'use client';
// v25: "Area knowledge" on every listing: who passes, the published daily figures with their source and date,
// what is (and is not) known about visibility, and the crowd pullers nearby. Researched from public sources;
// nothing here is an AD Media measurement, and the card says so.
import { ExternalLink, MapPinned, Users } from 'lucide-react';
import data from '../../data/area-knowledge.json';
import { areaKeyFor, formatLabel, lightingLabel, sizeLabel, type AreaKnowledge, type PublicSite } from './model';
import { Trust } from './ui';

const knowledge = data as AreaKnowledge;
const researched = new Date(`${knowledge.researchedOn}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export default function AreaKnowledgeCard({ site }: { site: PublicSite }) {
  const key = areaKeyFor(site, knowledge);
  if (!key) return null;
  const place = knowledge.places[key];
  const facts = [formatLabel(site.format), site.width != null ? sizeLabel(site) : null, site.lighting ? lightingLabel(site.lighting) : null].filter(Boolean).join(' · ');
  return <section className="mk-section mk-area" aria-labelledby="mk-area">
    <h2 id="mk-area">Area knowledge</h2>
    <p className="mk-area-lead"><strong>{place.name}.</strong> {place.profile}</p>
    <dl className="mk-area-grid">
      <div><dt><Users size={15} aria-hidden="true"/>Audience (TG)</dt><dd>{place.audience}</dd></div>
      <div><dt>Daily traffic</dt><dd>{place.traffic.length ? <ul className="mk-area-figures">{place.traffic.map(figure => {
        const source = knowledge.sources[figure.source];
        return <li key={`${figure.source}-${figure.value}`}><strong>{figure.value}</strong> <span>{figure.what}{figure.scope === 'corridor' ? ' (wider road or line, not this exact spot)' : ''}.</span>{' '}
          <cite>{source.url ? <a href={source.url} target="_blank" rel="noreferrer">{source.publisher}{source.date ? `, ${source.date}` : ''}<ExternalLink size={12} aria-hidden="true"/></a> : `${source.publisher}${source.date ? `, ${source.date}` : ''}`}</cite></li>;
      })}</ul> : <span>No published daily figure found for this spot. A count would have to come from AD Media or a traffic survey.</span>}</dd></div>
      <div><dt>Daily visibility</dt><dd>Not measured yet. {facts}. Ask the team for any count or audit for this site. The 3D tour’s estimates below are planning aids only.</dd></div>
      <div><dt><MapPinned size={15} aria-hidden="true"/>Crowd pullers nearby</dt><dd>{place.crowd.length ? <ul className="mk-area-chips">{place.crowd.map(name => <li key={name}>{name}</li>)}</ul> : <span>No major crowd puller documented right here; the station itself is the draw.</span>}</dd></div>
    </dl>
    <p className="mk-fineprint"><Trust kind="review">Public sources</Trust> Researched on {researched}. Figures use each source’s own definition (passengers boarding, station footfall or vehicles) and date; check distances on the map. Not AD Media measurements.</p>
  </section>;
}
