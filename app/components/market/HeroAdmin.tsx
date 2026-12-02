'use client';

// v39: Network admin -> Home opening. Chooses what the home page opens with: the built-in illustrative film, one of the
// videos the administrator uploaded (MP4 or WebM, up to 40 MB; the last MAX_HERO_VIDEOS are kept), or no opening.
// Uploading adds a video and selects it here; nothing changes on the site until "Save and make live". Going back to
// the film or an earlier video is the same: select it and save. Saved in app_settings ("hero"); videos are in file
// storage and served from /api/hero/video/<id> (lib/hero.ts, api/admin/hero).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, CircleHelp, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { adminApi, adminError, type Notify } from './admin-shared';
import { uploadRequest } from '../../lib/upload-client';
import './admin.css';
import type { HeroAdminState, HeroMode } from '../../lib/hero';

const MAX_MB = 40, MAX_HERO_VIDEOS = 6; // as lib/uploads.ts and lib/hero.ts (server code, not imported here)
/** A choice on the list: the film, no opening, or "video:<id>". */
type Choice = 'film' | 'none' | `video:${string}`;
const choiceOf = (state: HeroAdminState): Choice => state.settings.mode === 'video' && state.settings.current ? `video:${state.settings.current}` : state.settings.mode === 'none' ? 'none' : 'film';
const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function HeroPanel({ notify }: { notify: Notify }) {
  const [state, setState] = useState<HeroAdminState | null>(null), [error, setError] = useState('');
  const [busy, setBusy] = useState(''), [choice, setChoice] = useState<Choice>('film');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    adminApi<HeroAdminState>('/api/admin/hero').then(next => { setState(next); setChoice(choiceOf(next)); }).catch(reason => setError(adminError(reason)));
  }, []);

  const save = async () => {
    const mode: HeroMode = choice.startsWith('video:') ? 'video' : choice as HeroMode, videoId = mode === 'video' ? choice.slice(6) : null;
    setBusy('save');
    try { const next = await adminApi<HeroAdminState>('/api/admin/hero', { method: 'PUT', body: JSON.stringify({ mode, videoId }) }); setState(next); setChoice(choiceOf(next)); notify('Saved. The home page now opens with your choice.'); }
    catch (reason) { notify(adminError(reason), true); }
    finally { setBusy(''); }
  };
  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) { notify(`That video is ${megabytes(file.size)}. The limit is ${MAX_MB} MB.`, true); return; }
    setBusy('upload');
    try {
      const next = await adminApi<HeroAdminState & { uploaded: string }>('/api/admin/hero/video', await uploadRequest(file, 'hero'));
      setState(next); setChoice(`video:${next.uploaded}`);
      notify('Uploaded and selected. Check the preview, then Save to make it live.');
    }
    catch (reason) { notify(adminError(reason), true); }
    finally { setBusy(''); if (input.current) input.current.value = ''; }
  };
  const remove = async (id: string, name: string) => {
    if (!state) return;
    const live = choiceOf(state) === `video:${id}`;
    if (!confirm(live ? `“${name}” is the live opening. Remove it? The home page goes back to the built-in film.` : `Remove “${name}”?`)) return;
    setBusy(`remove:${id}`);
    try {
      const next = await adminApi<HeroAdminState>(`/api/admin/hero?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      setState(next); setChoice(current => current === `video:${id}` ? choiceOf(next) : current); notify('Video removed.');
    }
    catch (reason) { notify(adminError(reason), true); }
    finally { setBusy(''); }
  };

  if (error) return <section className="ws-panel"><p className="ws-enquiry-error">{error}</p></section>;
  if (!state) return <section className="ws-panel"><p className="ws-enquiry-loading"><LoaderCircle className="ws-spin" size={16}/> Loading…</p></section>;
  const live = choiceOf(state), changed = choice !== live, selected = choice.startsWith('video:') ? state.videos.find(item => `video:${item.id}` === choice) : undefined;
  const option = (value: Choice, title: string, text: string, extra?: ReactNode) =>
    <label key={value} className="hero-admin-choice" data-active={choice === value ? '' : undefined}>
      <input type="radio" name="hero-choice" value={value} checked={choice === value} onChange={() => setChoice(value)}/>
      <span><strong>{title}{live === value && <em className="hero-admin-live">Live</em>}</strong><small>{text}</small></span>
      {extra}
    </label>;

  return <section className="ws-panel hero-admin">
    <div className="ws-panel-heading"><div><h2>Home opening</h2><p>What the home page plays before the hero, once per visit, muted. Select one and save; you can switch back at any time.</p></div></div>

    <fieldset className="hero-admin-choices" disabled={Boolean(busy)}>
      <legend className="sr-only">Opening</legend>
      {option('film', 'Built-in film', 'The illustrative 3D city opening (labelled “Illustrative”).')}
      {state.videos.map(item => option(`video:${item.id}`, item.name, `${megabytes(item.size)} · uploaded ${when(item.uploadedAt)}`,
        <button type="button" className="hero-admin-remove" aria-label={`Remove ${item.name}`} title="Remove" onClick={event => { event.preventDefault(); void remove(item.id, item.name); }}>
          {busy === `remove:${item.id}` ? <LoaderCircle className="ws-spin" size={15}/> : <Trash2 size={15}/>}
        </button>))}
      {option('none', 'No opening', 'Visitors see the clean hero at once.')}
    </fieldset>

    {selected && <div className="hero-admin-video">
      <h3>Preview: {selected.name}</h3>
      <video key={selected.id} className="hero-admin-preview" src={selected.url} controls muted playsInline preload="metadata"/>
    </div>}

    <div className="mka-actions hero-admin-bar">
      <input ref={input} type="file" accept="video/mp4,video/webm,.mp4,.m4v,.webm" hidden onChange={event => void upload(event.target.files?.[0])}/>
      <a className="ws-button ws-button-outline" href="/?opening" target="_blank" rel="noopener">Watch on the home page <ArrowUpRight size={15}/></a>
      <button className="ws-button ws-button-outline" disabled={Boolean(busy)} onClick={() => input.current?.click()}>{busy === 'upload' ? <LoaderCircle className="ws-spin" size={16}/> : <Upload size={16}/>} {busy === 'upload' ? 'Uploading…' : 'Upload a video'}</button>
      <button className="ws-button ws-button-primary" disabled={!changed || Boolean(busy)} onClick={() => void save()}>{busy === 'save' ? <LoaderCircle className="ws-spin" size={16}/> : null} {changed ? 'Save and make live' : 'Saved'}</button>
    </div>
    {changed && <p className="hero-admin-pending">Not saved yet: the home page still opens with {live === 'film' ? 'the built-in film' : live === 'none' ? 'no opening' : `“${state.videos.find(item => `video:${item.id}` === live)?.name}”`}.</p>}

    <div className="ws-panel-footnote"><CircleHelp size={14}/> MP4 (H.264) or WebM, up to {MAX_MB} MB; 5–15 seconds, landscape 1920×1080, works best. The last {MAX_HERO_VIDEOS} uploads are kept. “Watch on the home page” replays the live opening (save first to see a new choice). Repeat visits, reduced motion, Save-Data, slow connections and links to a section skip the opening. The booking bar opens within 7 seconds, and a video stops after 30.</div>
  </section>;
}
