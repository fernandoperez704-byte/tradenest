"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type TradingTermsLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function TradingTermsLesson({
  isCompleted,
  onComplete,
}: TradingTermsLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="vocabulary"
      title="Essential Trading Terms"
      description="Build your trading vocabulary with essential market terminology, financial measurements, execution concepts, and common trading expressions. Use this glossary as a reference whenever you encounter an unfamiliar term."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Market Vocabulary",
          heading: "Market Terminology",
          image: "/learn/terms/common-trading-words.webp",
          imageAlt: "Common trading terms illustrated through different market movements",
          points: [
            {
              title: "Bullish",
              description:
                "An expectation of rising prices or a description of market conditions favoring upward movement.",
              color: "#22c55e",
            },
            {
              title: "Bearish",
              description:
                "An expectation of falling prices or a description of market conditions favoring downward movement.",
              color: "#ef4444",
            },
            {
              title: "Neutral",
              description:
                "A market assessment without a clear directional preference.",
              color: "#a1a1aa",
            },
            {
              title: "Rally",
              description:
                "A period of noticeable upward price movement.",
              color: "#22c55e",
            },
            {
              title: "Sell-Off",
              description:
                "A period of substantial selling activity accompanied by declining prices.",
              color: "#ef4444",
            },
            {
              title: "Pullback",
              description:
                "A relatively short price movement against the prevailing trend.",
              color: "#eab308",
            },
            {
              title: "Correction",
              description:
                "A meaningful price movement against a preceding trend. In stock markets, a decline of approximately 10 percent from a recent peak is commonly called a correction.",
              color: "#f97316",
            },
            {
              title: "Reversal",
              description:
                "A change in the prevailing direction of price movement.",
              color: "#a78bfa",
            },
            {
              title: "Consolidation",
              description:
                "A period during which price fluctuates within a relatively limited range.",
              color: "#22d3ee",
            },
            {
              title: "Volatility",
              description:
                "The degree to which an asset's price fluctuates over a specified period.",
              color: "#eab308",
            },
            {
              title: "Momentum",
              description:
                "The strength or rate of price movement over a specified period.",
              color: "#22d3ee",
            },
            {
              title: "TA — Technical Analysis",
              description:
                "The study of price behavior and related market data to evaluate potential market developments.",
              color: "#22d3ee",
            },
            {
              title: "FA — Fundamental Analysis",
              description:
                "The evaluation of economic, financial, business, or asset-specific factors that may influence valuation.",
              color: "#a78bfa",
            },
            {
              title: "OHLC",
              description:
                "Open, High, Low, and Close prices recorded during a specified period.",
              color: "#22d3ee",
            },
            {
              title: "HH — Higher High",
              description:
                "A swing high that forms above a previous relevant swing high.",
              color: "#22c55e",
            },
            {
              title: "HL — Higher Low",
              description:
                "A swing low that forms above a previous relevant swing low.",
              color: "#22c55e",
            },
            {
              title: "LH — Lower High",
              description:
                "A swing high that forms below a previous relevant swing high.",
              color: "#ef4444",
            },
            {
              title: "LL — Lower Low",
              description:
                "A swing low that forms below a previous relevant swing low.",
              color: "#ef4444",
            },
            {
              title: "MA — Moving Average",
              description:
                "An indicator that calculates an average price over a specified number of periods.",
              color: "#eab308",
            },
            {
              title: "SMA — Simple Moving Average",
              description:
                "A moving average that assigns equal weight to observations within its calculation period.",
              color: "#22d3ee",
            },
            {
              title: "EMA — Exponential Moving Average",
              description:
                "A moving average that assigns greater weight to more recent observations.",
              color: "#a78bfa",
            },
            {
              title: "RSI — Relative Strength Index",
              description:
                "A momentum indicator that measures the relative magnitude of recent price gains and losses.",
              color: "#eab308",
            },
            {
              title: "HTF — Higher Timeframe",
              description:
                "A chart timeframe longer than the timeframe currently being evaluated.",
              color: "#22d3ee",
            },
            {
              title: "LTF — Lower Timeframe",
              description:
                "A chart timeframe shorter than the timeframe currently being evaluated.",
              color: "#a78bfa",
            },
          ],
        },

        {
          label: "Pricing and Valuation",
          heading: "Market Pricing and Valuation",
          image: "/learn/terms/market-cap.webp",
          imageAlt: "Trading interface illustrating bid, ask, spread, order book, market depth, trading volume, market capitalization, and circulating supply",
          points: [
            {
              title: "Ticker Symbol",
              description:
                "An abbreviated identifier used to represent a financial instrument, such as AAPL or BTC.",
              color: "#22d3ee",
            },
            {
              title: "Trading Pair",
              description:
                "Two assets or currencies quoted against each other, such as BTC/USD.",
              color: "#a78bfa",
            },
            {
              title: "Bid",
              description:
                "A quoted buying price. The best bid is the highest available bid.",
              color: "#22c55e",
            },
            {
              title: "Ask",
              description:
                "A quoted selling price. The best ask is the lowest available ask.",
              color: "#ef4444",
            },
            {
              title: "Bid-Ask Spread",
              description:
                "The difference between the best ask and best bid. A bid of $99.95 and an ask of $100.05 produce a spread of $0.10.",
              color: "#eab308",
            },
            {
              title: "Last Price",
              description:
                "The price at which the most recent reported trade was executed.",
              color: "#22d3ee",
            },
            {
              title: "Mid Price",
              description:
                "The midpoint between the best bid and best ask prices.",
              color: "#a78bfa",
            },
            {
              title: "Tick Size",
              description:
                "The minimum permitted price increment for a trading instrument.",
              color: "#22d3ee",
            },
            {
              title: "Liquidity",
              description:
                "The ability to buy or sell an asset without significantly affecting its price.",
              color: "#22d3ee",
            },
            {
              title: "Market Depth",
              description:
                "The quantity of available buy and sell orders across different price levels.",
              color: "#a78bfa",
            },
            {
              title: "Order Book",
              description:
                "A record of outstanding buy and sell orders organized by price and quantity on a trading venue.",
              color: "#22d3ee",
            },
            {
              title: "Slippage",
              description:
                "The difference between an expected execution price and the actual execution price.",
              color: "#f97316",
            },
            {
              title: "Market Impact",
              description:
                "The effect that executing an order has on the market price.",
              color: "#eab308",
            },
            {
              title: "Trading Volume",
              description:
                "The quantity of an asset or trading instrument exchanged during a specified period.",
              color: "#22c55e",
            },
            {
              title: "Market Capitalization",
              description:
                "The current share price multiplied by outstanding shares, or the current cryptocurrency price multiplied by circulating supply. It does not represent the amount of money invested.",
              color: "#22d3ee",
            },
            {
              title: "Outstanding Shares",
              description:
                "Shares of a company currently outstanding and held by shareholders.",
              color: "#a78bfa",
            },
            {
              title: "Circulating Supply",
              description:
                "The estimated quantity of cryptocurrency tokens currently circulating in the market.",
              color: "#22c55e",
            },
            {
              title: "Total Supply",
              description:
                "The quantity of cryptocurrency tokens currently in existence, generally excluding permanently burned tokens.",
              color: "#22d3ee",
            },
            {
              title: "Maximum Supply",
              description:
                "The maximum quantity of tokens permitted under an asset's current issuance rules, when such a limit exists.",
              color: "#eab308",
            },
            {
              title: "FDV — Fully Diluted Valuation",
              description:
                "An estimated cryptocurrency valuation calculated using the current token price and a broader supply measure, commonly maximum supply when available.",
              color: "#f97316",
            },
            {
              title: "ATH — All-Time High",
              description:
                "The highest recorded price of an asset within its available price history.",
              color: "#22c55e",
            },
            {
              title: "ATL — All-Time Low",
              description:
                "The lowest recorded price of an asset within its available price history.",
              color: "#ef4444",
            },
          ],
        },

        {
          label: "Trade Execution",
          heading: "Orders and Trading Positions",
          image: "/learn/terms/spread.webp",
          imageAlt: "Long and short trading positions showing entry prices, exit prices, stop losses, take profit levels, and risk and reward zones",
          points: [
            {
              title: "Spot Trading",
              description:
                "Buying or selling an asset directly at current or agreed market prices rather than trading a derivative contract.",
              color: "#22d3ee",
            },
            {
              title: "Market Order",
              description:
                "An instruction to execute a trade at the best available market prices.",
              color: "#22d3ee",
            },
            {
              title: "Limit Order",
              description:
                "An instruction to execute a trade at a specified price or better, without guaranteeing execution.",
              color: "#a78bfa",
            },
            {
              title: "Stop Order",
              description:
                "An order that activates a market order when a specified trigger price is reached.",
              color: "#eab308",
            },
            {
              title: "Stop-Limit Order",
              description:
                "An order that activates a limit order when a specified trigger price is reached.",
              color: "#f97316",
            },
            {
              title: "Fill",
              description:
                "The execution of all or part of a trading order.",
              color: "#22c55e",
            },
            {
              title: "Partial Fill",
              description:
                "An execution in which only part of the requested order quantity is completed.",
              color: "#eab308",
            },
            {
              title: "Entry Price",
              description:
                "The execution price, or average execution price, at which a trading position is established.",
              color: "#22d3ee",
            },
            {
              title: "Exit Price",
              description:
                "The execution price, or average execution price, at which a position is closed or reduced.",
              color: "#a78bfa",
            },
            {
              title: "Long Position",
              description:
                "A position that generally benefits from an increase in the underlying asset's price.",
              color: "#22c55e",
            },
            {
              title: "Short Position",
              description:
                "A position that generally benefits from a decrease in the underlying asset's price.",
              color: "#ef4444",
            },
            {
              title: "Position Size",
              description:
                "The quantity of an asset or trading instrument held within a position.",
              color: "#22d3ee",
            },
            {
              title: "Exposure",
              description:
                "The financial value or sensitivity of a position to changes in market conditions.",
              color: "#a78bfa",
            },
            {
              title: "Notional Value",
              description:
                "The underlying financial value represented by a position or contract.",
              color: "#22d3ee",
            },
            {
              title: "SL — Stop Loss",
              description:
                "A protective exit intended to limit potential losses without guaranteeing an exact execution price.",
              color: "#ef4444",
            },
            {
              title: "TP — Take Profit",
              description:
                "A predefined exit intended to realize profits when specified conditions are satisfied.",
              color: "#22c55e",
            },
            {
              title: "Derivative",
              description:
                "A financial instrument whose value is derived from an underlying asset, index, rate, or other reference.",
              color: "#22d3ee",
            },
            {
              title: "Futures Contract",
              description:
                "A standardized agreement to buy, sell, or financially settle an underlying asset according to specified contract terms.",
              color: "#a78bfa",
            },
            {
              title: "Perpetual Contract",
              description:
                "A derivative contract designed without a fixed expiration date.",
              color: "#22d3ee",
            },
            {
              title: "Leverage",
              description:
                "A financial arrangement that allows market exposure greater than the capital committed, amplifying potential gains and losses.",
              color: "#eab308",
            },
            {
              title: "Margin",
              description:
                "Funds or eligible collateral required to establish or maintain a leveraged position.",
              color: "#22d3ee",
            },
            {
              title: "Initial Margin",
              description:
                "The collateral required to establish a leveraged position.",
              color: "#22c55e",
            },
            {
              title: "Maintenance Margin",
              description:
                "The minimum collateral or account equity required to maintain a leveraged position.",
              color: "#f97316",
            },
            {
              title: "Liquidation",
              description:
                "The forced reduction or closure of a leveraged position when applicable margin requirements are no longer satisfied.",
              color: "#ef4444",
            },
            {
              title: "Funding Rate",
              description:
                "A periodic rate used to calculate funding payments associated with perpetual contracts.",
              color: "#a78bfa",
            },
            {
              title: "Mark Price",
              description:
                "A reference price used by many derivatives platforms for unrealized profit and loss calculations and liquidation assessments.",
              color: "#22d3ee",
            },
            {
              title: "Index Price",
              description:
                "A reference price calculated from one or more underlying market price sources.",
              color: "#22d3ee",
            },
            {
              title: "Open Interest",
              description:
                "The total number of outstanding derivative contracts that have not been closed or settled.",
              color: "#22c55e",
            },
            {
              title: "Cross Margin",
              description:
                "A margin arrangement in which eligible collateral is shared across positions within a designated account.",
              color: "#eab308",
            },
            {
              title: "Isolated Margin",
              description:
                "A margin arrangement in which designated collateral is allocated separately to a particular position.",
              color: "#a78bfa",
            },
          ],
        },

        {
          label: "Financial Measurements",
          heading: "Account Performance and Trading Costs",
          points: [
            {
              title: "Capital",
              description:
                "Financial resources available for investment, trading, or other financial activities.",
              color: "#22d3ee",
            },
            {
              title: "Balance",
              description:
                "The recorded amount of funds or assets in an account according to its accounting method.",
              color: "#22c55e",
            },
            {
              title: "Equity",
              description:
                "The net value of an account after accounting for relevant assets, liabilities, and position values.",
              color: "#a78bfa",
            },
            {
              title: "Buying Power",
              description:
                "The purchasing capacity available under an account's applicable rules.",
              color: "#22d3ee",
            },
            {
              title: "PnL — Profit and Loss",
              description:
                "The financial gain or loss associated with a position or collection of trades.",
              color: "#22d3ee",
            },
            {
              title: "Realized PnL",
              description:
                "Profit or loss recognized from positions or portions of positions that have been closed.",
              color: "#22c55e",
            },
            {
              title: "Unrealized PnL",
              description:
                "The estimated profit or loss associated with positions that remain open.",
              color: "#eab308",
            },
            {
              title: "ROI — Return on Investment",
              description:
                "A percentage measurement comparing financial gain or loss with the amount invested.",
              color: "#a78bfa",
            },
            {
              title: "ROE — Return on Equity",
              description:
                "A return measurement relative to equity. Derivatives platforms may use position margin as the reference amount.",
              color: "#22d3ee",
            },
            {
              title: "Drawdown",
              description:
                "A decline in account or portfolio value from a previous peak.",
              color: "#ef4444",
            },
            {
              title: "Maximum Drawdown",
              description:
                "The largest observed peak-to-trough decline during a specified measurement period.",
              color: "#f97316",
            },
            {
              title: "Win Rate",
              description:
                "The percentage of completed trades that produced a profit.",
              color: "#22c55e",
            },
            {
              title: "BE — Break-Even",
              description:
                "The point at which financial gains and losses offset each other after relevant costs.",
              color: "#eab308",
            },
            {
              title: "R:R — Risk-to-Reward Ratio",
              description:
                "A comparison between the planned potential loss and planned potential profit of a trade.",
              color: "#a78bfa",
            },
            {
              title: "R-Multiple",
              description:
                "A trade result expressed as a multiple of its originally planned financial risk.",
              color: "#22d3ee",
            },
            {
              title: "Commission",
              description:
                "A fee charged by a broker or trading service for executing a transaction.",
              color: "#22d3ee",
            },
            {
              title: "Maker",
              description:
                "A market participant whose order adds resting liquidity to an order book.",
              color: "#22c55e",
            },
            {
              title: "Taker",
              description:
                "A market participant whose order executes against existing liquidity in an order book.",
              color: "#f97316",
            },
            {
              title: "Maker Fee",
              description:
                "A trading fee or rebate associated with adding liquidity to an order book.",
              color: "#22c55e",
            },
            {
              title: "Taker Fee",
              description:
                "A trading fee associated with removing existing liquidity from an order book.",
              color: "#eab308",
            },
            {
              title: "Borrowing Cost",
              description:
                "A charge associated with borrowing funds or assets for financial activities.",
              color: "#ef4444",
            },
            {
              title: "Funding Payment",
              description:
                "A periodic payment received or paid by perpetual contract position holders according to applicable funding rules.",
              color: "#a78bfa",
            },
          ],
        },

        {
          label: "Everyday Trading Language",
          heading: "Common Trading Expressions",
          points: [
            {
              title: "FOMO — Fear of Missing Out",
              description:
                "Emotional pressure to participate in a perceived opportunity before it disappears.",
              color: "#f97316",
            },
            {
              title: "FUD — Fear, Uncertainty, and Doubt",
              description:
                "A term used to describe information or sentiment that creates concern or uncertainty around an asset or market.",
              color: "#eab308",
            },
            {
              title: "DYOR — Do Your Own Research",
              description:
                "An expression encouraging independent evaluation of information before making financial decisions.",
              color: "#22c55e",
            },
            {
              title: "DCA — Dollar-Cost Averaging",
              description:
                "An approach involving investing predetermined monetary amounts at regular intervals regardless of current asset prices.",
              color: "#22d3ee",
            },
            {
              title: "HODL",
              description:
                "A cryptocurrency expression describing the practice of continuing to hold an asset despite market fluctuations.",
              color: "#a78bfa",
            },
            {
              title: "Whale",
              description:
                "An informal term for a market participant holding or trading a particularly large quantity of an asset.",
              color: "#22d3ee",
            },
            {
              title: "Bull Trap",
              description:
                "An apparent bullish breakout or upward movement that fails and reverses downward.",
              color: "#ef4444",
            },
            {
              title: "Bear Trap",
              description:
                "An apparent bearish breakdown or downward movement that fails and reverses upward.",
              color: "#22c55e",
            },
            {
              title: "Pump and Dump",
              description:
                "A manipulative scheme involving artificially inflating an asset's price before selling holdings to profit from the increase.",
              color: "#ef4444",
            },
          ],
        },
      ]}

      questions={[
        "What is the difference between a pullback, correction, and reversal?",
        "What is the difference between bid, ask, and spread?",
        "What is the difference between liquidity and trading volume?",
        "What is market capitalization and how is it calculated?",
        "What is the difference between margin and leverage?",
        "What is the difference between realized and unrealized PnL?",
        "What is the difference between maker and taker fees?",
        "What do common trading expressions such as FOMO, FUD, and DYOR mean?",
      ]}
    />
  );
}