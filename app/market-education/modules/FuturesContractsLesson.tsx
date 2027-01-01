import Link from "next/link";

type FuturesContractsLessonProps = {
  onBack?: () => void;
};

export default function FuturesContractsLesson({
  onBack,
}: FuturesContractsLessonProps) {
  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-black sm:text-4xl">
            Futures Contracts
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Understand how futures contracts are structured,
            standardized, quoted, valued and settled.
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
          src="/market-education/futures-contracts.png"
          alt="Financial futures markets"
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent" />
      </div>

      <div className="px-1 py-8 md:px-2">
        <h2 className="text-2xl font-black">
          The Structure of a Futures Contract
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Futures exchanges establish predetermined contract terms
          so participants can trade standardized instruments.
          These terms define what each contract represents and
          how its financial obligations are calculated.
        </p>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Two futures products can reference the same underlying
          market while representing different quantities, price
          increments and settlement obligations. Understanding these
          differences requires looking beyond the quoted price.
        </p>
      </div>
      </section>

      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Standardization
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Contract Specifications
        </h2>

        <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          {[
            ["Contract unit", "Products referencing the same underlying asset can represent different standardized quantities per contract."],
            ["Multiplier", "A fixed monetary amount used to convert quoted index points or other financial measurements into contract value."],
            ["Quote convention", "The unit and currency in which the contract price is displayed."],
            ["Minimum tick", "With a tick size of $0.05, prices can move from $50.00 to $50.05, but $50.03 would not be a valid quoted increment."],
            ["Trading session", "The hours during which orders may be accepted and executed under the exchange rules."],
            ["Price limits", "Some exchanges restrict how far a contract price can move under specified market conditions. These limits depend on the product and exchange rules."]
          ].map(([title, text]) => (
            <div key={title}>
              <h3 className="text-lg font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-7 text-zinc-400">
                {text}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Contract Pricing
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Contract Value and Tick Value
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Identical quoted prices do not necessarily represent
          identical financial exposure. Contract specifications
          determine what a price or tick movement means in money.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-12">
          <div>
            <h3 className="text-lg font-bold text-white">Notional Value</h3>
            <p className="mt-3 text-sm leading-7 text-zinc-400">
              For a linear contract quoted per unit, multiply the contract quantity by its quoted price.
            </p>
            <p className="mt-4 text-sm font-bold text-cyan-300">
              100 x $50 = $5,000
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">Tick Value</h3>
            <p className="mt-3 text-sm leading-7 text-zinc-400">
              For the same linear contract, multiply its quantity by the minimum permitted price change.
            </p>
            <p className="mt-4 text-sm font-bold text-cyan-300">
              100 x $0.05 = $5
            </p>
          </div>
        </div>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          In this hypothetical linear contract, one price tick
          represents a $5 change in contract value. For three
          contracts, the same movement represents $15. The direction
          of the position determines whether the change is favorable
          or unfavorable.
        </p>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Notional value is not the same as the amount deposited
          to maintain a position. More complex contract structures
          may use different valuation formulas.
        </p>
      </section>

      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Settlement
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Settlement and Contract Obligations
        </h2>

        <div className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
          <div>
            <h3 className="text-lg font-bold text-white">
              Physical Delivery
            </h3>
            <p className="mt-2 text-sm leading-7 text-zinc-400">
              Deliverable commodity contracts may specify acceptable
              asset grades, approved delivery locations and delivery
              periods. Eligible outstanding positions are fulfilled
              according to these requirements.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Cash Settlement
            </h3>
            <p className="mt-2 text-sm leading-7 text-zinc-400">
              The exchange uses a defined settlement methodology
              to calculate the final financial obligation. This
              may reference a benchmark or index value that differs
              from the last traded futures price.
            </p>
          </div>

          <div>
            <h3 className="text-lg font-bold text-white">
              Daily Settlement
            </h3>
            <p className="mt-2 text-sm leading-7 text-zinc-400">
              Exchange-cleared dated futures generally calculate
              gains and losses using official daily settlement
              prices. These amounts are credited or debited through
              marking to market while the contract remains open.
              Daily settlement does not mean the contract has expired.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 px-1 py-8 md:px-2">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Contract Comparison
        </p>

        <h2 className="mt-2 text-2xl font-black">
          Comparing Two Futures Contracts
        </h2>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          Imagine two hypothetical futures contracts tracking the
          same asset at $50 per unit. One represents 100 units,
          while the other represents 10 units. Their quoted prices
          are identical, but their notional values are $5,000
          and $500 respectively.
        </p>

        <p className="mt-3 max-w-4xl text-sm leading-7 text-zinc-400">
          If both contracts have a minimum price increment of $0.05,
          one tick represents $5 for the larger contract and $0.50
          for the smaller contract. The same market movement
          therefore produces different monetary changes.
        </p>
      </section>

      <section className="mt-6 border-t border-white/10 px-2 py-5">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-400">
          Important to Understand
        </p>

        <p className="mt-2 text-sm leading-6 text-zinc-400">
          Futures obligations are governed by their published
          contract terms. Products referencing the same asset are
          not necessarily interchangeable, and losses can be substantial.
        </p>

      </section>
    </>
  );
}
