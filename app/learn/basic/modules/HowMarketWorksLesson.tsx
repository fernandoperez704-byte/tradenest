"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type HowMarketWorksLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function HowMarketWorksLesson({
  isCompleted,
  onComplete,
}: HowMarketWorksLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="market"
      title="How The Market Works"
      description="Understand how financial markets operate, how buyers and sellers interact, and why market prices change."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Market Fundamentals",
          heading: "How Financial Markets Operate",
          image: "/learn/market/how-market-works.webp",
          imageAlt: "How financial markets connect buyers and sellers",
          paragraphs: [
            "Financial markets developed to provide an organized way for participants to exchange assets, raise capital, and transfer financial risk.",

            "Today, many financial transactions take place through electronic trading systems that connect buyers and sellers.",

            "Market participants submit orders indicating what they want to buy or sell. A transaction occurs when compatible buying and selling orders are matched.",

            "For example, when a buyer agrees to purchase an asset from a seller at $100, that transaction establishes a traded price of $100.",

            "As new transactions occur at different prices, the market price changes. Trading charts display the history of these price movements.",
          ],
        },

        {
          label: "Market Participants",
          heading: "Understanding Buyers",
          image: "/learn/market/buyers.webp",
          imageAlt: "Visual example of buyers purchasing an asset",
          paragraphs: [
            "Buyers enter financial markets for different reasons. Some want to own an asset for long-term investment, while others seek to benefit from short-term price movements or close existing short positions.",

            "A buyer can accept an available selling price or submit an order at a preferred price and wait for a seller.",

            "For example, if an asset is offered at $100 and a buyer accepts that price, a transaction can occur at $100.",

            "Not every buyer expects prices to rise. Understanding why participants buy helps traders recognize that market activity can have different motivations.",
          ],
        },

        {
          label: "Market Participants",
          heading: "Understanding Sellers",
          image: "/learn/market/sellers.webp",
          imageAlt: "Visual example of sellers exchanging an asset",
          paragraphs: [
            "Sellers enter financial markets to exchange assets, realize profits, reduce financial exposure, or close existing positions. Some instruments also allow traders to open short positions.",

            "A seller can accept an available buying price or submit an order at a preferred price and wait for a buyer.",

            "For example, if a buyer offers $99 for an asset and a seller accepts that price, a transaction can occur at $99.",

            "Selling does not necessarily indicate a negative expectation about an asset. Participants may sell for personal, financial, or strategic reasons.",
          ],
        },

        {
          label: "Market Liquidity",
          heading: "Understanding Market Liquidity",
          image: "/learn/market/liquidity.webp",
          imageAlt: "Comparison of high and low market liquidity",
          paragraphs: [
            "Market liquidity develops as participants place orders to buy and sell assets. Liquidity describes how easily an asset can be traded without significantly affecting its price.",

            "An order book displays available buying and selling orders, including their prices and quantities. Buy orders are known as bids, while sell orders are known as asks.",

            "The highest available buying price is called the best bid, and the lowest available selling price is called the best ask. The difference between these prices is known as the spread.",

            "High-liquidity markets generally have larger available order quantities near the current price and narrower spreads, making transactions easier to execute.",

            "Low-liquidity markets generally have smaller available order quantities and wider spreads. Transactions may execute at less favorable prices or cause larger price movements.",

            "Traders can examine the spread and available order quantities to evaluate market liquidity before entering or exiting a position. However, liquidity can change rapidly as orders are added, executed, or canceled.",
          ],
        },

        {
          label: "Price Movement",
          heading: "Why Market Prices Change",
          image: "/learn/market/buyers-vs-sellers.webp",
          imageAlt: "Visual example of upward, downward, and sideways price movement",
          paragraphs: [
            "Market prices change as participants adjust their orders in response to new information, expectations, and changing financial conditions.",

            "When aggressive buying consumes available selling orders, subsequent transactions may occur at progressively higher prices.",

            "When aggressive selling consumes available buying orders, subsequent transactions may occur at progressively lower prices.",

            "When buying and selling activity remains relatively balanced, prices may fluctuate within a limited range, producing sideways movement.",

            "Every completed transaction has both a buyer and a seller. Price direction depends on how their orders interact, not simply on the number of buyers or sellers.",

            "The size and speed of price fluctuations are associated with market volatility. Rapid price changes can increase trading uncertainty and financial risk.",
          ],
        },
      ]}

      questions={[
        "How do financial markets operate?",
        "How is a market price established?",
        "Why do participants buy assets?",
        "Why do participants sell assets?",
        "What is market liquidity?",
        "How does low liquidity affect trading?",
        "Why do market prices move up or down?",
        "Why does the market sometimes move sideways?",
      ]}
    />
  );
}