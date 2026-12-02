import type { Metadata } from 'next';
import StudioPage from '../components/site/StudioPage';
import '../landing.css';
import '../phygital.css';

export const metadata: Metadata = {
  title: 'Try your ad on a hoarding | AD Media OOH',
  description: 'Put your own artwork on a hoarding beside an illustrative Mumbai road, by day and lit up at night. Your file stays on your device.',
};

export default function Page() {
  return <StudioPage/>;
}
