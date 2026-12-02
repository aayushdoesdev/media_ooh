'use client';
// v36 (owner, 1 Dec 2026: "minimalist, to the point"; docs/v36-brief.md): AD Media's client logos as one calm row
// instead of v35's two-row white slab. Each logo sits on a light tile of one size, as AD Media publishes it (the files
// are the official logos on their own white ground; a tile crops only that white margin, never the artwork).
// The row drifts slowly sideways: a second, hidden copy of the list follows the first, so the loop has no seam. It
// moves only while it is on screen (site/Glyphs.tsx `watch`), stops while a pointer rests on it, and has a pause button
// (WCAG 2.2.2). With reduced motion it does not move at all: it is a row the visitor can scroll. Styles: app/instant.css,
// "Client logos".
import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { ClientLogo } from '../client-data';
import { watch } from './Glyphs';

export default function ClientMarquee({ logos, label }: { logos: readonly ClientLogo[]; label: string }) {
  const row = useRef<HTMLDivElement>(null), [paused, setPaused] = useState(false);
  useEffect(() => { const element = row.current; return element ? watch(element) : undefined; }, []);
  const list = (copy: boolean) => <ul className="in-logos-list" aria-hidden={copy ? 'true' : undefined}>
    {logos.map(logo => <li key={logo.name}><img src={logo.src} alt={copy ? '' : logo.name} width={logo.width} height={logo.height} loading="lazy" decoding="async"/></li>)}
  </ul>;
  return <div className="in-logos" data-paused={paused ? '' : undefined}>
    <div className="in-logos-head">
      <p>{label}</p>
      <button type="button" className="in-logos-pause" onClick={() => setPaused(value => !value)} aria-label={paused ? 'Play the logos' : 'Pause the logos'}>{paused ? <Play size={16} aria-hidden="true"/> : <Pause size={16} aria-hidden="true"/>}</button>
    </div>
    <div ref={row} className="in-logos-row" role="group" aria-label={label}>
      <div className="in-logos-track">{list(false)}{list(true)}</div>
    </div>
  </div>;
}
