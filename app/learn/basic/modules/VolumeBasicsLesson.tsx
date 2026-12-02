"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type VolumeBasicsLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function VolumeBasicsLesson({
  isCompleted,
  onComplete,
}: VolumeBasicsLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="volume"
      title="Volume Basics"
      description="Learn how trading volume is generated, how to read volume on a trading chart, and how trading activity relates to price movement."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Market Participation",
          heading: "Understanding Trading Volume",
          image: "/learn/volume/volume-basics.webp",
          imageAlt: "Individual market transactions accumulating into total trading volume",
          paragraphs: [
            "Trading volume is generated when buyers and sellers complete transactions in a financial market. It measures the quantity of an asset traded during a specific period.",

            "Every completed transaction involves both a buyer and a seller. If a buyer purchases 100 shares from a seller, the transaction generates 100 shares of trading volume, not 200, because the same shares are being transferred between two participants.",

            "For example, if three transactions involving 100, 250, and 150 shares occur within a five-minute period, the total trading volume for that period is 500 shares.",

            "Trading volume is different from the number of transactions. A single transaction involving 500 shares generates the same volume as five transactions involving 100 shares each.",

            "Volume is measured differently across financial markets. In stock markets, it typically represents shares traded. In cryptocurrency markets, it may represent the quantity of cryptocurrency traded or its equivalent monetary value. In futures markets, it commonly represents contracts traded.",

            "Reported volume depends on the market and data source. For example, two cryptocurrency exchanges may report different trading volumes for the same asset because each exchange records its own trading activity.",

            "The purpose of volume is to measure trading activity. While price shows how the market moved, volume shows how much was traded during that movement.",
          ],
        },

        {
          label: "Chart Fundamentals",
          heading: "Reading Volume on a Chart",
          image: "/learn/volume/volume-and-candlesticks.webp",
          imageAlt: "Candlestick chart with corresponding trading volume bars",
          paragraphs: [
            "Trading volume is commonly displayed as vertical bars beneath the price chart. Each volume bar corresponds to a candlestick and represents the total trading volume recorded during the same time interval.",

            "For example, on a 15-minute chart, each volume bar represents the trading volume accumulated during its corresponding 15-minute candle.",

            "The height of a volume bar represents the quantity traded. Taller bars indicate greater trading activity, while shorter bars indicate less trading activity.",

            "Volume bars commonly use green and red colors based on the direction of the corresponding candlestick. A green bar generally corresponds to a candle that closed above its opening price, while a red bar generally corresponds to a candle that closed below its opening price. Coloring conventions may vary between trading platforms.",

            "A green volume bar does not mean that only buying occurred, and a red volume bar does not mean that only selling occurred. Every completed transaction includes both a buyer and a seller.",

            "Volume accumulates throughout the active trading interval as new transactions occur. Once the candle closes, its corresponding volume bar represents the completed trading activity for that interval.",

            "When comparing volume bars, remember that an active candle may have accumulated less volume simply because its trading interval has not yet ended. Comparing completed bars provides a more consistent reference.",
          ],
        },

        {
          label: "Practical Application",
          heading: "Understanding Price and Volume",
          image: "/learn/volume/volume-confirms-move.webp",
          imageAlt: "Comparison of candlestick price movements accompanied by different trading volume levels",
          paragraphs: [
            "Trading volume is most informative when compared with recent trading activity in the same market and timeframe. High volume represents activity above typical levels, while low volume represents activity below typical levels.",

            "Normal trading volume can vary depending on the asset, exchange, trading session, and time of day. A volume level considered high in one market may be considered low in another.",

            "A volume spike occurs when trading activity increases sharply compared with surrounding periods. Spikes may develop during economic announcements, earnings releases, unexpected news, large transactions, or other events that increase market activity.",

            "A large candlestick accompanied by high volume indicates substantial net price movement alongside increased trading activity. A small candlestick accompanied by high volume indicates substantial trading activity but limited net price movement.",

            "A large candlestick can also develop during low trading volume, particularly when market liquidity is limited and relatively small transactions can move prices significantly.",

            "High volume does not automatically indicate bullish or bearish conditions. Increased trading activity can accompany rising prices, falling prices, or periods when price remains within a relatively narrow range.",

            "Use the TradeNestX simulator to observe completed candlesticks and compare their body sizes, wicks, and corresponding volume bars. Notice how similar price movements can occur with different levels of trading activity.",

            "Volume provides additional context for understanding market activity, but it cannot independently determine whether price will continue moving in the same direction or reverse.",
          ],
        },
      ]}

      questions={[
        "What is trading volume and how is it generated?",
        "Why does a transaction involving 100 shares generate 100 shares of volume instead of 200?",
        "What is the difference between trading volume and the number of transactions?",
        "Why can trading volume differ between exchanges?",
        "What do the height and colors of volume bars represent?",
        "How does volume accumulate while a candlestick is forming?",
        "What are high volume, low volume, and volume spikes?",
        "How can traders interpret price movement and trading volume together?",
      ]}
    />
  );
}