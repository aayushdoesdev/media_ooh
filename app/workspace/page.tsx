import { getChatGPTUser } from "../chatgpt-auth";
import { redirect } from "next/navigation";
import { getRole } from "../lib/http";
import Workspace from "../components/Workspace";
export const dynamic = "force-dynamic";
export default async function WorkspacePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const params = await searchParams;
  const allowedTabs = ["overview", "locations", "shortlist", "proposals", "traffic", "admin"];
  const destination = params.tab && allowedTabs.includes(params.tab) ? `/workspace?tab=${params.tab}` : "/workspace";
  const user = await getChatGPTUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(destination)}`);
  const role = await getRole(user.userId);
  return <Workspace user={user} initialRole={role} />;
}
