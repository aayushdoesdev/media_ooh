'use client';
// v40: the administrator's password sign-in (POST /api/auth/login), in place of "Continue with ChatGPT".
import { useState } from 'react';

export default function LoginForm({ next, configured }: { next: string; configured: boolean }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !password) return;
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password }) });
      if (response.ok) { window.location.assign(next); return; }
      const data = await response.json().catch(() => ({})) as { error?: string };
      setError(data.error || 'Sign-in failed. Please try again.');
    } catch { setError('Could not reach the server. Check your connection and try again.'); }
    setBusy(false);
  }
  if (!configured) return <p className="login-error" role="status">Sign-in is not set up on this server yet. The site owner needs to add ADMIN_PASSWORD and SESSION_SECRET.</p>;
  return <form className="login-form" onSubmit={submit}>
    <label htmlFor="login-password">Administrator password</label>
    <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required maxLength={200} autoFocus/>
    {error && <p className="login-error" role="alert">{error}</p>}
    <button className="login-continue" type="submit" disabled={busy || !password}>{busy ? 'Signing in…' : 'Sign in'} <span>→</span></button>
  </form>;
}
