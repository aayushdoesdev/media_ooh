import type { Metadata } from 'next';
import ContactPage from '../components/site/ContactPage';
import '../landing.css';
import '../phygital.css';

export const metadata: Metadata = {
  title: 'Get in touch | AD Media OOH',
  description: 'Share a campaign brief with AD Media OOH, or reach the team by email or phone. The team replies with sites, availability and rates.',
};

export default function Page() {
  return <ContactPage/>;
}
