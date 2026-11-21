import type { Metadata } from 'next';
import Explore from '../components/market/Explore';

export const metadata: Metadata = {
  title: 'Explore outdoor media — AD Media OOH',
  description: 'Search and map AD Media’s hoardings and digital screens across Mumbai, Navi Mumbai, Thane and Kalyan. See site photographs, a 3D view of each location, preview your artwork and request a quote.',
};

export default function ExplorePage() {
  return <Explore/>;
}
