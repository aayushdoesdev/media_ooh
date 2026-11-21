"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { visuals, visualCategories, type VisualCategory } from "./visual-data";
import "../visual-gallery.css";

export function VisualGallery() {
  const [category, setCategory] = useState<VisualCategory | "All">("All");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(6);
  const [activeNumber, setActiveNumber] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return visuals.filter((item) => (category === "All" || category === item.category) &&
      (!search || `${item.location} ${item.title} ${item.category}`.toLocaleLowerCase().includes(search)));
  }, [category, query]);
  const activeIndex = filtered.findIndex((item) => item.number === activeNumber);
  const active = activeIndex >= 0 ? filtered[activeIndex] : null;
  const modalOpen = active !== null;
  const closeModal = useCallback(() => {
    setActiveNumber(null);
    requestAnimationFrame(() => returnFocusRef.current?.focus());
  }, []);
  const move = useCallback((direction: number) => {
    if (!filtered.length) return;
    setActiveNumber((current) => {
      const index = filtered.findIndex((item) => item.number === current);
      return filtered[(index + direction + filtered.length) % filtered.length].number;
    });
  }, [filtered]);

  useEffect(() => {
    if (!modalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { document.body.style.overflow = previousOverflow; };
  }, [modalOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); closeModal(); return; }
      const target = event.target as HTMLElement | null;
      const editing = target?.matches("input, textarea, select, [contenteditable='true']");
      if (!editing && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
        event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1);
      }
      if (event.key === "Tab") {
        const elements = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), input:not([disabled]), [tabindex='0']"
        ) || []);
        const first = elements[0]; const last = elements[elements.length - 1];
        if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalOpen, closeModal, move]);

  const reset = () => { setCategory("All"); setQuery(""); setLimit(6); };

  return <section className="vg-section" id="gallery" aria-labelledby="vg-heading">
    <div className="vg-heading-row">
      <div className="vg-heading-copy">
        <p className="vg-eyebrow"><span /> THE CITY IS YOUR CANVAS</p>
        <h2 id="vg-heading">Explore the<br /><span>possibilities.</span></h2>
      </div>
      <div className="vg-intro">
        <span className="vg-edition">MUMBAI + MMR <span> / </span> VISUAL COLLECTION</span>
        <p>60 location-inspired visual concepts. For creative exploration; not verified inventory.</p>
        <span className="vg-intro-note">AI-generated imagery · Imagine your next campaign</span>
      </div>
    </div>

    <div className="vg-toolbar">
      <div className="vg-filters" role="group" aria-label="Filter visual concepts">
        {(["All", ...visualCategories] as const).map((value) => <button key={value}
          type="button" aria-pressed={category === value}
          className={category === value ? "vg-filter vg-filter-active" : "vg-filter"}
          onClick={() => { setCategory(value); setLimit(6); }}>
          {value}<span>{value === "All" ? visuals.length : visuals.filter((item) => item.category === value).length}</span>
        </button>)}
      </div>
      <label className="vg-search">
        <Search size={17} aria-hidden="true" />
        <span className="vg-sr-only">Search locations or visual concepts</span>
        <input type="search" value={query} placeholder="Find a location…"
          onChange={(event) => { setQuery(event.target.value); setLimit(6); }} />
      </label>
    </div>
    <div className="vg-result-row" aria-live="polite"><span>{String(filtered.length).padStart(2, "0")} VISUAL CONCEPTS</span><span>EXPLORE A DIFFERENT PERSPECTIVE <ArrowDown size={12} aria-hidden="true" /></span></div>

    {filtered.length ? <div className="vg-grid">
      {filtered.slice(0, limit).map((item) => <button className="vg-card" key={item.number} type="button"
        onClick={(event) => { returnFocusRef.current = event.currentTarget; setActiveNumber(item.number); }}
        aria-label={`Explore ${item.title}, AI-generated visual concept`}>
        <div className="vg-card-image">
          <img src={item.thumb} alt={`${item.title} — AI-generated ${item.category.toLowerCase()} concept`}
            width={item.width} height={item.height} loading="lazy" decoding="async" />
          <span className="vg-concept-badge">AI CONCEPT</span>
          <span className="vg-card-open"><ArrowUpRight size={20} aria-hidden="true" /></span>
          <span className="vg-image-number">{String(item.number).padStart(2, "0")}</span>
        </div>
        <div className="vg-card-caption"><h3>{item.location}</h3><span>{item.category}</span></div>
      </button>)}
    </div> : <div className="vg-empty">
      <Search size={30} aria-hidden="true" /><h3>A different direction?</h3>
      <p>No concepts match this search. Try another location or explore the full collection.</p>
      <button type="button" onClick={reset}>Reset filters <ArrowUpRight size={17} aria-hidden="true" /></button>
    </div>}

    {filtered.length > limit && <div className="vg-load-row"><span>{limit} of {filtered.length} concepts</span>
      <button className="vg-load" type="button" onClick={() => setLimit((value) => value + 6)}>More perspectives <ArrowDown size={17} aria-hidden="true" /></button>
      <span className="vg-load-line" /></div>}

    {active && createPortal(<div className="vg-modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
      <div className="vg-modal" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="vg-modal-title" aria-describedby="vg-modal-notice">
        <div className="vg-modal-top"><span>THE VISUAL COLLECTION <i /> {String(activeIndex + 1).padStart(2, "0")} / {String(filtered.length).padStart(2, "0")}</span>
          <button type="button" ref={closeRef} className="vg-modal-close" onClick={closeModal} aria-label="Close visual concept"><X size={23} /></button></div>
        <div className="vg-modal-image"><img src={active.src} alt={`${active.title} — AI-generated visual concept, not a photograph of verified inventory`} width={active.width} height={active.height} />
          <span className="vg-concept-badge">AI-GENERATED CONCEPT</span>
          {filtered.length > 1 && <div className="vg-modal-nav"><button type="button" onClick={() => move(-1)} aria-label="Previous visual concept"><ChevronLeft size={25} /></button><button type="button" onClick={() => move(1)} aria-label="Next visual concept"><ChevronRight size={25} /></button></div>}
        </div>
        <div className="vg-modal-bottom"><div className="vg-modal-copy"><p>{active.category} <span> / </span> {active.location}</p><h3 id="vg-modal-title">{active.title}</h3>
          <p id="vg-modal-notice" className="vg-modal-notice">An AI-generated, location-inspired visual. Layout and placements are illustrative; availability and ownership are not verified.</p></div>
          <a className="vg-inventory-link" href="/workspace?tab=locations">Check listed inventory <ArrowUpRight size={18} aria-hidden="true" /></a></div>
      </div>
    </div>, document.body)}
  </section>;
}

export default VisualGallery;
