import { auth } from "@clerk/nextjs/server";
import { isCommunityFounder } from "@/lib/community/communityIdentity";
import AutoTradeDashboard from "./AutoTradeDashboard";

export const dynamic = "force-dynamic";

export default async function AutoTradeAdminPage() {
  const { userId, sessionId } = await auth();

  if (
    !userId ||
    !sessionId ||
    !isCommunityFounder(userId)
  ) {
    return (
      <main className="min-h-screen bg-[#050816] p-6 text-white">
        <p className="text-red-400">Access denied.</p>
      </main>
    );
  }

  return <AutoTradeDashboard />;
}