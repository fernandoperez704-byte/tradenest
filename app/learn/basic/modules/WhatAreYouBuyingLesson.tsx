"use client";

import BasicLessonLayout from "../components/BasicLessonLayout";

type WhatAreYouBuyingLessonProps = {
  isCompleted: boolean;
  onComplete: () => void;
};

export default function WhatAreYouBuyingLesson({
  isCompleted,
  onComplete,
}: WhatAreYouBuyingLessonProps) {
  return (
    <BasicLessonLayout
      lessonId="buying"
      title="What Are You Buying?"
      description="Understand the different financial assets and instruments available to traders, what they represent, and how their risks differ."

      isCompleted={isCompleted}
      onComplete={onComplete}

      sections={[
        {
          label: "Understanding Financial Markets",
          heading: "Know What You Are Trading",
          image: "/learn/markets/what-are-you-buying.png",
          imageAlt: "Overview of different financial markets",
          paragraphs: [
            "Before learning charts, indicators, or trading strategies, you need to understand what you are actually buying or trading.",

            "Financial markets include stocks, cryptocurrencies, currencies, indices, futures, and options. Although their charts may look similar, these instruments represent different things and carry different risks.",

            "Some instruments provide direct ownership of an asset, while others provide exposure to its price through a financial contract.",

            "Understanding these differences helps traders evaluate risk, choose appropriate markets, and avoid trading instruments they do not fully understand.",
          ],
        },

        {
          label: "Stocks",
          heading: "Owning Part of a Company",
          image: "/learn/markets/stocks.png",
          imageAlt: "Visual example of company ownership through shares",
          paragraphs: [
            "When a company is established, its ownership can be divided into individual units called shares. These shares represent portions of ownership in the business.",

            "Companies can issue new shares to raise money for business operations, expansion, product development, or other financial needs.",

            "When a private company decides to offer its shares to the public, it may do so through an Initial Public Offering (IPO), allowing public investors to purchase shares.",

            "When you purchase a stock, you acquire a portion of ownership in the company and become a shareholder. For example, if a hypothetical company has 1,000 outstanding shares and you purchase one share, you own 0.1% of that company.",

            "After shares are issued, investors can buy and sell existing shares in the secondary market. The money generally goes to the investor selling the shares rather than directly to the company.",

            "Stock prices can change based on company earnings, business performance, economic conditions, news, and investor expectations.",

            "Some companies distribute a portion of their earnings to shareholders through dividends, although dividends are not guaranteed.",

            "Before trading a stock, understand the company behind its ticker symbol and the factors that may influence its value.",
          ],
        },

        {
          label: "Cryptocurrency",
          heading: "Trading Digital Assets",
          image: "/learn/markets/crypto.png",
          imageAlt: "Visual example of cryptocurrency creation and digital ownership",
          paragraphs: [
            "Cryptocurrencies are created through computer software that defines how digital coins or tokens are issued, transferred, and recorded. Most cryptocurrencies operate using blockchain technology.",

            "The creation of new cryptocurrency units depends on the rules of each network. Bitcoin issues new coins through mining, while Ethereum uses a proof-of-stake system. Other digital tokens can be created through smart contracts on existing blockchain networks.",

            "Cryptocurrencies are created for different purposes, including transferring value, paying network fees, supporting decentralized applications, and accessing digital services.",

            "When you purchase cryptocurrency in the spot market, you acquire digital assets rather than shares of ownership in a company. These assets can be held through a cryptocurrency exchange or transferred to a compatible digital wallet.",

            "For example, if you purchase 0.01 Bitcoin, you acquire a fraction of one Bitcoin rather than ownership in the Bitcoin network or a company.",

            "Cryptocurrencies can be bought and sold through exchanges, where market participants trade digital assets against traditional currencies or other cryptocurrencies.",

            "Cryptocurrency prices can be influenced by adoption, market demand, token supply, regulation, technological developments, and investor sentiment.",

            "Crypto markets generally operate 24 hours a day, seven days a week. Traders should understand the purpose, supply, security, and risks of a cryptocurrency before trading it, as prices can fluctuate significantly and digital assets may lose substantial value.",
          ],
        },

        {
          label: "Forex",
          heading: "Trading Currency Pairs",
          image: "/learn/markets/forex.png",
          imageAlt: "Visual example of exchanging currencies",
          paragraphs: [
            "National currencies are established through monetary systems and issued under the authority of governments or central banks. Commercial banks also create money through lending.",

            "Currencies allow people, businesses, and governments to purchase goods, pay for services, save money, and conduct financial transactions.",

            "Because different countries use different currencies, a system is needed to exchange one currency for another. This is the purpose of the foreign exchange market, commonly known as Forex.",

            "Currencies are traded in pairs, such as EUR/USD. The first currency is called the base currency, and the second is called the quote currency.",

            "For example, if EUR/USD is priced at 1.10, one euro is worth 1.10 US dollars. Exchanging 100 euros would provide 110 US dollars before fees.",

            "Forex trading involves buying one currency while selling another, or gaining exposure to changes in their exchange rate through financial contracts.",

            "Currency values are influenced by interest rates, inflation, economic conditions, central bank decisions, and international events.",

            "The Forex market generally operates 24 hours a day, five days a week. Traders should understand the economic conditions affecting both currencies and the additional financial risks associated with leveraged trading.",
          ],
        },

        {
          label: "Market Indices",
          heading: "Measuring a Group of Assets",
          image: "/learn/markets/index.png",
          imageAlt: "Visual example of how a market index is constructed",
          paragraphs: [
            "Market indices are created by financial organizations that select a group of assets according to specific rules, such as company size, industry, geographic location, or market eligibility.",

            "The purpose of an index is to measure the collective performance of its selected assets, allowing investors and traders to evaluate a particular market, industry, or segment of the economy.",

            "Each index follows a calculation method that determines how much influence each component has on its overall value. Some indices are weighted by market capitalization, others by share price, and others assign equal weight to their components.",

            "For example, the S&P 500 tracks approximately 500 leading US companies and uses float-adjusted market capitalization weighting. Larger companies generally have a greater influence on its movements.",

            "If a hypothetical index contains five equally weighted stocks and four remain unchanged while one increases by 10%, the index would increase by approximately 2%.",

            "Index providers periodically review their components and may add, remove, or adjust the weighting of assets according to their established methodology.",

            "An index is a calculated measurement rather than an asset that can be purchased directly. Investors and traders can gain exposure to an index through instruments such as exchange-traded funds, futures, and options.",

            "Indices help traders evaluate broader market conditions and compare market performance. However, exposure to multiple companies does not eliminate financial risk, and heavily weighted components can significantly influence index movements.",
          ],
        },

        {
          label: "Futures",
          heading: "Trading Financial Contracts",
          image: "/learn/markets/futures.png",
          imageAlt: "Visual example of a futures contract between two parties",
          paragraphs: [
            "Futures markets developed from agreements between producers and buyers who wanted to establish prices for goods before they were delivered. These agreements helped businesses manage the uncertainty of future price changes.",

            "For example, a farmer may want to secure a selling price for wheat before harvest, while a food manufacturer may want to secure a purchase price before the wheat becomes available.",

            "Modern futures exchanges establish standardized contracts that define the underlying asset, contract size, expiration date, and settlement requirements. New contracts are created when market participants establish matching long and short positions.",

            "Futures contracts allow participants to gain exposure to commodities, currencies, cryptocurrencies, stock market indices, and other assets without necessarily purchasing the underlying asset directly.",

            "A trader who takes a long position generally benefits when the futures price increases, while a trader who takes a short position generally benefits when the futures price decreases.",

            "Traditional futures contracts have expiration dates and may be settled through physical delivery or cash settlement. Traders can also close their positions before expiration. Perpetual futures generally have no fixed expiration date and commonly use funding payments.",

            "Futures are used both to manage existing financial risks through hedging and to speculate on future price movements.",

            "Futures commonly involve margin and leverage, which can magnify both gains and losses. Traders must understand contract specifications, margin requirements, settlement conditions, and liquidation risks before trading these instruments.",
          ],
        },

        {
          label: "Options",
          heading: "Understanding Rights and Obligations",
          image: "/learn/markets/options.png",
          imageAlt: "Visual example of call and put option contracts",
          paragraphs: [
            "Options developed from agreements that allowed participants to secure the right to buy or sell an asset at an agreed price without being required to complete the transaction.",

            "These contracts allow market participants to manage financial risks, protect existing investments, or speculate on future price movements.",

            "Modern options exchanges establish standardized contracts that define the underlying asset, contract size, strike price, expiration date, and exercise conditions.",

            "An option buyer pays a price called a premium to acquire a contractual right. The option seller receives the premium and accepts the corresponding obligation if the option is exercised and assigned.",

            "A call option gives its buyer the right to buy the underlying asset at the strike price, while a put option gives its buyer the right to sell it at the strike price, subject to the contract terms.",

            "For example, a call option with a strike price of $100 gives its buyer the right to purchase the underlying asset at $100 under the contract terms, even if its market price rises above that level. Profitability also depends on the premium paid and other costs.",

            "Traders can buy and sell option contracts before expiration. Option prices are influenced by the underlying asset price, volatility, strike price, and remaining time until expiration.",

            "An option buyer can lose the entire premium paid, while certain option-selling strategies can produce substantially greater losses. Traders should understand contract specifications, exercise conditions, and potential losses before trading options.",
          ],
        },
      ]}

      questions={[
        "What is a stock?",
        "How does owning a stock differ from owning cryptocurrency?",
        "What is crypto?",
        "What are the main risks of different financial instruments?",
        "What is the difference between owning an asset and trading a contract?",
        "How do currency pairs work?",
        "Can I buy a market index directly?",
        "What is the difference between futures and options?",
      ]}
    />
  );
}