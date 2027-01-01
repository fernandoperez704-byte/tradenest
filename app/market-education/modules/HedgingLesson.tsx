import Link from "next/link";

type HedgingLessonProps = {
  onBack?: () => void;
};

export default function HedgingLesson({
  onBack,
}: HedgingLessonProps) {
  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-black sm:text-4xl">
            Hedging
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Explore how financial exposures can be offset,
            measured and managed through opposing positions.
          </p>
        </div>

        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="w-fit shrink-0 rounded-xl border border-white/10 bg-[#111827] px-4 py-2 text-sm font-bold text-zinc-300 transition hover:border-cyan-400 hover:text-cyan-300 xl:hidden"
          >
            {"\u2190"} Market Education
          </button>
        ) : (
          <Link
            href="/market-education"
            className="w-fit shrink-0 rounded-xl border border-white/10 bg-[#111827] px-4 py-2 text-sm font-bold text-zinc-300 transition hover:border-cyan-400 hover:text-cyan-300 xl:hidden"
          >
            {"\u2190"} Market Education
          </Link>
        )}
      </div>

      <section className="mt-8 overflow-hidden">
        <div className="relative h-[260px] overflow-hidden sm:h-[340px] lg:h-[420px]">
          <img
            src="/market-education/hedging.png"
            alt="Copper inventory alongside a futures contract representing commodity hedging"
            className="h-full w-full object-cover"
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent" />
        </div>

        <div className="px-1 py-8 md:px-2">
          <h2 className="text-2xl font-black">
            Managing Existing Exposure
          </h2>

          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
            A hedge introduces a financial position whose value
            is expected to respond in the opposite direction
            to changes in an existing exposure.
          </p>

          <p className="mt-4 max-w-4xl text-sm leading-7 text-zinc-400">
            Its effectiveness depends on how closely the two
            exposures respond to the same market conditions.
            The objective is to change the combined risk rather
            than evaluate either position independently.
          </p>
        </div>
      </section>

      <section className="mt-4 border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Opposing Exposures
        </p>

        <h2 className="mt-2 text-2xl font-black">
          How an Offset Works
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Consider a hypothetical business holding 100 units
          of a commodity valued at $50 per unit. It also holds
          a short futures position representing 100 units at
          the same initial price.
        </p>

        <p className="mt-4 max-w-4xl text-sm leading-7 text-zinc-400">
          Assume both the commodity price and the futures price
          decline by $5 per unit.
        </p>

        <svg
          viewBox="0 0 360 210"
          className="mx-auto mt-8 h-auto w-full max-w-[650px]"
          role="img"
          aria-label="Commodity value decreases by 500 dollars, while the short futures position gains 500 dollars. Combined change is zero before costs."
        >
          <text
            x="90"
            y="20"
            textAnchor="middle"
            fill="#e4e4e7"
            fontSize="12"
            fontWeight="700"
          >
            Commodity
          </text>

          <text
            x="270"
            y="20"
            textAnchor="middle"
            fill="#e4e4e7"
            fontSize="12"
            fontWeight="700"
          >
            Short Futures
          </text>

          <line
            x1="25"
            y1="96"
            x2="335"
            y2="96"
            stroke="#52525b"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          <rect
            x="62"
            y="96"
            width="56"
            height="55"
            rx="3"
            fill="#ef4444"
            fillOpacity="0.2"
            stroke="#f87171"
          />

          <rect
            x="242"
            y="41"
            width="56"
            height="55"
            rx="3"
            fill="#22c55e"
            fillOpacity="0.2"
            stroke="#4ade80"
          />

          <text
            x="90"
            y="129"
            textAnchor="middle"
            fill="#f87171"
            fontSize="14"
            fontWeight="700"
          >
            -$500
          </text>

          <text
            x="270"
            y="73"
            textAnchor="middle"
            fill="#4ade80"
            fontSize="14"
            fontWeight="700"
          >
            +$500
          </text>

          <text
            x="180"
            y="86"
            textAnchor="middle"
            fill="#a1a1aa"
            fontSize="10"
          >
            Zero
          </text>

          <text
            x="180"
            y="180"
            textAnchor="middle"
            fill="#a1a1aa"
            fontSize="12"
          >
            Combined Change
          </text>

          <text
            x="180"
            y="201"
            textAnchor="middle"
            fill="#67e8f9"
            fontSize="19"
            fontWeight="700"
          >
            $0
          </text>
        </svg>

        <p className="mt-6 max-w-4xl text-sm leading-7 text-zinc-400">
          In this simplified example, the two changes offset
          each other before transaction costs. If prices instead
          rose equally, the gain in commodity value would be
          offset by a loss on the futures position.
        </p>
      </section>

      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Exposure Management
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Understanding Hedge Size
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          A hedge ratio describes the relationship between
          the exposure being managed and the size of the hedge.
          Under equal price sensitivity, a 100-unit exposure
          can illustrate three different hedge sizes.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          <div>
            <h3 className="text-lg font-bold text-white">
              Partial Hedge
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              The opposing position covers only part of
              the original exposure.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              80 / 100 = 80%
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Full Hedge
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              The opposing position matches the original
              quantity in this simplified example.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              100 / 100 = 100%
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Overhedging
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Excess hedge quantity introduces additional
              exposure in the opposing direction.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              120 / 100 = 120%
            </p>
          </div>
        </div>

        <p className="mt-8 max-w-4xl text-sm leading-7 text-zinc-400">
          Actual hedge sizing may require adjustments for
          contract multipliers, volatility, correlation
          and differences in price sensitivity. Matching
          quantities alone does not guarantee a complete offset.
        </p>

        <p className="mt-4 max-w-4xl text-sm leading-7 text-zinc-400">
          Exposure can also change over time. If a business
          reduces its inventory while retaining the original
          hedge, a previously matched position may become
          overhedged.
        </p>
      </section>

      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Imperfect Protection
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Basis Risk
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          In commodity markets, basis commonly refers to
          the difference between the cash price and the
          corresponding futures price.
        </p>

        <p className="mt-5 text-lg font-bold text-cyan-300">
          Basis = Cash Price - Futures Price
        </p>

        <p className="mt-5 max-w-4xl text-sm leading-7 text-zinc-400">
          Using the previous example, suppose the commodity
          price falls from $50 to $45, but the futures price
          falls only to $46.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <h3 className="text-lg font-bold text-white">
              Commodity Value
            </h3>

            <p className="mt-4 text-lg font-bold text-red-400">
              100 x -$5 = -$500
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Futures Position
            </h3>

            <p className="mt-4 text-lg font-bold text-green-400">
              100 x $4 = +$400
            </p>
          </div>
        </div>

        <p className="mt-8 text-lg font-bold text-white">
          Combined Change: -$100
        </p>

        <p className="mt-4 max-w-4xl text-sm leading-7 text-zinc-400">
          The basis changes from $0 to -$1 per unit.
          Although the hedge reduces the overall loss,
          the difference in price movements prevents a
          complete offset.
        </p>
      </section>

      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Remaining Exposure
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Limitations of Hedging
        </h2>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <h3 className="text-lg font-bold text-white">
              Cross-Hedging
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              When an exact matching instrument is unavailable,
              a related instrument may be used. The relationship
              between their prices can weaken or change.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Timing Differences
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              The underlying exposure and hedge may end
              at different times, leaving periods of
              unmatched financial risk.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Cash Flow Requirements
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Futures settlement may require cash before
              gains on the underlying asset are realized.
              An effective economic hedge can still create
              short-term funding difficulties.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Implementation Costs
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Trading fees, bid-ask spreads and execution
              differences can affect the combined financial
              result.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-6 border-t border-white/10 px-2 py-5">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Important to Understand
        </p>

        <p className="mt-2 text-sm leading-6 text-zinc-400">
          The success of a hedge should be evaluated through
          the combined financial result of the underlying
          exposure and the hedge, including costs, rather
          than the profit or loss of the hedge alone.
        </p>
      </section>
    </>
  );
}
