import { redirect } from 'next/navigation';
import { getChatGPTUser } from '../chatgpt-auth';
import { safeModelPath } from './model-path';
import './model.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Location model | AD Media' };

export default async function ModelPage({ searchParams }: { searchParams: Promise<{ url?: string | string[] }> }) {
  const params = await searchParams;
  const modelPath = safeModelPath(params.url);
  const returnTo = modelPath ? `/model?url=${encodeURIComponent(modelPath)}` : '/workspace';
  const user = await getChatGPTUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return <main className="model-page">
    <header className="model-page-header"><a href="/workspace" className="model-page-back"><span aria-hidden="true">←</span> Back to workspace</a><span className="model-page-brand">AD<span>Media</span><small>LOCATION STUDIO</small></span><span className="model-page-private"><span/> Private workspace</span></header>
    {modelPath ? <iframe className="model-page-frame" src={`/model-viewer/index.html?url=${encodeURIComponent(modelPath)}`} title="Interactive 3D location model" allow="fullscreen"/> : <section className="model-page-empty"><span className="model-page-eyebrow">LOCATION STUDIO</span><h1>Start with a model.</h1><p>Choose a location with an uploaded GLB model from your workspace. External model links cannot be opened in this viewer.</p><a href="/workspace?tab=locations">Explore locations <span aria-hidden="true">↗</span></a></section>}
  </main>;
}
