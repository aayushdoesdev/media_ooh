import type { Metadata } from 'next';
import MomentPage from '../components/instant/MomentPage';

export const metadata: Metadata = {
  title: 'Book a Moment on a Digital Screen in Mumbai | Instant by AD Media',
  description: 'A birthday, an anniversary, a shop opening or a thank-you on one of AD Media’s digital screens. See your design, pick a screen and a day, and send it for approval.',
};

export default function Page() { return <MomentPage/>; }
