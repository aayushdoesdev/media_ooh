import type { Metadata } from 'next';
import RequestsPage from '../components/instant/RequestsPage';

export const metadata: Metadata = { title: 'My Requests | Instant by AD Media', description: 'The moments you have sent to AD Media from this device, with their references.', robots: { index: false } };

export default function Page() { return <RequestsPage/>; }
