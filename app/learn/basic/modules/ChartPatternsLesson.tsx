"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type ChartPatternsLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function ChartPatternsLesson({
  isCompleted,
  onComplete,
}: ChartPatternsLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="patterns"
      title="Chart Patterns"
      description="Learn how common chart patterns develop, what they represent, and how to recognize potential changes in price behavior."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Pattern Fundamentals",
          heading: "Understanding Chart Patterns",
          image: "/learn/patterns/chart-patterns-basics.webp",
          imageAlt: "Common chart patterns formed through recurring price movements",
          paragraphs: [
            "Chart patterns are recognizable formations that develop as market prices move over time. They emerge naturally through the combined buying and selling activity of market participants.",

            "Unlike individual candlestick patterns, which focus on one or a small group of candles, chart patterns develop across multiple candles and represent broader price behavior.",

            "Traders study chart patterns to understand whether an existing price movement may be weakening, continuing, or changing direction.",

            "Reversal patterns describe formations that may develop before a change in the direction of an existing trend. Continuation patterns describe formations that may develop during a temporary pause before an existing trend resumes.",

            "Some formations represent periods of price compression and may resolve in either direction.",

            "Chart patterns do not have fixed dimensions or durations. Their appearance can vary depending on market conditions and the timeframe being observed.",

            "The purpose of studying chart patterns is to recognize recurring price behavior rather than predict future prices with certainty.",
          ],
        },

        {
          label: "Reversal Patterns",
          heading: "Double Top and Double Bottom",
          image: "/learn/patterns/double-top.webp",
          imageAlt: "Double top and double bottom formations with their respective necklines",
          paragraphs: [
            "Double tops and double bottoms are common reversal formations that develop when price makes two attempts to move beyond approximately the same price area.",

            "A double top develops after an upward price movement. Price reaches a high, declines temporarily, and then returns toward the previous high without establishing sustained movement above it.",

            "The low between the two peaks forms a reference level known as the neckline. A double top resembles the letter M and is traditionally considered confirmed when price breaks below its neckline.",

            "A double bottom develops after a downward price movement. Price reaches a low, recovers temporarily, and then returns toward the previous low without establishing sustained movement below it.",

            "The high between the two lows forms the neckline. A double bottom resembles the letter W and is traditionally considered confirmed when price breaks above its neckline.",

            "The two peaks or lows do not need to occur at exactly the same price. The important characteristic is the difficulty price experiences when attempting to continue beyond the previous price area.",

            "Both formations suggest that an existing price movement may be weakening, but neither guarantees a reversal.",
          ],
        },

        {
          label: "Price Compression",
          heading: "Ascending and Descending Triangles",
          image: "/learn/patterns/ascending-triangle.webp",
          imageAlt: "Ascending and descending triangle formations showing converging price boundaries",
          paragraphs: [
            "Triangle patterns develop when price movements become progressively narrower between two converging boundaries. This behavior is commonly described as price compression.",

            "An ascending triangle forms when price repeatedly encounters a relatively horizontal resistance area while establishing progressively higher lows.",

            "The upper boundary remains relatively stable while the lower boundary rises, reducing the available space between them. This formation is traditionally associated with a bullish bias.",

            "A descending triangle forms when price repeatedly encounters a relatively horizontal support area while establishing progressively lower highs.",

            "The lower boundary remains relatively stable while the upper boundary falls, creating a progressively narrower price range. This formation is traditionally associated with a bearish bias.",

            "Triangle patterns can be identified by observing the reaction highs and lows that form their boundaries.",

            "Although ascending and descending triangles have traditional directional interpretations, either formation can break beyond its upper or lower boundary. The shape alone does not determine the outcome.",
          ],
        },

        {
          label: "Pattern Reliability",
          heading: "Pattern Confirmation and Failure",
          image: "/learn/patterns/pattern-confirmation.webp",
          imageAlt: "Developing chart pattern, confirmed breakout, and failed breakout",
          paragraphs: [
            "A developing chart pattern is a recognizable formation that has not yet moved beyond the boundary required to support its traditional interpretation.",

            "Pattern confirmation occurs when subsequent price behavior provides evidence that the formation is developing in its expected direction.",

            "For example, a potential double bottom remains unconfirmed while price stays below its neckline. A move above that neckline provides evidence supporting the bullish reversal interpretation.",

            "Completed candle closes beyond pattern boundaries and subsequent price behavior can help distinguish sustained movements from temporary price penetrations.",

            "A failed breakout or breakdown occurs when price moves beyond an important boundary but cannot sustain that movement and returns within the formation.",

            "Pattern invalidation occurs when subsequent price behavior no longer supports the original interpretation of the formation.",

            "Confirmation does not guarantee that price will continue in the expected direction. Even recognizable and confirmed patterns can fail as market conditions change.",
          ],
        },
      ]}

      questions={[
        "What are chart patterns and how do they develop?",
        "What is the difference between reversal and continuation patterns?",
        "How can I identify a double top pattern?",
        "How can I identify a double bottom pattern?",
        "How does an ascending triangle develop?",
        "How does a descending triangle develop?",
        "What confirms a chart pattern?",
        "Why do chart patterns sometimes fail?",
      ]}
    />
  );
}