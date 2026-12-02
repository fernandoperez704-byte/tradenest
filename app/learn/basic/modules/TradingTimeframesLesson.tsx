"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type TradingTimeframesLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function TradingTimeframesLesson({
  isCompleted,
  onComplete,
}: TradingTimeframesLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="timeframes"
      title="Trading Timeframes"
      description="Learn how trading timeframes work, how price movement is grouped into different intervals, and how to read and navigate timeframes on a trading chart."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Chart Fundamentals",
          heading: "Understanding Trading Timeframes",
          image: "/learn/timeframes/trading-timeframes.webp",
          imageAlt: "Common trading chart timeframes and their duration",
          paragraphs: [
            "Financial markets generate price information as transactions occur. Trading timeframes organize this information into specific time intervals, making price movement easier to display and interpret on a chart.",

            "A trading timeframe determines the duration represented by each candlestick. For example, each candle on a 5-minute chart represents five minutes of trading activity, while each candle on a daily chart represents one trading day or daily interval.",

            "Common chart timeframes include 1 minute, 5 minutes, 15 minutes, 30 minutes, 1 hour, 4 hours, 1 day, 1 week, and 1 month. Available timeframes may vary between trading platforms.",

            "Timeframes are commonly abbreviated on trading charts. For example, 5m represents five minutes, 1h represents one hour, and 1D represents one day.",

            "A timeframe determines how price information is organized on the chart. It does not determine how long a trader must hold a position.",

            "Different timeframes allow the same market activity to be viewed at different levels of detail without changing the underlying market transactions.",
          ],
        },

        {
          label: "Candle Formation",
          heading: "How Timeframes Form Candlesticks",
          image: "/learn/timeframes/1m-vs-1h.webp",
          imageAlt: "Four consecutive 15-minute candles forming one hourly candlestick",
          paragraphs: [
            "Candlesticks on different timeframes are created from the same underlying market price information, grouped into different time intervals.",

            "For example, four consecutive 15-minute candles within the same hourly interval represent the price activity contained in one 1-hour candle.",

            "The opening price of the hourly candle comes from the opening price of the first 15-minute candle, while its closing price comes from the closing price of the final 15-minute candle.",

            "The highest price reached across all four candles becomes the high of the hourly candle, while the lowest price becomes its low.",

            "The resulting hourly candle may appear very different from the individual 15-minute candles because it summarizes their combined price movement rather than displaying each fluctuation separately.",

            "The same principle applies to other aligned time intervals. For example, twelve 5-minute candles represent one hour of price activity in a continuously traded market.",

            "A higher-timeframe candle continues developing until its own trading interval ends, even while several lower-timeframe candles open and close within that interval.",
          ],
        },

        {
          label: "Timeframe Comparison",
          heading: "Lower vs Higher Timeframes",
          image: "/learn/timeframes/market-noise.webp",
          imageAlt: "Comparison of the same market activity on lower and higher timeframes",
          paragraphs: [
            "Lower timeframes divide market activity into shorter intervals, displaying more individual price fluctuations within a given period.",

            "Higher timeframes group market activity into longer intervals, providing a more summarized view of price movement.",

            "For example, during four hours of continuous trading, a 5-minute chart contains 48 completed candles, a 15-minute chart contains 16 candles, and a 1-hour chart contains four candles when the intervals are aligned.",

            "Short-term price fluctuations that may not represent meaningful changes over a longer period are often described as market noise. These fluctuations are more individually visible on lower timeframes.",

            "Higher timeframes do not remove these price fluctuations from the market. They summarize them within fewer candles, retaining the opening, closing, highest, and lowest prices of each interval.",

            "Lower timeframes provide greater detail, while higher timeframes provide a broader view. Neither is inherently more accurate because both represent the same underlying market activity.",

            "The appropriate level of detail depends on the information a trader wants to observe.",
          ],
        },

        {
          label: "Practical Application",
          heading: "Using Timeframes on a Trading Chart",
          image: "/learn/timeframes/timeframe-ladder.webp",
          imageAlt: "Selecting and navigating different timeframes on a trading chart",
          paragraphs: [
            "Trading platforms provide a timeframe selector that allows users to change the duration represented by each candlestick.",

            "When a different timeframe is selected, the chart displays price information grouped according to the new interval. The number, appearance, and duration of the candles may change.",

            "The timeframe and the visible chart range are different concepts. The timeframe determines the duration of each candle, while the visible chart range determines how much historical price information is currently displayed.",

            "For example, a chart displaying 24 hourly candles represents 24 hours of continuous trading, while a chart displaying 24 five-minute candles represents only two hours.",

            "Zooming in or out changes how much of the chart is visible without necessarily changing the selected timeframe.",

            "Use the TradeNestX simulator to select an asset, switch between available timeframes, and observe how the candlesticks and time axis change.",

            "Always check the selected timeframe before interpreting a chart. Understanding the duration represented by each candle is essential to interpreting price movement correctly.",
          ],
        },
      ]}

      questions={[
        "What is a trading timeframe?",
        "What do 5m, 1h, and 1D mean on a trading chart?",
        "How do four 15-minute candles form one hourly candle?",
        "How are opening, closing, high, and low prices combined across timeframes?",
        "What is the difference between lower and higher timeframes?",
        "What is market noise?",
        "What is the difference between a timeframe and the visible chart range?",
        "Does changing the chart timeframe change the underlying market price?",
      ]}
    />
  );
}