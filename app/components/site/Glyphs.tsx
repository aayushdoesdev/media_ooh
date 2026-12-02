'use client';
// v36: the page's glyph motif (owner, 1 Dec 2026: "Poora design polish"; docs/v36-brief.md section 3). A few amber
// characters drift slowly up a section, in the spirit of the reference's glyph particles (# ; 7 & D). Decoration only:
// hidden from assistive technology, no pointer events, absolutely placed (no layout shift), CSS transforms and opacity
// only. They keep to where a section has no text: on larger screens two in three in the band of padding above the
// section's kicker (right half; a short drift that stays inside the band at every width) and one in three in the side
// gutters; on phones the side gutters only. A field runs only while its section is near the screen (one shared
// IntersectionObserver sets data-run), and with reduced motion it is not shown at all (instant.css). Positions come from
// a seeded generator, so the server and the browser draw the same.
import { useEffect, useRef, type CSSProperties } from 'react';

const CHARS = '#;7&D+*/01[]AM:';
/** A small deterministic generator (mulberry32), so every render of a field is the same. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => { state = (state + 0x6D2B79F5) >>> 0; let t = state; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

let watcher: IntersectionObserver | null = null;
/** One observer for every field on the page: a field runs while any part of its section is within 100 px of the screen.
 *  The client logos' row (ClientMarquee.tsx) moves only while it is on screen in the same way. */
export function watch(element: HTMLElement) {
  if (typeof IntersectionObserver === 'undefined') { element.setAttribute('data-run', ''); return () => {}; }
  watcher ??= new IntersectionObserver(entries => { for (const entry of entries) entry.target.toggleAttribute('data-run', entry.isIntersecting); }, { rootMargin: '100px 0px' });
  watcher.observe(element);
  return () => watcher?.unobserve(element);
}

export default function Glyphs({ seed, count = 8 }: {
  /** Different sections get different characters and places. */
  seed: number;
  /** How many characters (phones show the first five, instant.css). */
  count?: number;
}) {
  const field = useRef<HTMLDivElement>(null);
  useEffect(() => { const element = field.current; return element ? watch(element) : undefined; }, []);
  const random = seeded(seed * 9973 + 17), glyphs = [];
  for (let index = 0; index < count; index++) {
    // Larger screens: two in three in the top band (right half), one in three in a side gutter.
    const band = index % 3 !== 2, left = random() < 0.5;
    const x = band ? 52 + random() * 45 : left ? 0.4 + random() * 2 : 97 + random() * 2;
    // In the band: 24 px from the top, up to the kicker less the glyph and its drift (instant.css --in-sec-y).
    const y = band ? `calc(24px + ${random().toFixed(3)} * max(0px, var(--in-sec-y) - 64px - var(--s)))` : `${(8 + random() * 80).toFixed(2)}%`;
    // Phones: the side gutters only.
    const phoneLeft = index % 2 === 0;
    glyphs.push({
      band,
      char: CHARS[Math.floor(random() * CHARS.length)],
      style: {
        '--x': `${x.toFixed(2)}%`, '--y': y,
        '--xm': phoneLeft ? `${(0.5 + random() * 1.5).toFixed(2)}%` : `${(96 + random() * 2).toFixed(2)}%`, '--ym': `${(6 + random() * 84).toFixed(2)}%`,
        '--s': `${Math.round(14 + random() * 12)}px`, '--o': (0.3 + random() * 0.3).toFixed(2),
        '--d': `${(15 + random() * 13).toFixed(1)}s`, '--t': `${(-random() * 26).toFixed(1)}s`,
        '--dx': `${Math.round(-16 + random() * 32)}px`, '--dxm': `${Math.round(-4 + random() * 8)}px`,
      } as CSSProperties,
    });
  }
  return <div ref={field} className="in-glyphs" aria-hidden="true">{glyphs.map((glyph, index) => <span key={index} data-band={glyph.band ? '' : undefined} style={glyph.style}>{glyph.char}</span>)}</div>;
}
