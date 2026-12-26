export const CRYPTO_ASSETS = [
  { symbol: "BTC", name: "Bitcoin", productId: "BTC-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "ETH", name: "Ethereum", productId: "ETH-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "SOL", name: "Solana", productId: "SOL-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "XRP", name: "XRP", productId: "XRP-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "DOGE", name: "Dogecoin", productId: "DOGE-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "ADA", name: "Cardano", productId: "ADA-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "BNB", name: "BNB", productId: "BNB-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "LINK", name: "Chainlink", productId: "LINK-USD", priceIncrement: 0.001, precision: 3 },
  { symbol: "AVAX", name: "Avalanche", productId: "AVAX-USD", priceIncrement: 0.001, precision: 3 },
  { symbol: "SUI", name: "Sui", productId: "SUI-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "HBAR", name: "Hedera", productId: "HBAR-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "LTC", name: "Litecoin", productId: "LTC-USD", priceIncrement: 0.001, precision: 3 },
  { symbol: "BCH", name: "Bitcoin Cash", productId: "BCH-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "DOT", name: "Polkadot", productId: "DOT-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "UNI", name: "Uniswap", productId: "UNI-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "AAVE", name: "Aave", productId: "AAVE-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "ATOM", name: "Cosmos", productId: "ATOM-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "NEAR", name: "NEAR Protocol", productId: "NEAR-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "SHIB", name: "Shiba Inu", productId: "SHIB-USD", priceIncrement: 0.00000001, precision: 8 },
  { symbol: "PEPE", name: "Pepe", productId: "PEPE-USD", priceIncrement: 0.00000001, precision: 8 },
  { symbol: "OP", name: "Optimism", productId: "OP-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "ENS", name: "Ethereum Name Service", productId: "ENS-USD", priceIncrement: 0.001, precision: 3 },
  { symbol: "RENDER", name: "Render", productId: "RENDER-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "INJ", name: "Injective", productId: "INJ-USD", priceIncrement: 0.001, precision: 3 },
  { symbol: "ARB", name: "Arbitrum", productId: "ARB-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "HYPE", name: "Hyperliquid", productId: "HYPE-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "ZEC", name: "Zcash", productId: "ZEC-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "XLM", name: "Stellar Lumens", productId: "XLM-USD", priceIncrement: 0.000001, precision: 6 },
  { symbol: "TAO", name: "Bittensor", productId: "TAO-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "CRO", name: "Cronos", productId: "CRO-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "ENA", name: "Ethena", productId: "ENA-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "QNT", name: "Quant", productId: "QNT-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "VVV", name: "Venice Token", productId: "VVV-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "PAXG", name: "PAX Gold", productId: "PAXG-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "MORPHO", name: "Morpho", productId: "MORPHO-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "PUMP", name: "Pump.fun", productId: "PUMP-USD", priceIncrement: 0.000001, precision: 6 },
  { symbol: "ASTER", name: "Aster", productId: "ASTER-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "SKY", name: "Sky", productId: "SKY-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "WLD", name: "Worldcoin", productId: "WLD-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "ALGO", name: "Algorand", productId: "ALGO-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "ICP", name: "Internet Computer", productId: "ICP-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "ETC", name: "Ethereum Classic", productId: "ETC-USD", priceIncrement: 0.001, precision: 3 },
  { symbol: "ONDO", name: "Ondo", productId: "ONDO-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "PEARL", name: "Pearl", productId: "PEARL-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "POL", name: "Polygon Ecosystem Token", productId: "POL-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "CAKE", name: "PancakeSwap", productId: "CAKE-USD", priceIncrement: 0.001, precision: 3 },
  { symbol: "STRK", name: "Starknet Token", productId: "STRK-USD", priceIncrement: 0.00001, precision: 5 },
  { symbol: "ZRO", name: "LayerZero", productId: "ZRO-USD", priceIncrement: 0.0001, precision: 4 },
  { symbol: "DASH", name: "Dash", productId: "DASH-USD", priceIncrement: 0.01, precision: 2 },
  { symbol: "VET", name: "vechain", productId: "VET-USD", priceIncrement: 0.000001, precision: 6 },
] as const;

export type AssetSymbol =
  (typeof CRYPTO_ASSETS)[number]["symbol"];

export const COINBASE_SPOT_PRODUCT_IDS =
  Object.fromEntries(
    CRYPTO_ASSETS.map(({ symbol, productId }) => [
      symbol,
      productId,
    ])
  ) as Record<AssetSymbol, string>;

export function getCryptoPriceFormat(symbol: AssetSymbol) {
  const asset = CRYPTO_ASSETS.find(
    (item) => item.symbol === symbol
  );

  return {
    precision: asset?.precision ?? 2,
    minMove: asset?.priceIncrement ?? 0.01,
  };
}
