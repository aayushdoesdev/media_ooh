'use client';
// v38 (owner: "Fully animated"): a figure that decodes as it comes on screen, in the spirit of the Instant OS boot: its
// digits run through random digits for a moment and settle on the true value, left to right. Letters, spaces and
// punctuation never change. Only once the value is known (a dash waits), once per figure. The true text is always in the
// page for assistive technology (the running digits are hidden from it), and with reduced motion nothing runs.
import { useEffect, useRef, useState } from 'react';

const RUN_MS = 450;

export default function Decode({ text }: { text: string }) {
  const box = useRef<HTMLSpanElement>(null), ran = useRef(false), [running, setRunning] = useState<string | null>(null);
  useEffect(() => {
    const element = box.current;
    if (!element || ran.current || !/\d/.test(text) || typeof IntersectionObserver === 'undefined') return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const run = () => {
      ran.current = true;
      const start = performance.now(), chars = [...text];
      const step = (now: number) => {
        const k = Math.min(1, (now - start) / RUN_MS), settled = Math.floor(k * chars.length * 1.15);
        if (k >= 1) { setRunning(null); return; }
        setRunning(chars.map((ch, i) => i < settled || !/\d/.test(ch) ? ch : String(Math.floor(Math.random() * 10))).join(''));
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); run(); } }, { threshold: .6 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(raf); setRunning(null); };
  }, [text]);
  return <span ref={box} className="in-decode"><span aria-hidden="true">{running ?? text}</span><span className="in-sr">{text}</span></span>;
}
