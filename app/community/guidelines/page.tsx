import Link from "next/link";
import Navbar from "@/app/components/Navbar";
import { COMMUNITY_GUIDELINES } from "@/lib/community/communityGuidelines";

export default function CommunityGuidelinesPage() {
  return (
    <main className="min-h-screen bg-black text-white">
      <Navbar />

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <header className="border-b border-zinc-800 pb-6">
          <Link
            href="/community"
            className="text-xs font-semibold text-zinc-400 hover:text-white"
          >
            ← Back to Community
          </Link>

          <h1 className="mt-4 text-2xl font-bold text-white">
            Community Guidelines
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            TradeNestX Community is a place to share knowledge,
            discuss markets, and learn from other traders in a
            respectful environment.
          </p>
        </header>

        <section className="py-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Community Rules
          </h2>

          <div className="mt-4 divide-y divide-zinc-800">
            {COMMUNITY_GUIDELINES.map((guideline, index) => (
              <div
                key={guideline}
                className="flex items-start gap-4 py-4"
              >
                <span className="text-sm font-semibold text-cyan-400">
                  {index + 1}.
                </span>

                <p className="text-sm leading-relaxed text-zinc-300">
                  {guideline}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-zinc-800 py-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Community Moderation
          </h2>

          <p className="mt-4 text-sm leading-relaxed text-zinc-400">
            Members can report messages that violate these guidelines.
            Gaby assists with reviewing reported content, while final
            moderation decisions are made by the TradeNestX founder.
            Violations may result in message removal or restricted
            posting access.
          </p>
        </section>
      </div>
    </main>
  );
}