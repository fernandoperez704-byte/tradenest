import Link from "next/link";

type PerpetualFuturesLessonProps = {
  onBack?: () => void;
};

export default function PerpetualFuturesLesson({
  onBack,
}: PerpetualFuturesLessonProps) {
  return (
    <>
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-black sm:text-4xl">
            Perpetual Futures
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Understand continuous futures contracts, their reference
            prices and relationship with the underlying market.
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

      {/* INTRODUCTION */}
      <section className="mt-8 overflow-hidden">
        <div className="relative h-[260px] overflow-hidden sm:h-[340px] lg:h-[420px]">
          <img
            src="/market-education/perpetual-futures.png"
            alt="Metal infinity symbol representing continuous futures contracts"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent" />
        </div>

        <div className="px-1 py-8 md:px-2">
          <h2 className="text-2xl font-black">
            A Continuing Contract
          </h2>

          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
            In a dated futures market, several contracts
            referencing the same underlying asset can trade
            simultaneously, each with its own maturity and order book.
          </p>

          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
            A perpetual market can instead concentrate trading
            activity in an ongoing instrument for a particular
            product. This creates a different relationship
            between the contract and its underlying reference price.
          </p>
        </div>
      </section>

      {/* CONTRACT CONTINUITY */}
      <section className="mt-4 border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Contract Continuity
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Perpetual vs. Perpetual-Style Contracts
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Products with similar names can have different legal
          and operational structures.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <h3 className="text-lg font-bold text-white">
              Perpetual Contracts
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              These contracts have no scheduled expiration date.
              Continuing exposure does not require a routine
              transition into a different contract maturity.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Perpetual-Style Contracts
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Some futures products use extended contract
              maturities together with periodic funding.
              They can operate similarly to perpetual futures
              while retaining a defined expiration.
            </p>
          </div>
        </div>
      </section>

      {/* REFERENCE PRICES */}
      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Reference Prices
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Three Different Prices
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Perpetual futures markets commonly use multiple
          price references. Each serves a different purpose
          and may display a different value at the same moment.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          <div>
            <h3 className="text-lg font-bold text-white">
              Index Price
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              When an index combines multiple market feeds,
              its methodology may exclude outdated data or
              limit unusually large price deviations before
              calculating the reference value.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              Example: $100.00
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Mark Price
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Some valuation models adjust the index price
              using a smoothed difference between contract
              market prices and the index. Other exchanges
              use different calculation methods.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              Example: $100.30
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Last Traded Price
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              An individual execution reflects the available
              market orders at that moment. Subsequent changes
              in the order book can produce a different
              executable price before another trade occurs.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              Example: $101.00
            </p>
          </div>
        </div>

        <p className="mt-7 text-xs leading-6 text-zinc-500">
          These hypothetical values illustrate why prices
          displayed for the same instrument may differ.
          The mark price is not a guaranteed execution price.
        </p>
      </section>

      {/* PRICE ALIGNMENT */}
      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Price Differences
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Understanding Premiums and Discounts
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          When a futures contract trades above its underlying
          index price, it trades at a premium. When its price
          is below the index, it trades at a discount.
        </p>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Using the earlier example, a futures price of $101
          against an index price of $100 represents a 1% premium.
          A futures price of $99 against the same index would
          represent a 1% discount. This price difference is
          not necessarily equal to the funding rate.
        </p>
      </section>

      {/* OPERATIONAL LIMITATIONS */}
      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Market Operations
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Continuous Does Not Mean Uninterrupted
        </h2>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <h3 className="text-lg font-bold text-white">
              Trading Availability
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              A contract without expiration can still have
              scheduled trading hours, maintenance periods
              or temporary trading suspensions.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Product Availability
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Exchanges may suspend or discontinue products
              according to their rules. Open positions also
              remain subject to applicable account requirements.
            </p>
          </div>
        </div>
      </section>

      {/* FINAL EXPLANATION */}
      <section className="mt-6 border-t border-white/10 px-2 py-5">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Important to Understand
        </p>

        <p className="mt-2 text-sm leading-6 text-zinc-400">
          A contract trading at a premium or discount does not
          establish where its price will move next. Reference
          prices describe different aspects of the market,
          not guaranteed future outcomes.
        </p>
      </section>
    </>
  );
}
