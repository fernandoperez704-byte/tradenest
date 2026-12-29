export function calculateWilderRSISeries(
  candles: readonly { close: number }[],
  period = 14
): Array<number | null> {
  const values: Array<number | null> =
    new Array(candles.length).fill(null);

  if (!Number.isSafeInteger(period) || period < 1) {
    return values;
  }

  let previousClose: number | null = null;
  let changes = 0;
  let averageGain = 0;
  let averageLoss = 0;

  for (let i = 0; i < candles.length; i++) {
    const close = candles[i].close;

    if (!Number.isFinite(close) || close <= 0) {
      previousClose = null;
      changes = 0;
      averageGain = 0;
      averageLoss = 0;
      continue;
    }

    if (previousClose === null) {
      previousClose = close;
      continue;
    }

    const change = close - previousClose;
    previousClose = close;

    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);

    if (changes < period) {
      averageGain += gain;
      averageLoss += loss;
      changes++;

      if (changes < period) continue;

      averageGain /= period;
      averageLoss /= period;
    } else {
      averageGain =
        (averageGain * (period - 1) + gain) / period;

      averageLoss =
        (averageLoss * (period - 1) + loss) / period;
    }

    let rsi: number;

    if (averageGain === 0 && averageLoss === 0) {
      rsi = 50;
    } else if (averageLoss === 0) {
      rsi = 100;
    } else if (averageGain === 0) {
      rsi = 0;
    } else {
      rsi = 100 - 100 / (1 + averageGain / averageLoss);
    }

    values[i] = Number(rsi.toFixed(2));
  }

  return values;
}
