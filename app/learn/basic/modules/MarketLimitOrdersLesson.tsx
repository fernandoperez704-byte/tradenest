"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type MarketLimitOrdersLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function MarketLimitOrdersLesson({
  isCompleted,
  onComplete,
}: MarketLimitOrdersLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="orders"
      title="Market vs Limit Orders"
      description="Understand how trading orders work, how they are executed, and when to prioritize execution speed or price control."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Order Execution",
          heading: "Understanding Market Orders",
          image: "/learn/orders/market-order.webp",
          imageAlt: "Visual example of market order execution",
          paragraphs: [
            "A trading order is an instruction submitted to a trading platform to buy or sell an asset under specified conditions. Different order types allow traders to control how their transactions are executed.",

            "A market order instructs the trading platform to buy or sell at the best available prices, prioritizing execution rather than a specific price.",

            "When a market buy order is submitted, it executes against available sell orders. A market sell order executes against available buy orders.",

            "For example, if two units are available at $100 and another three units are available at $101, a market order to buy five units would execute at an average price of $100.60, assuming those orders remain available.",

            "The average execution price is calculated by dividing the total transaction value by the total quantity executed. In this example, the total cost is $503 divided by five units, resulting in an average price of $100.60 per unit before trading fees.",

            "The difference between the expected execution price and the actual execution price is known as slippage. Slippage can become more significant during rapid price movements or when liquidity is limited.",

            "Market orders are useful when execution is the priority. However, they do not guarantee a specific price or immediate and complete execution under all market conditions.",
          ],
        },

        {
          label: "Price Control",
          heading: "Understanding Limit Orders",
          image: "/learn/orders/limit-order.webp",
          imageAlt: "Visual example of a pending buy limit order",
          paragraphs: [
            "Limit orders allow traders to establish an acceptable execution price instead of accepting whatever price is currently available.",

            "A buy limit order specifies the maximum price a trader is willing to pay, while a sell limit order specifies the minimum price a trader is willing to accept.",

            "For example, if an asset is trading at $100, a buy limit order placed at $95 can only execute at $95 or lower. A sell limit order placed at $105 can only execute at $105 or higher.",

            "A limit order may execute immediately if an acceptable price is already available. Otherwise, it may remain in the order book until matching orders become available, it expires, or it is canceled.",

            "A partial fill occurs when only part of the requested order quantity is executed. For example, if a trader submits an order for ten units but only four are available for execution, the remaining six may stay unfilled.",

            "Limit orders provide control over the acceptable execution price, but reaching that price does not guarantee execution. Available liquidity and order priority determine whether the order can be filled.",
          ],
        },

        {
          label: "Practical Application",
          heading: "Choosing Between Market and Limit Orders",
          image: "/learn/orders/market-vs-limit.webp",
          imageAlt: "Visual comparison of market and limit order execution",
          paragraphs: [
            "Choosing an order type depends on whether completing the transaction or controlling the execution price is more important to the trader.",

            "A market order may be appropriate when entering or exiting a position promptly is the priority and the trader is willing to accept the available execution prices.",

            "A limit order may be appropriate when a trader has established a specific entry or exit price and is willing to accept the possibility that the transaction may not occur.",

            "During rapidly changing market conditions, a market order may execute at an unfavorable price, while a limit order may remain unfilled as the market moves away.",

            "Neither order type is universally better. Traders should understand the execution requirements of their planned transactions and practice both order types in a trading simulator before risking real capital.",
          ],
        },
      ]}

      questions={[
        "How does a market order work?",
        "How does a limit order work?",
        "What is the difference between market and limit orders?",
        "What causes slippage?",
        "How is the average execution price calculated?",
        "Why might a limit order remain unfilled?",
        "What is a partial fill?",
        "When should traders consider market or limit orders?",
      ]}
    />
  );
}