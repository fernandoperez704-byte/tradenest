import "server-only";

export async function fetchFullCoinbaseHigherTimeframeHistory(
  timeframe: "1W" | "1MO",
  endTime: number,
  fetchCandles: (
    start: number,
    end: number
  ) => Promise<any[]>
) {
  const earliestTime =
    Math.floor(Date.UTC(2010, 0, 1) / 1000);

  const timeframeSeconds =
    timeframe === "1W" ? 604800 : 2678400;

  const windowIntervals =
    timeframe === "1MO" ? 290 : 299;

  const windows: Array<{
    start: number;
    end: number;
  }> = [];

  let cursorEnd = endTime;

  while (cursorEnd >= earliestTime) {
    const cursorStart = Math.max(
      earliestTime,
      cursorEnd - timeframeSeconds * windowIntervals
    );

    windows.push({
      start: cursorStart,
      end: cursorEnd,
    });

    cursorEnd = cursorStart - 1;
  }

  const batches = await Promise.all(
    windows.map(({ start, end }) =>
      fetchCandles(start, end)
    )
  );

  const uniqueCandles = new Map<number, any>();

  for (const batch of batches) {
    for (const candle of batch) {
      const time = Number(candle.start);

      if (
        Number.isFinite(time) &&
        time >= earliestTime &&
        time <= endTime
      ) {
        uniqueCandles.set(time, candle);
      }
    }
  }

  return Array.from(uniqueCandles.values());
}