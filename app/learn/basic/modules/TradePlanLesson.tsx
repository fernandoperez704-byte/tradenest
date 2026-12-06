"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type TradePlanLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function TradePlanLesson({
  isCompleted,
  onComplete,
}: TradePlanLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="setups"
      title="Building A Trade Plan"
      description="Learn how to prepare a structured trade plan, define entry and exit conditions, evaluate potential risk and reward, and develop consistent trading decisions."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Trading Fundamentals",
          heading: "Understanding a Trade Plan",
          image: "/learn/tradeplan/trade-plan-basics.webp",
          imageAlt: "Trading idea showing entry conditions, invalidation level, and potential exit area",
          paragraphs: [
            "A trade plan is a predefined set of conditions that guides a trader before, during, and after a trade. It establishes how decisions will be made before capital is committed.",

            "A trade plan begins with a trading idea based on observable market behavior. This includes understanding the current market direction, important price levels, and the reason for considering a particular opportunity.",

            "The trading idea should establish specific conditions that must develop before a position is opened, rather than relying on personal expectations about where price should move.",

            "A complete trade plan defines the reason for entering, the required entry conditions, the acceptable risk, the position size, and the conditions for exiting.",

            "Before entering a position, traders should also consider whether upcoming economic announcements, company earnings, or other relevant events could affect the original trading idea.",

            "If the required conditions do not develop, choosing not to enter is also part of following a trade plan.",

            "The purpose of a trade plan is not to predict the market with certainty. It is to prepare for different outcomes and establish a consistent decision-making process.",
          ],
        },

        {
          label: "Trade Preparation",
          heading: "Defining Entry and Exit Conditions",
          image: "/learn/tradeplan/entry-stop-target.webp",
          imageAlt: "A hypothetical trade showing entry price, stop loss, and profit target",
          paragraphs: [
            "Before opening a position, a trader should establish the conditions for entering and exiting the trade.",

            "The entry represents the price or market condition at which a trader intends to open a position. An entry should be connected to the original trading idea rather than selected arbitrarily.",

            "Invalidation describes the market behavior that would contradict the original trading idea. Identifying this condition helps establish where a protective exit may be appropriate.",

            "A stop loss is a predefined protective exit intended to limit potential losses when price moves against the position. Its location should consider the original trading idea and surrounding price behavior.",

            "A profit target represents a potential exit area if the anticipated price movement develops. It should consider realistic market conditions and important price levels rather than the amount of money a trader wants to earn.",

            "Once the entry and protective exit have been established, position size can be evaluated according to the amount of capital the trader is prepared to risk.",

            "Actual execution prices may differ from planned prices because of liquidity conditions, slippage, and rapid market movement. Trading costs can also affect the final financial result.",
          ],
        },

        {
          label: "Trade Evaluation",
          heading: "Understanding Risk, Reward, and Win Rate",
          image: "/learn/tradeplan/risk-reward.webp",
          imageAlt: "Risk-to-reward calculation and an example of profitability with a 40 percent win rate",
          paragraphs: [
            "The risk-to-reward ratio compares the planned potential loss of a trade with its planned potential profit.",

            "For example, a hypothetical long position with an entry price of $100, a stop loss at $95, and a profit target at $110 has a planned price risk of $5 and a potential price reward of $10 per unit.",

            "This produces a risk-to-reward ratio of 1:2, meaning the planned potential reward is twice the planned risk before trading costs.",

            "Win rate represents the percentage of completed trades that produce a profit. However, win rate alone does not determine whether a trading approach is profitable.",

            "Consider ten hypothetical trades with four winning trades earning $100 each and six losing trades losing $50 each. The winning trades produce $400 in total profits, while the losing trades produce $300 in total losses.",

            "The combined result is a profit of $100 before trading costs, despite a win rate of only 40 percent.",

            "A favorable risk-to-reward ratio does not automatically make a trade a good opportunity. Moving a profit target farther away or placing a stop loss unnecessarily close to the entry simply to improve the ratio does not improve the underlying trading idea.",

            "Overall trading performance depends on the frequency and actual size of winning and losing trades, together with trading costs. Planned rewards are not guaranteed, and historical results do not guarantee future performance.",
          ],
        },

        {
          label: "Trading Consistency",
          heading: "Following and Reviewing a Trade Plan",
          image: "/learn/tradeplan/common-plan-mistakes.webp",
          imageAlt: "A profitable position turning into an unrealized loss after failing to follow the planned exit",
          paragraphs: [
            "A trade plan remains important after a position has been opened. It provides a framework for responding to favorable and unfavorable price movements.",

            "Market conditions can change after entry. Any adjustments to the position should follow predefined conditions rather than unplanned decisions based on fear, excitement, or personal expectations.",

            "Changing a profit target, increasing position size, or widening a protective stop without reassessing the original plan can create unintended risk.",

            "After closing a position, traders can record the original trading idea, planned entry and exit conditions, actual execution prices, and financial result in a trading journal.",

            "Comparing the original plan with the decisions made during the trade helps identify whether the plan was followed consistently.",

            "A profitable trade does not necessarily mean the original decision was sound. Similarly, a losing trade does not necessarily mean the original plan was poorly constructed.",

            "Reviewing multiple completed trades helps identify recurring mistakes and determine whether changes to the trading approach are supported by evidence.",

            "The objective is to develop a repeatable decision-making process that can be evaluated and improved over time, rather than judging trading ability by the outcome of a single trade.",
          ],
        },
      ]}

      questions={[
        "What is a trade plan and why is it important?",
        "What should a complete trade plan include?",
        "How do traders establish entry and exit conditions?",
        "What does invalidation mean in a trade plan?",
        "What is a risk-to-reward ratio?",
        "Can traders be profitable with a low win rate?",
        "Why is it important to follow a trade plan after entry?",
        "How can traders review and improve their trade plans?",
      ]}
    />
  );
}