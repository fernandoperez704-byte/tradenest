"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type CandlestickBasicsLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function CandlestickBasicsLesson({
  isCompleted,
  onComplete,
}: CandlestickBasicsLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="candlesticks"
      title="Candlestick Basics"
      description="Learn how candlesticks are formed, what their bodies and wicks represent, and how to read price movement on a trading chart."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Price Action",
          heading: "Understanding Candlesticks",
          image: "/learn/candlesticks/candlestick-basics.webp",
          imageAlt: "How price movement forms a candlestick",
          paragraphs: [
            "Candlestick charting originated in Japanese rice markets as a method of recording and interpreting price movements. Today, candlestick charts are widely used across stocks, cryptocurrencies, forex, and other financial markets.",

            "A candlestick is a visual representation of price movement during a specific period of time. Instead of displaying every individual price change, it summarizes trading activity using four important prices, commonly known as OHLC: Open, High, Low, and Close.",

            "The opening price is the first traded price during the period. The high and low represent the highest and lowest traded prices, while the closing price is the final traded price during that period.",

            "For example, if an asset opens at $100, reaches a high of $108, falls to a low of $97, and closes at $105, a single candlestick represents all four of these prices.",

            "The rectangular portion of a candlestick is called the body, while the thin lines that may extend above and below it are called wicks.",

            "On a five-minute chart, each candlestick represents five minutes of trading activity. When that period ends, the candle closes and the next trading period begins.",

            "Candlestick charts allow traders to observe price direction, price ranges, and changes in market behavior without following every individual transaction. However, a completed candlestick does not reveal the exact sequence of price movements that occurred during its formation.",
          ],
        },

        {
          label: "Candle Direction",
          heading: "Bullish vs Bearish Candlesticks",
          image: "/learn/candlesticks/bullish-vs-bearish-candle.webp",
          imageAlt: "Comparison of bullish and bearish candle direction and body sizes",
          paragraphs: [
            "A bullish candlestick forms when the closing price is higher than the opening price. It is commonly displayed in green, with the opening price at the bottom of the body and the closing price at the top.",

            "A bearish candlestick forms when the closing price is lower than the opening price. It is commonly displayed in red, with the opening price at the top of the body and the closing price at the bottom.",

            "When the opening and closing prices are equal, the candle has no measurable body height, even though price may have moved significantly during that period.",

            "Green and red are common color conventions, but trading platforms may allow traders to customize candle colors. Candle direction is determined by the relationship between the opening and closing prices, not by its color alone.",

            "The size of the candle body represents the difference between its opening and closing prices. A larger body indicates greater net price movement, while a smaller body indicates that price closed closer to where it opened.",

            "Comparing candle bodies on the same chart and timeframe helps traders recognize changes in directional price movement. A large body does not necessarily indicate high trading volume.",

            "A bullish or bearish candlestick describes what happened during a specific period. It does not establish the direction of the entire market or predict what will happen next.",
          ],
        },

        {
          label: "Price Range",
          heading: "Understanding Candlestick Wicks",
          image: "/learn/candlesticks/long-wick-rejection.webp",
          imageAlt: "Upper and lower candlestick wicks and total price range",
          paragraphs: [
            "Candlestick wicks, sometimes called shadows, represent prices reached beyond the opening and closing prices during a trading period.",

            "An upper wick extends from the top of the candle body to the highest traded price, while a lower wick extends from the bottom of the body to the lowest traded price.",

            "A candlestick may have two wicks, one wick, or no wicks. A wick is absent when the highest or lowest price coincides with the corresponding edge of the candle body.",

            "The distance between the highest and lowest prices represents the candle's total price range, which includes both the body and any wicks.",

            "For example, if a candle opens at $100, reaches a high of $108, falls to a low of $97, and closes at $105, its body measures $5, its upper and lower wicks each measure $3, and its total price range measures $11.",

            "Comparing wick lengths with body size helps traders understand how much price fluctuated beyond its net directional movement.",

            "Long wicks may indicate difficulty maintaining higher or lower prices, but they can also result from temporary volatility. A wick alone does not confirm a market reversal.",
          ],
        },

        {
          label: "Practical Application",
          heading: "Reading Candlesticks Together",
          image: "/learn/candlesticks/candles-tell-a-story.webp",
          imageAlt: "Reading consecutive candlesticks on a trading chart",
          paragraphs: [
            "A candlestick chart displays price movement in chronological order from left to right. The horizontal axis represents time, while the vertical axis represents price.",

            "Each candlestick represents a separate trading period. Older candles appear on the left, while the most recent trading activity appears on the right.",

            "When a candlestick closes, the next candlestick begins recording price movement for a new trading period. In continuously traded markets, the next opening price is often equal or close to the previous closing price.",

            "For example, if a five-minute candle closes at $60,250, the next candle may open at $60,250 and begin forming its own body and wicks. Opening prices can differ from previous closing prices when price gaps occur.",

            "Reading consecutive candlesticks allows traders to follow how price movement develops from one trading period to the next by comparing opening prices, closing prices, body sizes, and wick lengths.",

            "An active candlestick can change its color, body size, and wick length before its trading period ends. A completed candle provides the final record of price movement during that period.",

            "Use the TradeNestX simulator to follow an active candlestick from its opening to its closing, compare it with previous candles, and practice reading the chart's price and time axes.",

            "Candlestick charts summarize historical and current price behavior. They provide valuable information for market analysis but cannot guarantee future price movements.",
          ],
        },
      ]}

      questions={[
        "How is a candlestick formed?",
        "What do open, high, low, and close mean?",
        "What is the difference between bullish and bearish candles?",
        "What does the size of a candle body represent?",
        "What do upper and lower wicks represent?",
        "What is the difference between candle body size and total price range?",
        "Why can an active candlestick change its appearance?",
        "How does one candlestick connect to the next?",
      ]}
    />
  );
}