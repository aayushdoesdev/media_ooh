'use client';
// v30: what to do next, at the foot of an inner page.
export default function Next({ title, text, children }: { title: React.ReactNode; text: string; children: React.ReactNode }) {
  return <section className="nx-section nx-next"><h2>{title}</h2><div className="nx-next-body"><p>{text}</p><div className="nx-next-actions">{children}</div></div></section>;
}
