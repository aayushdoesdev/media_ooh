'use client';
// Shared pieces of the marketplace administration screens. These live inside the signed-in
// workspace, so they reuse its dialog, field and button styles (the ws- classes).
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { Quad } from './model';
import { TOO_LARGE } from '../../lib/upload-client';

export type AdminPhoto = {
  url: string; thumb?: string | null; caption?: string | null; sourceFile?: string | null; sourceSlide?: number | null;
  quad?: Quad; quadStatus?: 'draft' | 'confirmed' | 'off';
};
/** A site as the administrator's API returns it. Fields a visitor never sees are included. */
export type AdminSite = {
  id: string; name: string; city: string; address?: string | null; mediaCode?: string | null; format?: string; status?: string;
  lat?: number | null; lng?: number | null; width?: number | null; height?: number | null; elevation?: number | null; facing?: string | null;
  rate?: number | null; headingDeg?: number | null; rateVerifiedAt?: string | null; availabilityVerifiedAt?: string | null; coordinatesVerifiedAt?: string | null;
  area?: string | null; mediaType?: string | null; lighting?: string | null; traffic?: string | null; quantity?: number | null; resolution?: string | null;
  slotSeconds?: number | null; loopSeconds?: number | null; dimensionUnit?: 'ft' | null; dimensionUnitInferred?: boolean;
  coordinateStatus?: string; coordinateNotes?: string | null; sourceLat?: number | null; sourceLng?: number | null; mapMode?: string;
  photos?: AdminPhoto[]; imageUrl?: string | null; isDemo?: boolean; sourceReference?: unknown;
  station?: string | null; railLines?: string[]; stationSource?: 'admin' | 'address' | null;
};

export async function adminApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { credentials: 'same-origin', ...init, headers: init?.body instanceof FormData ? init.headers : { 'Content-Type': 'application/json', ...init?.headers } });
  const body = await response.json().catch(() => ({})) as { error?: unknown; message?: unknown };
  if (!response.ok) throw new Error(typeof body.error === 'string' ? body.error : typeof body.message === 'string' ? body.message : response.status === 401 ? 'Your session has expired. Please sign in again.' : response.status === 413 ? TOO_LARGE : 'This request could not be completed. Please try again.');
  return body as T;
}
export type Notify = (message: string, isError?: boolean) => void;
export const adminError = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.';
export const siteCode = (site: AdminSite) => site.mediaCode || site.id;
export const STATUS_LABEL: Record<string, string> = { unconfirmed: 'Unconfirmed', available: 'Available', booked: 'Booked', maintenance: 'Maintenance', inactive: 'Inactive — hidden from the public site' };

export function AdminField({ label, children, hint, wide = false }: { label: string; children: ReactNode; hint?: ReactNode; wide?: boolean }) {
  return <label className={`ws-field${wide ? ' ws-field-wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

/** A modal that does not close on a stray click outside it — administrators lose work that way. */
export function AdminDialog({ title, eyebrow, children, onClose, className = '' }: { title: string; eyebrow?: string; children: ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null), titleId = useId();
  useEffect(() => { const element = ref.current; element?.showModal(); return () => { element?.close(); }; }, []);
  return <dialog ref={ref} aria-labelledby={titleId} className={`ws-dialog ws-dialog-wide ${className}`} onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="ws-dialog-heading"><div>{eyebrow && <span className="ws-eyebrow">{eyebrow}</span>}<h2 id={titleId}>{title}</h2></div><button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close"><X size={21}/></button></header>
    {children}
  </dialog>;
}
