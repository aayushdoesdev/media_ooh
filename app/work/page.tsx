import type { Metadata } from 'next';
import WorkPage from '../components/site/WorkPage';

export const metadata: Metadata = {
  title: 'Our work: site photographs | AD Media OOH',
  description: 'AD Media’s hoardings, digital screens, station, train and street media across Mumbai and MMR, as photographed. Every picture opens its listing.',
};

export default function Page() {
  return <WorkPage/>;
}
