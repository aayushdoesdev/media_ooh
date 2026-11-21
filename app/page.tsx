import type { Metadata } from 'next';
import Landing from './components/Landing';
import './landing.css';

export const metadata: Metadata = {
  // v26: plain words buyers search for (formats and city); "phygital" stays on the page.
  title: 'Hoardings, Station & Train Ads in Mumbai | AD Media OOH',
  description: 'Hoardings, digital screens, station and local train media across Mumbai and MMR. See site photos, rates and dates, then request a quote.',
};

export default function Page() {
  return <Landing />;
}
