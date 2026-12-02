// v36: one header for every home page section (docs/v36-brief.md section 3 and "ADDED 09:11"): a numbered kicker in
// the spaced monospace of the reference's labels, a heading of six words or fewer at one scale, and at most one
// sentence. Anything passed as children (the campaign's live counts, the call-back's phone, WhatsApp and email) sits
// under the sentence. Styles: app/instant.css, "Section headers".
import type { ReactNode } from 'react';

export default function SectionHead({ id, index, kicker, title, intro, children }: {
  /** The heading's id, which the section names in aria-labelledby. */
  id: string;
  /** The section's number on the page ("01"), shown in brackets before the kicker. */
  index: string;
  kicker: string;
  title: ReactNode;
  /** At most one sentence. */
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return <header className="in-head">
    <p className="in-kicker"><span className="in-kicker-no" aria-hidden="true">{index}</span>{kicker}</p>
    <h2 id={id}>{title}</h2>
    {(intro || children) && <div className="in-head-side">
      {intro && <p className="in-head-intro">{intro}</p>}
      {children}
    </div>}
  </header>;
}
