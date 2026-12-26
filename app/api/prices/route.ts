import { CRYPTO_ASSETS } from "@/lib/market/cryptoAssets";
import { NextResponse } from "next/server";

const productMap = CRYPTO_ASSETS.map(
  ({ symbol, productId }) => ({
    symbol: `${symbol}USDT`,
    productId,
  })
);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get("symbol");

    const selectedProducts = symbol
      ? productMap.filter((item) => item.symbol === symbol)
      : productMap;

    if (selectedProducts.length === 0) {
      return NextResponse.json([]);
    }

    const query = new URLSearchParams({
      product_type: "SPOT",
      limit: String(selectedProducts.length),
    });

    for (const product of selectedProducts) {
      query.append("product_ids", product.productId);
    }

    const response = await fetch(
      `https://api.coinbase.com/api/v3/brokerage/market/products?${query}`,
      {
        next: { revalidate: 1 },
        headers: {
          "User-Agent": "TradeNestX",
        },
      }
    );

    if (!response.ok) {
      throw new Error("Coinbase spot prices failed");
    }

    const data = await response.json();

    if (!Array.isArray(data.products)) {
      throw new Error("Invalid Coinbase spot price response");
    }

    const productsById = new Map<string, any>(
      data.products.map((product: any) => [
        product.product_id,
        product,
      ])
    );

    const numeric = (value: unknown): number | null => {
      if (value == null || value === "") return null;

      const number = Number(value);
      return Number.isFinite(number) ? number : null;
    };

    const prices = selectedProducts.map((item) => {
      const product = productsById.get(item.productId);
      const price = numeric(product?.price);

      return {
        symbol: item.symbol,
        price: price !== null && price > 0 ? price : null,
        change24h: numeric(product?.price_percentage_change_24h),
        high24h: numeric(product?.high_24h),
        low24h: numeric(product?.low_24h),
      };
    });

    return NextResponse.json(prices);
  } catch (error) {
    console.error("Price API failed:", error);

    return NextResponse.json(
      { error: "Failed to fetch prices" },
      { status: 500 }
    );
  }
}