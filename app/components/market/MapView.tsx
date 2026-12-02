'use client';
// The marketplace map.
//
// Default engine: MapLibre GL JS with an open vector style (OpenStreetMap data), which needs no key.
// When the administrator has saved a Google Maps browser key, Google Maps is used instead, and the
// open map remains the automatic fallback if Google fails to load or rejects the key.
//
// Pins are the coordinates supplied in the inventory. Sites that share a pin show as one marker.
import { useEffect, useMemo, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Map as LibreMap, Marker as LibreMarker, StyleSpecification } from 'maplibre-gl';
import { formatLabel, groupByPin, titleOf, type MarketConfig, type PinGroup, type PublicSite } from './model';

// The view never leaves the metropolitan region the inventory covers.
const REGION: [[number, number], [number, number]] = [[72.2, 18.5], [73.8, 20.2]];
const CENTRE: [number, number] = [72.99, 19.13];
const RASTER_FALLBACK: StyleSpecification = {
  version: 8,
  sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors' } },
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#0c0c0c' } }, { id: 'osm', type: 'raster', source: 'osm' }],
};

type Engine = 'google' | 'open';
type Props = {
  sites: PublicSite[]; config: MarketConfig | null; selectedKey: string | null; highlightId?: string | null;
  onSelect: (group: PinGroup | null) => void; cooperative?: boolean; focus?: { lat: number; lng: number } | null; className?: string;
  /** False while the map is hidden (the list view on a phone); the view is fitted when it becomes true. */
  active?: boolean;
};

function pinElement(group: PinGroup): HTMLButtonElement {
  const button = document.createElement('button');
  const digital = group.sites.every(site => site.format === 'digital'), mixed = !digital && group.sites.some(site => site.format === 'digital');
  button.type = 'button';
  button.className = `mk-pin${digital ? ' is-digital' : mixed ? ' is-mixed' : ''}${group.review ? ' is-review' : ''}${group.sites.length > 1 ? ' is-multi' : ''}`;
  button.dataset.key = group.key;
  const first = group.sites[0];
  button.setAttribute('aria-label', group.sites.length > 1 ? `${group.sites.length} media at ${titleOf(first)}` : `${titleOf(first)}, ${formatLabel(first.format)}${first.mediaCode ? `, ${first.mediaCode}` : ''}`);
  const inner = document.createElement('span');
  inner.textContent = group.sites.length > 1 ? String(group.sites.length) : '';
  button.appendChild(inner);
  return button;
}

// --- Google Maps (only when a key is configured) ---------------------------
type GoogleNamespace = { maps: Record<string, any> & { importLibrary?: (name: string) => Promise<any> } };
let googlePromise: Promise<GoogleNamespace> | null = null;
function loadGoogle(key: string): Promise<GoogleNamespace> {
  googlePromise ??= new Promise<GoogleNamespace>((resolve, reject) => {
    const scope = window as unknown as Record<string, unknown>;
    const fail = (reason: string) => { googlePromise = null; reject(new Error(reason)); };
    scope.__adMediaGoogleReady = () => resolve(scope.google as GoogleNamespace);
    scope.gm_authFailure = () => fail('Google Maps rejected the API key'); // documented global auth-failure hook
    const script = document.createElement('script');
    const query = new URLSearchParams({ key, v: 'weekly', loading: 'async', libraries: 'marker,streetView', language: 'en', region: 'IN', callback: '__adMediaGoogleReady', auth_referrer_policy: 'origin' });
    script.src = `https://maps.googleapis.com/maps/api/js?${query}`;
    script.async = true; script.onerror = () => fail('Google Maps could not be loaded');
    document.head.appendChild(script);
    setTimeout(() => { if (!scope.google) fail('Google Maps timed out'); }, 12000);
  });
  return googlePromise;
}
export function googleMaps(key: string) { return loadGoogle(key); }

