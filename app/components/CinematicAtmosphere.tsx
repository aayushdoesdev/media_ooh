'use client';

import { useEffect, useId, useRef } from 'react';
import '../cinematic-atmosphere.css';

export type CinematicAtmosphereProps = {
  chapter: 'ooh' | 'train' | 'street';
  /** Pass the actual media playback state, including visibility/buffering. */
  playing: boolean;
  reducedMotion: boolean;
};

// Source-space coordinates, agreed with the OOH environment artist. The clear
// sky is y10–65 and x0–950; the billboard starts around y80. These deliberately
// stay away from its face, the new skyline, and foreground geometry.
const BIRDS = [
  { phase: .42, period: 64, y: 29, size: .68, opacity: .48, seed: .4 },
  { phase: .60, period: 77, y: 47, size: .52, opacity: .38, seed: 2.8 },
  { phase: .74, period: 91, y: 35, size: .40, opacity: .29, seed: 5.1 },
] as const;

function pose(time: number, bird: typeof BIRDS[number]) {
  const phase = (bird.phase + time / bird.period) % 1;
  const fade = Math.min(1, phase / .07, (1 - phase) / .09);
  const x = 42 + phase * 830;
  const y = bird.y + Math.sin(time * .17 + bird.seed) * 3.1;
  const bank = Math.sin(time * .22 + bird.seed) * 4;
  // Mostly gliding, with a brief cluster of wingbeats. No synchronized flock.
  const gliding = (time + bird.seed * 2) % 11 < 8;
  const tip = gliding ? -.7 : -2.0 + Math.sin((time * 1.35 + bird.seed) * Math.PI * 2) * 1.8;
  const middle = tip * .28 - .25;
  return {
    transform: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${bank.toFixed(2)}) scale(${bird.size})`,
    opacity: (bird.opacity * Math.max(0, fade)).toFixed(3),
    wings: `M-4.7 ${tip.toFixed(2)} Q-2.8 ${middle.toFixed(2)} 0 0 Q2.7 ${middle.toFixed(2)} 4.7 ${(tip + .2).toFixed(2)}`,
  };
}

export default function CinematicAtmosphere({ chapter, playing, reducedMotion }: CinematicAtmosphereProps) {
  const clipId = useId();
  const sky = useRef<SVGSVGElement>(null);
  const groups = useRef<Array<SVGGElement | null>>([]);
  const wings = useRef<Array<SVGPathElement | null>>([]);
  const elapsed = useRef(0);

  useEffect(() => {
    if (chapter !== 'ooh' || reducedMotion) return;
    let request = 0;
    let previous: number | null = null;
    let lastPaint = 0;

    const paint = () => {
      BIRDS.forEach((bird, index) => {
        const next = pose(elapsed.current, bird);
        groups.current[index]?.setAttribute('transform', next.transform);
        groups.current[index]?.setAttribute('opacity', next.opacity);
        wings.current[index]?.setAttribute('d', next.wings);
      });
      sky.current?.setAttribute('data-ready', 'true');
    };
    const tick = (now: number) => {
      if (previous !== null) elapsed.current += Math.min(.1, Math.max(0, (now - previous) / 1000));
      previous = now;
      if (now - lastPaint >= 32) { paint(); lastPaint = now; }
      request = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(request);
      previous = null;
      // Preserve time across pauses, buffering and tab changes. In particular,
      // do not use currentTime: the six-second media loop must not reset birds.
      paint();
      if (playing && !document.hidden) request = requestAnimationFrame(tick);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => { cancelAnimationFrame(request); document.removeEventListener('visibilitychange', sync); };
  }, [chapter, playing, reducedMotion]);

  if (chapter !== 'ooh' || reducedMotion) return null;

  return <svg ref={sky} className="ca-atmosphere" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs><clipPath id={clipId}><rect x="8" y="10" width="942" height="55" /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      {BIRDS.map((bird, index) => {
        const initial = pose(0, bird);
        return <g key={index} ref={node => { groups.current[index] = node; }} transform={initial.transform} opacity={initial.opacity} className="ca-bird">
          <path ref={node => { wings.current[index] = node; }} d={initial.wings} />
          <path className="ca-bird-body" d="M-.7 .05 L.9 .35" />
        </g>;
      })}
    </g>
  </svg>;
}
