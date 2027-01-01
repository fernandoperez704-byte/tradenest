import Link from "next/link";

type FundingRatesLessonProps = {
  onBack?: () => void;
};

export default function FundingRatesLesson({
  onBack,
}: FundingRatesLessonProps) {
  return (
    <>
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-black sm:text-4xl">
            Funding Rates
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Understand how funding rates are determined,
            calculated and accumulated in perpetual futures markets.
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
            src="/market-education/funding-rates.png"
            alt="Hourglass, percentage symbol and coins representing periodic funding payments"
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent" />
        </div>

        <div className="px-1 py-8 md:px-2">
          <h2 className="text-2xl font-black">
            The Funding Mechanism
          </h2>

          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
            Funding introduces a financial adjustment to open
            perpetual futures positions. Unlike a transaction fee
            associated with an executed trade, a funding payment
            can occur while the position remains open.
          </p>

          <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
            The actual amount depends on the applicable funding
            rate, position valuation and the exchange's payment
            methodology.
          </p>
        </div>
      </section>

      {/* RATE CALCULATION */}
      <section className="mt-4 border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Rate Calculation
        </p>

        <h2 className="mt-2 text-2xl font-black">
          What Determines the Funding Rate?
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          The funding calculation can combine several components
          according to the exchange's published methodology.
          These components determine the rate applied to a
          particular funding period.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          <div>
            <h3 className="text-lg font-bold text-white">
              Premium Component
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Measures the relationship between the contract
              market and its underlying reference. Calculations
              may use averaged price observations rather than
              one individual trade.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Interest Component
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Some funding models incorporate a financing
              or interest adjustment in addition to the
              premium component.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Rate Adjustments
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Upper and lower funding limits may restrict the
              final rate. Some models also incorporate previous
              funding rates to reduce abrupt changes between
              calculation periods.
            </p>
          </div>
        </div>
      </section>

      {/* PAYMENT EXAMPLE */}
      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Funding Calculation
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Calculating a Funding Payment
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          For a simplified linear contract, assume a position
          value of $2,500 and a funding rate of 0.04% applicable
          to one complete funding period.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <h3 className="text-lg font-bold text-white">
              Payment Amount
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Multiply the applicable position value by the
              funding rate expressed as a decimal.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              $2,500 x 0.0004 = $1.00
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Account Adjustment
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Under the usual funding convention, the positive
              rate results in a debit for the long position
              and a credit for the short position.
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              Long: -$1.00 / Short: +$1.00
            </p>
          </div>
        </div>

        <p className="mt-7 text-xs leading-6 text-zinc-500">
          This example assumes a fixed position value for one
          complete funding period. Exchange-specific valuation,
          timing and accrual rules may produce different results.
        </p>
      </section>

      {/* PAYMENT SCHEDULES */}
      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Payment Timing
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Funding Intervals and Settlement
        </h2>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <h3 className="text-lg font-bold text-white">
              Scheduled Funding
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Some exchanges determine funding eligibility
              according to open positions at scheduled payment
              times. Intervals may differ between instruments.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Continuous Accrual
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Other models accumulate funding according to
              the time a position remains open. The accumulated
              amount may be settled into the cash balance
              separately at a later time.
            </p>
          </div>
        </div>

        <p className="mt-5 max-w-4xl text-sm leading-7 text-zinc-400">
          A rate quoted for one hour cannot be compared directly
          with a rate quoted for eight hours without accounting
          for the different time periods.
        </p>
      </section>

      {/* ACCUMULATED FUNDING */}
      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Accumulated Funding
        </p>

        <h2 className="mt-2 text-2xl font-black">
          When Funding Rates Change
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Consider the same hypothetical long position of
          $2,500 held through three funding periods, assuming
          its position value remains unchanged.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          <div>
            <h3 className="text-lg font-bold text-white">
              First Period
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Funding rate: +0.04%
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              -$1.00
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Second Period
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Funding rate: +0.02%
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              -$0.50
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Third Period
            </h3>

            <p className="mt-3 text-sm leading-7 text-zinc-400">
              Funding rate: -0.01%
            </p>

            <p className="mt-4 text-lg font-bold text-cyan-300">
              +$0.25
            </p>
          </div>
        </div>

        <p className="mt-8 text-lg font-bold text-white">
          Total Funding: -$1.25
        </p>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Funding received in the third period offsets part
          of the earlier payments. Actual accumulated funding
          can also change when position valuations or quantities
          change between payment periods.
        </p>
      </section>

      {/* FINAL EXPLANATION */}
      <section className="mt-6 border-t border-white/10 px-2 py-5">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Important to Understand
        </p>

        <p className="mt-2 text-sm leading-6 text-zinc-400">
          A displayed funding rate is not a guaranteed future
          return. Rates can change, and funding received does
          not eliminate losses from adverse price movements.
        </p>
      </section>
    </>
  );
}
