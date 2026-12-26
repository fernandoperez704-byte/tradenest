import { CRYPTO_ASSETS } from "@/lib/market/cryptoAssets";

export const WATCHLIST = CRYPTO_ASSETS.map(
  ({ symbol, name }) => ({ symbol, name })
);
