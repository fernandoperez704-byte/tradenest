"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type SupportResistanceLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function SupportResistanceLesson({
  isCompleted,
  onComplete,
}: SupportResistanceLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="support"
      title="Support & Resistance"
      description="Learn how support and resistance develop, how to identify important price zones, and how to understand market behavior when those zones are tested or broken."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Price Action Fundamentals",
          heading: "Understanding Support and Resistance",
          image: "/learn/support/support-resistance-basics.webp",
          imageAlt: "Price reacting to established support and resistance zones",
          paragraphs: [
            "Support and resistance develop through interactions between buyers and sellers at different price levels. As price moves through the market, changes in buying and selling activity can cause its movement to slow, stop, or reverse.",

            "Support develops in an area where buying interest becomes sufficient to slow or reverse a downward price movement. Resistance develops in an area where selling pressure becomes sufficient to slow or reverse an upward price movement.",

            "When these reactions occur, they create historical reference points that traders can observe when price returns to similar areas in the future.",

            "A price level represents a specific price, while a price zone represents a range of prices. Support and resistance are generally better understood as zones because market reactions rarely occur at exactly the same price.",

            "A market can have multiple support and resistance zones at different prices. Some may be close to the current market price, while others may be located considerably farther away.",

            "The purpose of identifying support and resistance is to recognize areas where price may encounter obstacles or experience changes in its behavior.",

            "Support and resistance are not permanent barriers. Historical reactions provide useful information, but they do not guarantee that price will react the same way when it returns.",
          ],
        },

        {
          label: "Chart Identification",
          heading: "Identifying Support and Resistance on a Chart",
          image: "/learn/support/support-floor.webp",
          imageAlt: "Identifying support and resistance zones using historical candlestick reactions",
          paragraphs: [
            "To identify support, examine previous lows where declining prices slowed or experienced noticeable upward reactions. To identify resistance, examine previous highs where rising prices slowed or experienced noticeable downward reactions.",

            "Not every historical high or low represents a meaningful support or resistance zone. Focus on areas where price experienced noticeable reactions rather than marking every minor fluctuation.",

            "Several reactions occurring within a similar price range can help establish a recognizable zone. A single significant reaction may also provide a useful reference point.",

            "Examine candlestick bodies and wicks around the historical reactions to determine the approximate upper and lower boundaries of a zone. The objective is to include the relevant reaction area without making the zone unnecessarily wide.",

            "Repeated reactions demonstrate that an area has been important in the past, but repeated tests do not necessarily make a zone stronger. Buying or selling interest can change as market conditions develop.",

            "When price approaches an established zone, observe whether it slows, reverses, consolidates, or continues through the area. Reaching support or resistance does not automatically indicate an approaching reversal.",

            "Use the horizontal line tool in the TradeNestX simulator to mark important historical price levels. Two horizontal lines can be used to represent the upper and lower boundaries of a price zone.",

            "Begin with the most relevant zones surrounding the current market price rather than filling the chart with unnecessary lines.",
          ],
        },

        {
          label: "Zone Failure",
          heading: "Understanding Breakouts and Breakdowns",
          image: "/learn/support/resistance-breakout.webp",
          imageAlt: "Comparison of resistance breakouts and support breakdowns",
          paragraphs: [
            "Support and resistance zones can fail when market activity allows price to move beyond an area that previously limited its movement.",

            "A breakout occurs when price moves above an established resistance zone. A breakdown occurs when price moves below an established support zone.",

            "A candlestick wick extending beyond a zone indicates that price traded outside its boundaries during that interval. However, it does not necessarily indicate that price can sustain movement beyond the zone.",

            "A completed candlestick closing outside a zone provides additional evidence that price has moved beyond its boundaries. Subsequent price behavior helps traders evaluate whether that movement is being sustained.",

            "A false breakout occurs when price temporarily moves above resistance before returning below the zone. A false breakdown occurs when price temporarily moves below support before recovering above the zone.",

            "False breakouts and breakdowns demonstrate why an initial movement beyond a price zone should not automatically be interpreted as a lasting change in market behavior.",

            "When examining a breakout or breakdown, observe the completed candle, its closing price relative to the zone, and how subsequent candles develop.",

            "Additional confirmation can provide more information about the movement, but no confirmation method guarantees that price will continue in the same direction.",
          ],
        },

        {
          label: "Role Reversal",
          heading: "When Support and Resistance Change Roles",
          image: "/learn/support/role-reversal.webp",
          imageAlt: "Former resistance becoming support and former support becoming resistance",
          paragraphs: [
            "After price moves beyond an established support or resistance zone, that area may develop a different role when price returns to it.",

            "When price breaks above resistance and later returns to that area, the former resistance zone may become support if buying interest becomes sufficient to slow or reverse the decline.",

            "When price breaks below support and later returns to that area, the former support zone may become resistance if selling pressure becomes sufficient to slow or reverse the recovery.",

            "A retest occurs when price returns to an area that it previously broke through. Traders observe the reaction during this return to evaluate whether the zone is developing a new role.",

            "Not every breakout or breakdown produces a retest. Price may continue moving away from the original zone without returning to it.",

            "A retest does not guarantee a successful role reversal. Price may move back through the former zone, indicating that the expected change in behavior has not been sustained.",

            "Use the TradeNestX simulator to identify historical breakouts and breakdowns, mark the original zones, and observe how price behaves if it returns to those areas.",

            "Support and resistance provide reference points for understanding potential obstacles, available price movement, and market reactions. They should not be treated as automatic entry or exit signals.",
          ],
        },
      ]}

      questions={[
        "What are support and resistance, and how do they develop?",
        "What is the difference between a price level and a price zone?",
        "How do traders identify meaningful support and resistance zones?",
        "Do repeated tests always make support or resistance stronger?",
        "What is the difference between a breakout and a breakdown?",
        "What is a false breakout or false breakdown?",
        "How can support and resistance change their roles?",
        "What is a retest, and does it guarantee a successful role reversal?",
      ]}
    />
  );
}