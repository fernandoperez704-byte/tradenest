import Link from "next/link";

type ContractExpirationRolloverLessonProps = {
  onBack?: () => void;
};

export default function ContractExpirationRolloverLesson({
  onBack,
}: ContractExpirationRolloverLessonProps) {
  return (
    <>
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-black sm:text-4xl">
            Contract Expiration &amp; Rollover
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Understand contract maturities, rollover mechanics
            and how continuous futures markets are represented.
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
            src="/market-education/contract-expiration-rollover.png"
            alt="June and September calendar gateways representing consecutive contract maturities"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent" />
        </div>

        <div className="px-1 py-8 md:px-2">
          <h2 className="text-2xl font-black">
            The Lifecycle of a Dated Contract
          </h2>

          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
            Dated futures contracts are often identified using
            a product symbol followed by characters representing
            their contract month and year. These identifiers
            distinguish separate maturities of the same product.
          </p>

          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
            In a commonly used futures month-code convention,
            M represents June and U represents September.
            Contract symbol formats can vary between exchanges
            and trading platforms.
          </p>
        </div>
      </section>

      {/* CONTRACT DATES */}
      <section className="mt-4 border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Contract Calendar
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Important Dates in a Futures Contract
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Several deadlines may apply to a dated futures
          contract. These dates are not necessarily identical
          and depend on the instrument's specifications.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          <div>
            <h3 className="text-lg font-bold text-white">
              First Notice Day
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              For certain physically deliverable futures,
              this is the first date on which delivery notices
              may be issued. Delivery-related obligations can
              arise before the final trading deadline.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Last Trading Day
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              The final day on which trading is permitted for
              the particular contract. Brokers may impose
              earlier position-closing deadlines.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Final Settlement
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              The stage at which remaining contract obligations
              are settled according to the exchange's rules.
              Its timing depends on the settlement methodology.
            </p>
          </div>
        </div>
      </section>

      {/* ROLLOVER */}
      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Contract Rollover
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Transferring Exposure to a Later Maturity
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          A rollover consists of closing an existing contract
          position and establishing a separate position in
          a later maturity. The expiration date of the original
          contract is not extended.
        </p>

        <svg
          viewBox="0 0 360 142"
          className="mx-auto mt-8 h-auto w-full max-w-[640px]"
          role="img"
          aria-label="An earlier futures position is closed at rollover and a later maturity position is opened. The earlier contract expires separately."
        >
          <text
            x="24"
            y="17"
            fontSize="12"
            fontWeight="700"
            fill="#ffffff"
          >
            Earlier maturity
          </text>

          <line
            x1="24"
            y1="38"
            x2="174"
            y2="38"
            stroke="#64748b"
            strokeWidth="2.5"
          />

          <line
            x1="174"
            y1="38"
            x2="260"
            y2="38"
            stroke="#475569"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />

          <circle cx="174" cy="38" r="6" fill="#64748b" />

          <circle
            cx="260"
            cy="38"
            r="4"
            stroke="#64748b"
            fill="#000000"
          />

          <text
            x="260"
            y="25"
            fontSize="10"
            fill="#a1a1aa"
            textAnchor="middle"
          >
            Expiration
          </text>

          <path
            d="M174 48 V89 M168 81 L174 89 L180 81"
            stroke="#22d3ee"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          <text
            x="185"
            y="70"
            fontSize="12"
            fontWeight="700"
            fill="#22d3ee"
          >
            Rollover
          </text>

          <line
            x1="95"
            y1="101"
            x2="174"
            y2="101"
            stroke="#164e63"
            strokeWidth="1.5"
            strokeDasharray="5 5"
          />

          <line
            x1="174"
            y1="101"
            x2="336"
            y2="101"
            stroke="#22d3ee"
            strokeWidth="2.5"
          />

          <circle
            cx="174"
            cy="101"
            r="6"
            fill="#22d3ee"
          />

          <text
            x="336"
            y="123"
            fontSize="12"
            fontWeight="700"
            fill="#ffffff"
            textAnchor="end"
          >
            Later maturity
          </text>
        </svg>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          The solid lines represent open positions, while
          the dotted segments illustrate contract availability
          outside those positions. The timing is illustrative
          and depends on the applicable contract specifications.
        </p>
      </section>

      {/* CALENDAR SPREAD */}
      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Calendar Spreads
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Understanding Prices Across Maturities
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Contracts referencing the same underlying asset may
          trade at different prices because their settlement
          dates are different. A calendar spread represents
          the price relationship between two contract maturities.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <h3 className="text-lg font-bold text-white">
              Earlier Contract
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Hypothetical price of the existing maturity.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              $100.00
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Later Contract
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Hypothetical price of the next maturity.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              $103.00
            </p>
          </div>
        </div>

        <p className="mt-6 text-lg font-bold text-white">
          Price difference: $3.00 per quoted unit
        </p>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          The price difference alone is not a realized
          trading loss or gain. The result from closing the
          earlier position depends on its original entry price,
          previous settlements and applicable costs.
        </p>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Executing rollover transactions separately can create
          temporary changes in exposure. Where available,
          calendar spread orders allow the two contract legs
          to be executed together.
        </p>
      </section>

      {/* CONTINUOUS FUTURES */}
      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Historical Market Data
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Understanding Continuous Futures Charts
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          A continuous futures chart combines price histories
          from successive contract maturities to represent a
          longer market history. The chart provider determines
          when the underlying contract changes.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <h3 className="text-lg font-bold text-white">
              Unadjusted History
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Retains the selected contracts' recorded prices.
              Switching maturities can create a visible price
              gap that does not represent movement in one
              continuously held contract.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Back-Adjusted History
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Adjusts earlier historical prices to reduce
              discontinuities caused by contract changes.
              The adjusted values may differ from the prices
              actually traded during those earlier periods.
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
          A continuous futures chart is a constructed historical
          series, not a single contract that remains open forever.
          Its displayed contract changes and adjusted prices
          should not be interpreted as actual position returns.
        </p>
      </section>
    </>
  );
}
