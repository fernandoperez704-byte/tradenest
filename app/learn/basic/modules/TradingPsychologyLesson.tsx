"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type TradingPsychologyLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function TradingPsychologyLesson({
  isCompleted,
  onComplete,
}: TradingPsychologyLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="psychology"
      title="Trading Psychology"
      description="Learn how emotions, behavioral biases, and personal expectations influence trading decisions, and understand the importance of patience, discipline, and independent thinking."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Psychological Fundamentals",
          heading: "Understanding Trading Psychology",
          image: "/learn/psychology/psychology-basics.webp",
          imageAlt: "Emotions, expectations, social pressure, personal beliefs, and financial uncertainty influencing trading decisions",
          paragraphs: [
            "Trading psychology is the study of how emotions, beliefs, expectations, and behavioral habits influence trading decisions.",

            "Financial markets involve uncertainty. When money is at risk, traders may experience emotional reactions that affect how they interpret information and respond to price movements.",

            "A trader may understand market analysis but still make decisions that contradict their own knowledge. Knowing what to do and consistently applying that knowledge are different skills.",

            "Personal expectations can also influence behavior. The desire to make money quickly, generate income every day, or recover previous losses can create pressure to find opportunities even when suitable conditions are absent.",

            "Social media, other traders' opinions, and reports of financial success can influence expectations and create unrealistic perceptions of trading.",

            "Developing independent thinking means evaluating available information rather than automatically accepting another person's predictions, opinions, or reported results.",

            "The purpose of understanding trading psychology is not to eliminate emotions but to recognize their influence and prevent them from controlling financial decisions.",
          ],
        },

        {
          label: "Emotional Behavior",
          heading: "Emotional Traps in Trading",
          image: "/learn/psychology/fear-vs-greed.webp",
          imageAlt: "Common emotional traps influencing trading behavior",
          paragraphs: [
            "Emotional traps develop when feelings and personal desires begin to influence decisions more strongly than observable market information.",

            "Fear is an emotional response to uncertainty or potential loss. Excessive fear may cause traders to hesitate unnecessarily, abandon reasonable decisions, or close positions prematurely.",

            "Greed develops when the desire for financial gain becomes excessive. It may encourage traders to ignore planned exits, pursue unrealistic profits, or increase their financial exposure unnecessarily.",

            "Fear of missing out, commonly known as FOMO, occurs when traders feel pressured to participate because they believe an opportunity may disappear. It often develops during rapid price movements or when other people report substantial profits.",

            "For example, a trader may observe a strong rally and enter near the end of the movement without evaluating whether the remaining opportunity justifies the risk.",

            "Revenge trading occurs when frustration following a loss creates pressure to recover the lost money immediately. The next decision becomes focused on recovering money rather than evaluating the market objectively.",

            "Overconfidence occurs when traders develop an exaggerated belief in their ability to predict market outcomes. A series of winning trades may encourage them to abandon their usual standards or underestimate uncertainty.",

            "Recognizing these emotional reactions helps traders distinguish between decisions supported by market information and decisions driven by personal feelings.",
          ],
        },

        {
          label: "Behavioral Biases",
          heading: "Understanding Cognitive Biases",
          image: "/learn/psychology/fomo-trading.webp",
          imageAlt: "Examples of cognitive biases affecting the interpretation of market information",
          paragraphs: [
            "Cognitive biases are systematic tendencies in human thinking that can influence how information is interpreted and how decisions are made.",

            "Confirmation bias occurs when traders favor information that supports their existing opinion while overlooking evidence that contradicts it. For example, a trader expecting higher prices may focus exclusively on bullish information despite signs of weakening market conditions.",

            "Loss aversion describes the tendency for financial losses to feel more significant than equivalent gains. This can make accepting a loss emotionally difficult, even when the original trading idea is no longer valid.",

            "Anchoring bias occurs when traders become excessively attached to a particular reference point, such as their original entry price or a previous market high.",

            "Recency bias occurs when recent experiences receive more importance than a broader collection of evidence. A recent winning or losing streak may cause traders to develop unrealistic expectations about future outcomes.",

            "These biases can influence decisions even when traders believe they are evaluating information objectively.",

            "One useful habit is to deliberately examine information that contradicts an existing opinion and remain willing to reconsider that opinion when market conditions change.",
          ],
        },

        {
          label: "Patience and Discipline",
          heading: "Developing Patience and Discipline",
          image: "/learn/psychology/patience-in-trading.webp",
          imageAlt: "The difference between impulsive trading and patient decision-making",
          paragraphs: [
            "Patience is the ability to wait without allowing inactivity or uncertainty to create unnecessary pressure. Discipline is the ability to maintain consistent behavior despite emotional influences.",

            "Financial markets do not provide suitable trading opportunities at all times. Missing a price movement does not create a financial loss by itself, and remaining out of the market is a legitimate decision.",

            "Overtrading occurs when trading activity exceeds what is justified by an established trading approach. It may develop from boredom, frustration, excitement, or the belief that more activity must produce more income.",

            "Thinking in probabilities means accepting that individual market outcomes cannot be known with certainty. Even a carefully evaluated trading opportunity can produce a loss.",

            "Traders can develop emotional awareness by recognizing situations that trigger impulsive decisions and recording recurring behavioral patterns.",

            "Taking time away from trading when experiencing frustration, fatigue, stress, or excessive excitement can help prevent emotional reactions from escalating into further impulsive decisions.",

            "Trading should not become an obligation to generate immediate income or recover previous losses. If trading begins to negatively affect financial stability, sleep, relationships, or everyday responsibilities, stepping away and seeking appropriate support may be necessary.",

            "The objective of psychological discipline is to maintain control over personal decisions and behavior rather than attempt to control unpredictable market outcomes.",
          ],
        },
      ]}

      questions={[
        "What is trading psychology and why is it important?",
        "How do fear and greed influence trading decisions?",
        "What is fear of missing out in trading?",
        "What is revenge trading?",
        "Why can winning trades lead to overconfidence?",
        "What are cognitive biases and how do they affect traders?",
        "What is overtrading and why does it happen?",
        "Why are patience and discipline important in trading?",
      ]}
    />
  );
}