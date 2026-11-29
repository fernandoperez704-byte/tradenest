"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type ProtectingCapitalLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function ProtectingCapitalLesson({
  isCompleted,
  onComplete,
}: ProtectingCapitalLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="risk"
      title="Protecting Your Capital"
      description="Understand how capital preservation, position sizing, stop losses, and exposure management help traders control financial risk."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Capital Preservation",
          heading: "Understanding Capital Preservation",
          image: "/learn/risk/protecting-your-capital.webp",
          imageAlt: "Understanding trading capital and capital preservation",
          paragraphs: [
            "Trading capital is the money allocated to buying and selling financial assets. Unlike guaranteed savings, capital exposed to financial markets can increase or decrease in value.",

            "Financial markets operate under uncertainty. Even experienced traders encounter losses because no analysis or trading strategy can accurately predict every market movement.",

            "Risk management is the process of identifying potential financial losses and establishing limits on how much capital is exposed to those losses.",

            "Capital preservation does not mean avoiding every losing trade. It means controlling losses so that individual trades or unfavorable market conditions do not cause excessive damage to the trading account.",

            "Traders should distinguish trading capital from money needed for essential living expenses, emergencies, and other financial responsibilities.",

            "Protecting capital allows traders to remain financially capable of participating in future opportunities while continuing to develop their knowledge and experience.",
          ],
        },

        {
          label: "Position Sizing",
          heading: "Understanding Position Sizing",
          image: "/learn/risk/small-risk-vs-big-risk.webp",
          imageAlt: "Comparison of small and large spot positions and their impact on account value",
          paragraphs: [
            "Position sizing determines how much capital a trader allocates to an individual trade. The amount invested directly influences how much money can be gained or lost when the asset price changes.",

            "For example, a trader with a $1,000 account may allocate $50 to a spot purchase, representing 5% of the account, or $500, representing 50% of the account.",

            "If the asset price declines by 10%, the $50 position loses $5 in value, while the $500 position loses $50. The same market movement produces different financial consequences because the position sizes are different.",

            "Position value and planned account risk are not the same. Position value represents the amount allocated to a trade, while planned risk represents the estimated financial loss under the intended exit conditions.",

            "Traders can estimate an appropriate spot position size by dividing their planned financial risk by the percentage distance between their entry price and intended stop loss.",

            "For example, if a trader establishes a planned risk of $10 and a stop loss 2% below the entry price, the calculated position value would be $500 before trading fees and potential slippage.",

            "Position sizing should reflect available capital, market conditions, and acceptable financial risk. Larger positions increase exposure, while smaller positions reduce the financial impact of equivalent price movements.",
          ],
        },

        {
          label: "Loss Management",
          heading: "Understanding Stop Loss Protection",
          image: "/learn/risk/stop-loss-protection.webp",
          imageAlt: "Visual example of stop loss placement and planned trading risk",
          paragraphs: [
            "A stop loss is an order designed to initiate the closing of a position when the market reaches a specified trigger price.",

            "For a long position, a protective stop loss is generally placed below the current market price. For a short position, it is generally placed above the current market price.",

            "Traders can use relevant price levels and market structure to identify where their original trade idea may no longer be valid.",

            "A stop loss placed too close to the entry may trigger during ordinary price fluctuations, while one placed too far away may expose the trader to unnecessary losses. Stop loss placement should reflect market conditions and the point at which the original trade idea becomes invalid.",

            "A stop-market order becomes a market order when triggered, prioritizing execution. A stop-limit order becomes a limit order when triggered, providing price control but introducing the possibility that the position may remain open.",

            "A stop loss does not guarantee that a position will close at its trigger price. Price gaps, rapid market movements, and limited liquidity can cause actual losses to exceed planned losses.",

            "Stop loss protection should therefore be used together with appropriate position sizing rather than treated as a guarantee against financial loss.",
          ],
        },

        {
          label: "Drawdown",
          heading: "Understanding Drawdown and Recovery",
          image: "/learn/risk/one-bad-trade.webp",
          imageAlt: "Comparison of capital losses and the percentage gains required for recovery",
          paragraphs: [
            "Drawdown measures the decline in account value from a previous peak. It helps traders understand how much capital has been lost during an unfavorable trading period.",

            "For example, if an account reaches $1,000 and later declines to $800, the account has experienced a drawdown of 20%.",

            "Recovering from that loss requires earning $200 on the remaining $800, which represents a gain of 25%, not 20%.",

            "A 10% loss requires approximately an 11.1% gain to recover. A 50% loss requires a 100% gain on the remaining capital to return to the previous account value.",

            "Consecutive losses can also produce significant drawdowns. For example, five consecutive losses of 2% of the remaining account balance would reduce a $1,000 account to approximately $903.92 before trading costs.",

            "As drawdown increases, the percentage gain required for recovery becomes larger. This makes controlling losses important even when individual trading opportunities appear promising.",

            "Monitoring drawdown helps traders evaluate whether their current risk exposure remains consistent with their financial limits.",
          ],
        },

        {
          label: "Capital Protection Framework",
          heading: "Building a Capital Protection Framework",
          image: "/learn/risk/protecting-capital-pyramid.webp",
          imageAlt: "Four levels of capital protection and account risk management",
          paragraphs: [
            "Protecting a trading account requires a structured approach to managing financial risk. Capital protection should be a continuous process rather than a decision made only when a trade begins to lose money.",

            "The foundation of capital protection is establishing financial boundaries. Traders should determine how much capital they can afford to expose to financial markets and establish limits before participating.",

            "Managing individual risk involves controlling the financial exposure of each trade through appropriate position sizing and planned exit conditions.",

            "Managing total exposure requires considering all open positions together. Several positions may appear manageable individually but create significant combined risk, particularly when their assets respond similarly to market conditions.",

            "Preserving capital over time requires monitoring account performance, respecting daily loss limits, and evaluating drawdown. When established risk limits are reached, traders should stop increasing exposure and reassess their trading activity.",

            "There is no universal risk percentage or protection framework suitable for every trader. Financial boundaries should reflect personal circumstances, available capital, trading experience, and market conditions.",

            "The objective of capital protection is to maintain financial stability and the ability to participate in future opportunities. Managing risk does not guarantee profitability, but it can help reduce the financial impact of unfavorable market conditions.",
          ],
        },
      ]}

      questions={[
        "Why is capital preservation important?",
        "What is the difference between position value and planned risk?",
        "How do traders calculate position size?",
        "How does stop loss distance affect position size?",
        "Why might a stop loss execute at a different price?",
        "What is account drawdown?",
        "Why does recovering from a large loss require a larger percentage gain?",
        "How do multiple open positions affect total account risk?",
      ]}
    />
  );
}