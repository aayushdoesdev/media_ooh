'use client';
// v34: "My requests": the moments this visitor has sent from this device, each with the six steps it goes through.
// The list lives in this browser only (moments.ts). The website cannot yet show AD Media's answer here, so every
// request stands at its first step and the page says how the answer arrives: by phone, WhatsApp or email.
import { useEffect, useState } from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import { ROUTES } from '../../lib/routes';
import { shortDate } from '../market/model';
import { SitePage } from '../site/SiteChrome';
import CreativeCanvas from './CreativeCanvas';
import Steps from './Steps';
import { forgetRequest, readRequests, windowLabel, type MomentRequest } from './moments';

export default function RequestsPage() {
  const [list, setList] = useState<MomentRequest[] | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- this device's storage is read after the first render (the server has none)
  useEffect(() => { setList(readRequests()); }, []);
  const forget = (ref: string) => { forgetRequest(ref); setList(readRequests()); };
  return <SitePage active="requests" className="nx-inner in-requests-page">
    <header className="nx-page-head"><p className="in-kicker">Your moments</p><h1>My requests.</h1><p>Moments sent from this device. AD Media replies by phone, WhatsApp or email; this page does not update by itself yet.</p></header>
    <section className="in-requests" aria-label="Requests">
      {!list ? <p role="status" className="in-loading">Looking on this device…</p>
        : list.length === 0 ? <div className="nx-empty"><h2>No requests on this device yet.</h2><p>Book a moment and it appears here with its reference.</p><a className="nx-button" href={ROUTES.moment}>Book a moment<ArrowUpRight size={18} aria-hidden="true"/></a></div>
        : <ul className="in-request-list">{list.map(request => <li key={request.ref}>
          <div className="in-request-design"><CreativeCanvas template={request.template} message={request.message} from={request.from}/></div>
          <div className="in-request-body">
            <p className="in-ref">Reference <strong>{request.ref}</strong></p>
            <h2>“{request.message}”</h2>
            <dl className="in-facts-list">
              <div><dt>Screen</dt><dd>{request.screenTitle ?? 'AD Media suggests one'}</dd></div>
              <div><dt>Day</dt><dd>{shortDate(request.date)}, {windowLabel(request.window)}</dd></div>
              <div><dt>Sent</dt><dd>{shortDate(request.createdAt.slice(0, 10))}, {request.via === 'inbox' ? 'to the team’s inbox' : 'by WhatsApp, if you pressed send there'}</dd></div>
            </dl>
            <Steps reached={request.via === 'inbox' ? 1 : 0} compact/>
            <button type="button" className="in-forget" onClick={() => forget(request.ref)}><Trash2 size={15} aria-hidden="true"/>Remove from this device</button>
          </div>
        </li>)}</ul>}
      {list && list.length > 0 && <p className="nx-fine">Removing a request here does not cancel it. To change or cancel one, call or WhatsApp the team with its reference.</p>}
    </section>
  </SitePage>;
}
