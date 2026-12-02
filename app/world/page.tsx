import { redirect } from 'next/navigation';
import { exploreMap } from '../lib/routes';

// v37: the "Explore 3D world" page (an illustrative 3D city) left the website with the rest of the 3D city (owner,
// 1 Dec 2026: "More better minimalist content remove 3d city"). Old links and bookmarks land on the marketplace map,
// where every real listing is pinned.
export default function Page() {
  redirect(exploreMap());
}
