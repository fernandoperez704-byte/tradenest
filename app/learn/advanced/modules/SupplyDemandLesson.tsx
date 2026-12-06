"use client";

import AdvancedLessonLayout from "../components/AdvancedLessonLayout";

export default function SupplyDemandLesson() {
  return (
    <AdvancedLessonLayout
      title="Supply & Demand Zones"
      description="Learn how supply and demand zones develop through market imbalances, how to identify their formation, and how to evaluate their relevance when price returns."

      sections={[
        {
          label: "Zone Fundamentals",
          heading: "Understanding Supply and Demand Zones",
          image: "/learn/supplydemand/supply-demand-basics.webp",
          imageAlt: "Supply and demand zones at the origin of significant price movements",
          paragraphs: [
            "Supply and demand zones develop around price areas from which the market previously experienced significant directional movement. These areas may reflect changes in the relationship between aggressive buying or selling activity and available opposing liquidity.",

            "A demand zone represents an area from which price experienced a significant upward departure. A supply zone represents an area from which price experienced a significant downward departure.",

            "Unlike traditional support and resistance analysis, which emphasizes historical price reactions around important levels, supply and demand analysis focuses on the origin of significant directional movements.",

            "These concepts can overlap. A demand zone may also represent support, while a supply zone may also represent resistance. However, repeated historical reactions are not required to identify a potential supply or demand zone.",

            "The purpose of identifying these zones is to locate areas where meaningful market imbalances previously developed and evaluate whether those areas remain relevant.",

            "Supply and demand zones are interpretations of historical price behavior. Candlestick charts alone cannot establish whether unfilled orders remain within a zone.",
          ],
        },

        {
          label: "Market Mechanics",
          heading: "Understanding Price Imbalance",
          image: "/learn/supplydemand/price-imbalance.webp",
          imageAlt: "Strong bearish price imbalance with large directional candles and increased trading volume",
          paragraphs: [
            "Although every completed transaction involves both a buyer and a seller, market participants can differ in their urgency to execute transactions and the quantity of liquidity available at existing prices.",

            "When aggressive buy orders consume available sell orders at existing prices, subsequent transactions may occur at progressively higher prices.",

            "When aggressive sell orders consume available buy orders at existing prices, subsequent transactions may occur at progressively lower prices.",

            "For example, if aggressive buyers attempt to purchase 500 shares while only 100 shares are available at the current selling price, the remaining quantity may execute against available sell orders at higher prices.",

            "On a candlestick chart, potential price imbalances may appear as large directional candles, limited overlap between consecutive candles, and strong departures from relatively narrow price areas.",

            "Rapid price movement can also develop when available liquidity is limited, orders are canceled, unexpected news affects market participants, or forced liquidations occur.",

            "A strong directional movement does not independently prove institutional participation or the presence of unfilled orders at its origin. The market is also not required to return to that area.",
          ],
        },

        {
          label: "Zone Formation",
          heading: "Identifying Supply and Demand Zones",
          image: "/learn/supplydemand/demand-zone.webp",
          imageAlt: "Drop-Base-Rally demand formation and Rally-Base-Drop supply formation",
          paragraphs: [
            "Begin by locating a significant directional departure relative to the surrounding price movement. Trace that movement back to its origin and examine the candles immediately preceding it.",

            "A relatively narrow consolidation area or small group of candles preceding the departure is commonly described as the base. Not every significant departure develops from a clearly defined base.",

            "Demand zones commonly develop through two formations. A Drop-Base-Rally (DBR) occurs when price declines, forms a base, and then moves upward. A Rally-Base-Rally (RBR) occurs when price advances, temporarily consolidates, and then continues upward.",

            "Supply zones also commonly develop through two formations. A Rally-Base-Drop (RBD) occurs when price advances, forms a base, and then moves downward. A Drop-Base-Drop (DBD) occurs when price declines, temporarily consolidates, and then continues downward.",

            "The approximate boundaries of a zone can be established using the bodies and wicks of the candles forming its base. Different analytical methods may define these boundaries differently.",

            "Use a consistent approach when drawing zones. Avoid expanding their boundaries simply to include subsequent price reactions that were not part of the original formation.",

            "These formations describe historical price behavior rather than guaranteeing future continuation or reversal.",
          ],
        },

        {
          label: "Zone Evaluation",
          heading: "Evaluating Zone Quality",
          image: "/learn/supplydemand/supply-zone.webp",
          imageAlt: "Demand zone evaluation showing a clearly defined base, strong departure, and break of market structure",
          paragraphs: [
            "Supply and demand zones can be evaluated by examining the characteristics of their formation and the price movement that followed.",

            "Compare the strength of the departure with surrounding price movements. A relatively strong departure with limited candle overlap may provide clearer evidence of a historical imbalance than a gradual movement away from the base.",

            "Observe whether the departure moved beyond a significant previous swing high or swing low. This provides additional context about the effect of the movement on market structure.",

            "Examine the width and clarity of the base. A narrow, clearly defined base provides a more precise analytical reference, while a wider or irregular base may introduce greater uncertainty about its boundaries.",

            "A zone that price has not revisited since its formation is commonly described as a fresh zone. A zone that has been revisited one or more times is described as a tested zone.",

            "Some traders prioritize fresh zones, but freshness alone does not establish that unfilled orders remain or that a stronger reaction will occur.",

            "Repeated visits can change the behavior of a zone as orders are executed, canceled, or replaced. Zone quality should therefore be evaluated using multiple characteristics rather than a single condition.",
          ],
        },

        {
          label: "Practical Application",
          heading: "Zone Retests, Invalidation and Limitations",
          image: "/learn/supplydemand/zone-retest.webp",
          imageAlt: "Supply and demand zone retests showing price reactions and zone invalidation",
          paragraphs: [
            "When price returns to a previously identified supply or demand zone, observe whether current market behavior supports the original interpretation of the area.",

            "A demand zone may produce an upward reaction, temporary consolidation, or continued downward movement. A supply zone may produce a downward reaction, temporary consolidation, or continued upward movement.",

            "A temporary penetration beyond a zone does not necessarily establish its invalidation. Completed candle closes and subsequent price behavior provide additional information about whether price is sustaining movement beyond its boundaries.",

            "When price moves decisively through a zone and sustains movement beyond it, the original interpretation may no longer be relevant. This is commonly described as zone invalidation.",

            "Use two horizontal lines in the TradeNestX simulator to represent the upper and lower boundaries of an identified zone. Preserve the original boundaries while observing subsequent market reactions.",

            "Consider the distance between the current price and other significant market structure levels. A reaction from a zone does not necessarily mean that price has sufficient room to continue moving in that direction.",

            "Historical departure strength, zone freshness, and previous reactions provide analytical context, but current market conditions can differ substantially from those present when the zone formed.",

            "Supply and demand zones should be used to evaluate market behavior rather than as automatic entry or exit signals.",
          ],
        },
      ]}

      questions={[
        "How do supply and demand zones differ from support and resistance?",
        "How does a price imbalance develop?",
        "How can I identify a potential supply or demand zone?",
        "What are DBR, RBR, RBD, and DBD formations?",
        "How can I evaluate the quality of a supply or demand zone?",
        "What is the difference between a fresh zone and a tested zone?",
        "What invalidates a supply or demand zone?",
        "Does a strong price departure prove that unfilled institutional orders remain?",
      ]}
    />
  );
}