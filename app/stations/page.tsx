import type { Metadata } from 'next';
import StationsPage from '../components/site/StationsPage';
import '../landing.css';
import '../phygital.css';

export const metadata: Metadata = {
  title: 'Station and train advertising in Mumbai | AD Media OOH',
  description: 'Media at and around Mumbai’s suburban railway stations, line by line, and advertising on local trains. Open a station to see what is listed there.',
};

export default function Page() {
  return <StationsPage/>;
}
