import { auth } from "@clerk/nextjs/server";
import Navbar from "@/app/components/Navbar";
import CommunityChat from "./components/CommunityChat";
import Link from "next/link";
import { isCommunityFounder } from "@/lib/community/communityIdentity";

export default async function CommunityPage() {
  const { userId, redirectToSignIn } = await auth();

  if (!userId) {
    return redirectToSignIn();
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <Navbar />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <header className="border-b border-zinc-800 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-white sm:text-xl">
              TradeNest<span className="text-cyan-400">X Community</span>
            </p>

            <div className="flex items-center gap-3">
              <Link
                href="/community/guidelines"
                className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-400 transition-colors hover:border-cyan-400/60 hover:bg-cyan-500/20"
              >
                Guidelines
              </Link>

              {isCommunityFounder(userId) && (
                <Link
                  href="/community/reports"
                  prefetch={false}
                  className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-400 transition-colors hover:border-cyan-400/60 hover:bg-cyan-500/20"
                >
                  Reports
                </Link>
              )}
            </div>
          </div>



          <p className="mt-2 text-sm text-zinc-400">
            Connect with other traders, share knowledge,
            and learn together.
          </p>
        </header>

        <CommunityChat />
      </div>
    </main>
  );
}