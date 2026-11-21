import type { Metadata } from 'next';
import SitePage from '../../components/market/SitePage';

export const metadata: Metadata = {
  title: 'Media site — AD Media OOH',
  description: 'Site photographs, specifications, a 3D view, artwork preview and availability for an AD Media outdoor media site.',
};

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <SitePage code={code}/>;
}