export default function MapView({ sites, config, selectedKey, highlightId, onSelect, cooperative = false, focus = null, className = '', active = true }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const groups = useMemo(() => groupByPin(sites), [sites]);
  const googleKey = config?.map.googleMapsKey ?? null;
  // The parent renders the map only after the configuration has loaded, so the engine is known up front.
  const [engine, setEngine] = useState<Engine>(googleKey ? 'google' : 'open');
  const [notice, setNotice] = useState(''), [readyTick, setReadyTick] = useState(0);
  const select = useRef(onSelect); select.current = onSelect;
  const api = useRef<{ setGroups: (groups: PinGroup[], fit: boolean) => void; mark: (selected: string | null, highlight: string | null) => void; flyTo: (lat: number, lng: number) => void; destroy: () => void } | null>(null);
  const fitted = useRef('');

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const container: HTMLDivElement = element;
    let cancelled = false;
    const markers = new Map<string, { element: HTMLButtonElement; remove: () => void }>();
    const handle = (group: PinGroup) => (event: Event) => { event.stopPropagation(); select.current(group); };

    async function open() {
      const maplibre = (await import('maplibre-gl')).default;
      if (cancelled) return;
      const map: LibreMap = new maplibre.Map({
        container, style: config?.map.styleUrl || RASTER_FALLBACK, center: CENTRE, zoom: 9.4, minZoom: 8, maxZoom: 18, maxBounds: REGION,
        attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, cooperativeGestures: cooperative,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
      // If the vector style cannot be reached, fall back to plain OpenStreetMap tiles; pins always show.
      let styled = false, fellBack = false;
      const fallback = () => { if (styled || fellBack || cancelled) return; fellBack = true; map.setStyle(RASTER_FALLBACK); setNotice('The detailed map style could not be loaded. Showing a basic map.'); };
      map.once('style.load', () => { styled = true; });
      map.on('error', event => { if (!styled && /style|Failed to fetch|NetworkError|AJAXError/i.test(String(event.error?.message ?? ''))) fallback(); });
      const timer = setTimeout(fallback, 8000);
      map.on('click', () => select.current(null));
      const libreMarkers: LibreMarker[] = [];
      api.current = {
        setGroups(next, fit) {
          libreMarkers.splice(0).forEach(marker => marker.remove()); markers.clear();
          for (const group of next) {
            const element = pinElement(group);
            element.addEventListener('click', handle(group));
            const marker = new maplibre.Marker({ element, anchor: 'center' }).setLngLat([group.lng, group.lat]).addTo(map);
            libreMarkers.push(marker); markers.set(group.key, { element, remove: () => marker.remove() });
          }
          if (fit && next.length) {
            const bounds = new maplibre.LngLatBounds();
            next.forEach(group => bounds.extend([group.lng, group.lat]));
            map.fitBounds(bounds, { padding: { top: 120, bottom: 150, left: 50, right: 60 }, maxZoom: 14.5, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700 });
          }
        },
        mark(selected, highlight) { markers.forEach((marker, key) => { marker.element.classList.toggle('is-selected', key === selected); marker.element.classList.toggle('is-highlight', key === highlight); }); },
        flyTo(lat, lng) { map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 14.5), duration: 600 }); },
        destroy() { clearTimeout(timer); map.remove(); },
      };
    }

    async function google() {
      const g = await loadGoogle(googleKey!);
      const [{ Map: GoogleMap }, { AdvancedMarkerElement }, { LatLngBounds }] = await Promise.all([g.maps.importLibrary!('maps'), g.maps.importLibrary!('marker'), g.maps.importLibrary!('core')]);
      if (cancelled) return;
      const map = new GoogleMap(container, {
        center: { lat: CENTRE[1], lng: CENTRE[0] }, zoom: 10, minZoom: 8, maxZoom: 20, mapId: config?.map.googleMapId || 'DEMO_MAP_ID',
        restriction: { latLngBounds: { west: REGION[0][0], south: REGION[0][1], east: REGION[1][0], north: REGION[1][1] }, strictBounds: false },
        gestureHandling: cooperative ? 'cooperative' : 'greedy', streetViewControl: false, mapTypeControl: false, fullscreenControl: false, clickableIcons: false,
        // v30: the site is dark, so ask Google for its own dark colour scheme (an official map option; a map ID with
        // cloud styling can override it). Not exercised in development here: no Google key is configured.
        colorScheme: 'DARK',
      });
      map.addListener('click', () => select.current(null));
      const googleMarkers: any[] = [];
      api.current = {
        setGroups(next, fit) {
          googleMarkers.splice(0).forEach(marker => { marker.map = null; }); markers.clear();
          const bounds = new LatLngBounds();
          for (const group of next) {
            const element = pinElement(group);
            element.addEventListener('click', handle(group));
            const marker = new AdvancedMarkerElement({ map, position: { lat: group.lat, lng: group.lng }, content: element, gmpClickable: true, title: element.getAttribute('aria-label') ?? '' });
            googleMarkers.push(marker); markers.set(group.key, { element, remove: () => { marker.map = null; } });
            bounds.extend({ lat: group.lat, lng: group.lng });
          }
          if (fit && next.length) { map.fitBounds(bounds, { top: 120, bottom: 150, left: 50, right: 60 }); if (next.length === 1) map.setZoom(15); }
        },
        mark(selected, highlight) { markers.forEach((marker, key) => { marker.element.classList.toggle('is-selected', key === selected); marker.element.classList.toggle('is-highlight', key === highlight); }); },
        flyTo(lat, lng) { map.panTo({ lat, lng }); if ((map.getZoom() ?? 0) < 15) map.setZoom(15); },
        destroy() { googleMarkers.forEach(marker => { marker.map = null; }); container.replaceChildren(); },
      };
    }

    const ready = () => { if (cancelled) return; fitted.current = ''; setReadyTick(value => value + 1); };
    (engine === 'google' ? google() : open()).then(ready).catch(() => {
      if (cancelled) return;
      if (engine === 'google') { setNotice('Google Maps could not be loaded. Showing the open map instead.'); setEngine('open'); }
      else setNotice('The map could not be loaded on this device. Use the list, or open a site in Google Maps.');
    });
    return () => { cancelled = true; api.current?.destroy(); api.current = null; };
    // The map is rebuilt only when the engine or its configuration changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, googleKey, config?.map.styleUrl, config?.map.googleMapId, cooperative]);

  // Refit the view only when the set of pins changes, not when a pin is merely selected.
  useEffect(() => {
    if (!api.current) return;
    const signature = groups.map(group => `${group.key}:${group.sites.length}`).join('|');
    const shown = (host.current?.clientWidth ?? 0) > 0;
    api.current.setGroups(groups, signature !== fitted.current && !focus && shown);
    if (shown) fitted.current = signature;
  }, [groups, readyTick, focus, active]);
  const highlightKey = useMemo(() => groups.find(group => group.sites.some(site => site.id === highlightId))?.key ?? null, [groups, highlightId]);
  useEffect(() => { api.current?.mark(selectedKey, highlightKey); }, [selectedKey, highlightKey, groups, readyTick]);
  useEffect(() => { if (focus && api.current) api.current.flyTo(focus.lat, focus.lng); }, [focus, readyTick]);

  return <div className={`mk-map ${className}`}>
    <div ref={host} className="mk-map-canvas" role="application" aria-label="Map of media sites. Each marker is the map pin supplied in the inventory."/>
    {notice && <p className="mk-map-notice" role="status">{notice}</p>}
    {readyTick === 0 && !notice && <p className="mk-map-loading" aria-hidden="true">Loading map…</p>}
  </div>;
}
