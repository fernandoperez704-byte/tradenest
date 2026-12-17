import Navbar from "../components/Navbar";

import {
  DailyMarketBrief,
  getDailyMarketBrief,
} from "@/lib/news/getDailyMarketBrief";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "Daily Market Brief | TradeNestX",
  description:
    "Daily cryptocurrency, stock, ETF and global financial market news explained by Gaby for educational purposes.",
};

function formatPublishedDate(
  publishedAt?: string
) {
  if (!publishedAt) {
    return "Publication time unavailable";
  }

  const date = new Date(publishedAt);

  if (Number.isNaN(date.getTime())) {
    return "Publication time unavailable";
  }

  const isDateOnly =
    /^\d{4}-\d{2}-\d{2}$/.test(
      publishedAt
    );

  return date.toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
      ...(isDateOnly
        ? { timeZone: "UTC" }
        : {}),
    }
  );
}

export default async function NewsPage() {
  let brief: DailyMarketBrief | null =
    null;

  let error = false;

  try {
    brief =
      await getDailyMarketBrief();
  } catch (loadError) {
    console.error(
      "Failed to load daily market brief:",
      loadError
    );

    error = true;
  }

  const todayDateKey = new Date()
    .toISOString()
    .slice(0, 10);

  const isTodayBrief =
    brief?.date === todayDateKey;

  const headlines =
    Array.isArray(brief?.headlines)
      ? brief.headlines
      : [];

  const concepts =
    Array.isArray(brief?.concepts)
      ? brief.concepts
      : [];

  const categories =
    Array.isArray(brief?.categories)
      ? brief.categories
      : [];

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-black text-white">
        <div className="mx-auto w-full max-w-[1200px] px-6 py-8 sm:py-10 lg:px-8">

          {error && (
            <div className="border-b border-white/10 py-8 text-center">
              <p className="text-sm font-semibold text-red-300">
                The daily market brief could not be loaded.
              </p>
            </div>
          )}

          {!error && !brief && (
            <div className="border-b border-white/10 py-8 text-center">
              <p className="text-lg font-black text-white">
                Today&apos;s brief is not available yet.
              </p>

              <p className="mt-2 text-sm text-zinc-400">
                Check back after the daily market update is published.
              </p>
            </div>
          )}

          {!error && brief && (
            <>
              <header className="border-b border-white/10 pb-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.24em] text-white">
                      TradeNest<span className="text-cyan-400">X News</span>
                    </p>

                    <h1 className="mt-3 text-3xl font-black text-white sm:text-4xl lg:text-5xl">
                      Daily Market Brief
                    </h1>

                    <p className="mt-3 text-xs text-zinc-400 sm:hidden">
                      Published {brief.displayDate}
                    </p>

                    <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-400 sm:text-base">
                      {isTodayBrief
                        ? "Today's important market headlines with one educational breakdown from Gaby."
                        : "The latest available market headlines with one educational breakdown from Gaby."}
                    </p>
                  </div>

                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                      Published
                    </p>

                    <p className="mt-2 text-sm font-semibold text-zinc-300">
                      {brief.displayDate}
                    </p>
                  </div>
                </div>

                {categories.length > 0 && (
                  <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                    {categories.map((category) => (
                      <span
                        key={category}
                        className="text-xs font-bold uppercase tracking-wider text-cyan-400"
                      >
                        {category}
                      </span>
                    ))}
                  </div>
                )}
              </header>

              {!isTodayBrief && (
                <p className="mt-5 text-sm leading-6 text-zinc-400">
                  Today&apos;s market brief has not been published yet.
                  You are viewing the latest available report from{" "}
                  <span className="font-semibold text-cyan-400">
                    {brief.displayDate}
                  </span>.
                </p>
              )}

              {/* DAILY HEADLINES */}

              <section className="py-10">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
                      Latest News
                    </p>

                    <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">
                      {isTodayBrief
                        ? "Today's Headlines"
                        : "Latest Available Headlines"}
                    </h2>
                  </div>

                  <p className="shrink-0 text-xs text-zinc-500 sm:text-sm">
                    {headlines.length}{" "}
                    {headlines.length === 1 ? "article" : "articles"}
                  </p>
                </div>

                {headlines.length > 0 ? (
                  <div className="mt-8 grid grid-cols-1 gap-x-12 md:grid-cols-2">
                    {headlines.map((headline, index) => (
                      <article
                        key={`${headline.title}-${index}`}
                        className={`min-w-0 border-b border-white/10 py-8 ${
                          headlines.length % 2 !== 0 &&
                          index === headlines.length - 1
                            ? "md:col-span-2"
                            : ""
                        }`}
                      >
                        <p className="text-xs font-black tracking-wider text-cyan-400">
                          {String(index + 1).padStart(2, "0")}
                        </p>

                        <h3 className="mt-4 text-xl font-black leading-8 text-white sm:text-2xl">
                          {headline.title}
                        </h3>

                        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
                          <span className="font-bold uppercase tracking-wider text-zinc-400">
                            {headline.source || "Source unavailable"}
                          </span>

                          <span className="h-1 w-1 rounded-full bg-zinc-600" />

                          <time className="text-zinc-500">
                            {formatPublishedDate(headline.publishedAt)}
                          </time>
                        </div>

                        {headline.summary && (
                          <p className="mt-5 text-base leading-7 text-zinc-300">
                            {headline.summary}
                          </p>
                        )}

                        <div className="mt-6">
                          <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-400">
                            Gaby&apos;s Insight
                          </p>

                          <p className="mt-3 text-base leading-8 text-zinc-400">
                            {headline.gabyInsight ||
                              "Gaby's insight is not available for this headline yet."}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-zinc-500">
                    No headlines are available for this brief.
                  </p>
                )}
              </section>

              {/* LOOK BACK */}

              {brief.lookBack && (
                <section className="border-b border-white/10 pb-10">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
                    {brief.lookBack.label === "ON_THIS_DAY"
                      ? "On This Day"
                      : "Look Back"}
                  </p>

                  <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">
                    {brief.lookBack.title}
                  </h2>

                  <p className="mt-3 text-sm text-zinc-500">
                    {brief.lookBack.dateLabel}
                    {" · "}
                    {brief.lookBack.year}
                  </p>

                  <div className="mt-7 grid gap-8 md:grid-cols-2 md:gap-12">
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-cyan-400">
                        What Happened
                      </p>

                      <p className="mt-3 text-base leading-8 text-zinc-400">
                        {brief.lookBack.whatHappened}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-cyan-400">
                        Why It Matters
                      </p>

                      <p className="mt-3 text-base leading-8 text-zinc-400">
                        {brief.lookBack.whyItMatters}
                      </p>
                    </div>
                  </div>
                </section>
              )}

              {/* GABY'S MARKET BREAKDOWN */}

              <section className="border-b border-white/10 py-10">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
                  Educational Analysis
                </p>

                <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">
                  Gaby&apos;s Market Breakdown
                </h2>

                <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
                  One combined explanation connecting the main themes across this report&apos;s headlines.
                </p>

                <p className="mt-6 text-base leading-8 text-zinc-300 sm:text-lg sm:leading-9">
                  {brief.breakdown}
                </p>

                <p className="mt-6 text-sm leading-7 text-zinc-500">
                  This breakdown explains the reported market developments for educational purposes.
                  It does not predict market direction or provide trading signals.
                </p>
              </section>

              {/* KEY CONCEPTS */}

              <section className="border-b border-white/10 py-10">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-400">
                  Learn From The News
                </p>

                <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">
                  Key Concepts
                </h2>

                <p className="mt-4 max-w-3xl text-base leading-7 text-zinc-400">
                  Important market ideas mentioned across this report&apos;s
                  stories, explained in beginner-friendly language.
                </p>

                {concepts.length > 0 ? (
                  <div className="mt-6 grid gap-x-12 md:grid-cols-2">
                    {concepts.map((concept, index) => (
                      <article
                        key={`${concept.title}-${index}`}
                        className="border-b border-white/10 py-6"
                      >
                        <h3 className="text-lg font-black text-cyan-400">
                          {concept.title}
                        </h3>

                        <p className="mt-3 text-base leading-8 text-zinc-400">
                          {concept.explanation}
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="mt-6 text-sm text-zinc-500">
                    No key concepts are available for this brief.
                  </p>
                )}
              </section>

              <footer className="py-8">
                <p className="mx-auto max-w-3xl text-center text-sm leading-7 text-zinc-500">
                  Market updates are provided for educational purposes only
                  and do not represent financial advice, investment
                  recommendations, predictions, or trading signals.
                </p>
              </footer>
            </>
          )}
        </div>
      </main>
    </>
  );
}