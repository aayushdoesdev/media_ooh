import type { Metadata } from 'next';
import PlanPage from '../components/market/PlanPage';

export const metadata: Metadata = {
  title: 'Your plan — AD Media OOH',
  description: 'Compare the outdoor media sites in your plan, choose campaign dates and request a quote from AD Media.',
};

export default function Page() {
  return <PlanPage/>;
}
