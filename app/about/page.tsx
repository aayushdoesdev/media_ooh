import type { Metadata } from 'next';
import AboutPage from '../components/site/AboutPage';

export const metadata: Metadata = {
  title: 'About AD Media OOH | Phygital outdoor media in Mumbai',
  description: 'What AD Media OOH does, how planning a campaign works, the formats on offer and answers to common questions.',
};

export default function Page() {
  return <AboutPage/>;
}
