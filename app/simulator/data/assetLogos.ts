const cryptoLogoOverrides: Record<string, string> = {
  HYPE: "https://coin-images.coingecko.com/coins/images/50882/large/hyperliquid.jpg?1729431300",
  TAO: "https://coin-images.coingecko.com/coins/images/28452/large/ARUsPeNQ_400x400.jpeg?1696527447",
  CRO: "https://coin-images.coingecko.com/coins/images/7310/large/CRO.png?1794186148",
  ENA: "https://coin-images.coingecko.com/coins/images/36530/large/ethena.png?1711701436",
  VVV: "https://coin-images.coingecko.com/coins/images/54023/large/VVV_Token_Transparent.png?1741856877",
  MORPHO: "https://coin-images.coingecko.com/coins/images/29837/large/Morpho-token-icon.png?1726771230",
  PUMP: "https://coin-images.coingecko.com/coins/images/67164/large/pump.jpg?1751949376",
  ASTER: "https://coin-images.coingecko.com/coins/images/69040/large/_ASTER.png?1757326782",
  WLD: "https://coin-images.coingecko.com/coins/images/31069/large/worldcoin.jpeg?1696529903",
  ONDO: "https://coin-images.coingecko.com/coins/images/26580/large/ONDO.png?1696525656",
  PEARL: "https://coin-images.coingecko.com/coins/images/102173580/large/pearl.png?1780324634",
  POL: "https://coin-images.coingecko.com/coins/images/32440/large/pol.png?1759114181",
  STRK: "https://coin-images.coingecko.com/coins/images/26433/large/starknet.png?1696525507",
  ZRO: "https://coin-images.coingecko.com/coins/images/28206/large/ftxG9_TJ_400x400.jpeg?1696527208",
};

export function getCryptoLogoUrl(symbol: string): string {
  return cryptoLogoOverrides[symbol] ??
    (
      symbol === "PEPE"
        ? "https://coin-images.coingecko.com/coins/images/29850/large/pepe-token.jpeg?1696528776"
        : symbol === "RENDER"
          ? "https://coin-images.coingecko.com/coins/images/11636/large/rndr.png"
          : symbol === "ARB"
            ? "https://coin-images.coingecko.com/coins/images/16547/large/arb.jpg?1721358242"
            : symbol === "SUI"
              ? "https://coin-images.coingecko.com/coins/images/26375/large/sui_asset.jpeg"
              : `https://cdn.jsdelivr.net/gh/prasangapokharel/crypto-icons@v1.0.0/crypto/${symbol.replace("USDT", "").toLowerCase()}.svg`
    );
}

const stockLogoOverrides: Record<string, string> = {
  SPY: "/stocks/state-street.png",
  DIA: "/stocks/state-street.png",
  QQQ: "/stocks/QQQ.png",
  IWM: "/stocks/IWM.png",
  VTI: "/stocks/VTI.png",
};

export function getStockLogoUrl(symbol: string): string {
  return stockLogoOverrides[symbol] ??
    `https://cdn.jsdelivr.net/gh/webclinic017/ticker-logo-icons@main/ticker_icons/${symbol}.png`;
}
