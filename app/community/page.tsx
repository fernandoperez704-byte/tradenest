import { auth } from "@clerk/nextjs/server";
import Navbar from "@/app/components/Navbar";
import CommunityChat from "./components/CommunityChat";
import Link from "next/link";
import { isCommunityFounder } from "@/lib/community/communityIdentity";
import { getDailyMarketBrief } from "@/lib/news/getDailyMarketBrief";
import GabyDailyTopicSlider from "./components/GabyDailyTopicSlider";
import CommunityHeaderSlider from "./components/CommunityHeaderSlider";
import BitcoinMarketOverview from "./components/BitcoinMarketOverview";
import BitcoinMarketProvider from "./components/BitcoinMarketProvider";

export default async function CommunityPage() {
  const { userId, redirectToSignIn } = await auth();

  if (!userId) {
    return redirectToSignIn();
  }

  const brief = await getDailyMarketBrief().catch((error) => {
    console.error("Community daily topic retrieval failed:", error);
    return null;
  });

  const dailyTopic = brief?.dailyTopic;

  const bitcoinAnalysis = brief?.bitcoinAnalysis;

  const dailyTopicHeadline = dailyTopic
    ? brief?.headlines.find(
        (headline) => headline.url === dailyTopic.sourceUrl
      )
    : undefined;

  return (
    <main className="min-h-screen bg-black text-white">
      <Navbar />

      <BitcoinMarketProvider>
      <div className="relative mx-auto max-w-5xl py-8 xl:px-6">
        {dailyTopic && brief && (
          <aside className="absolute bottom-8 right-full top-6 -mr-3 hidden w-[296px] overflow-hidden rounded-xl border border-zinc-800 p-4 2xl:block">
            <GabyDailyTopicSlider
              topic={dailyTopic}
              headline={dailyTopicHeadline}
              displayDate={brief.displayDate}
            />
          </aside>
        )}

        <aside className="absolute bottom-8 left-full top-6 -ml-3 hidden w-[296px] overflow-hidden rounded-xl border border-zinc-800 p-4 2xl:block">
          <BitcoinMarketOverview
            analysis={bitcoinAnalysis}
          />
        </aside>

        <header className="mx-4 border-b border-zinc-800 pb-1 sm:mx-6 xl:mx-0 2xl:pb-6">
          <CommunityHeaderSlider
            topic={dailyTopic}
            headline={dailyTopicHeadline}
            displayDate={brief?.displayDate}
            bitcoinAnalysis={bitcoinAnalysis}
          >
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
          </CommunityHeaderSlider>
        </header>

        <CommunityChat />
      </div>
      </BitcoinMarketProvider>
    </main>
  );
}