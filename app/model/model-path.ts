/** Keep inventory viewers on protected files or bundled GLB assets. */
export function safeModelPath(value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 2000) return null;
  if (/^\/api\/files\/[A-Za-z0-9-]{1,100}$/.test(value)) return value;
  if (/^\/experience\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.glb$/.test(value)) return value;
  return null;
}
