export interface ChartStats {
  current: number | null;
  min: number | null;
  max: number | null;
  average: number | null;
}

export function getChartStats(values: Array<number | null | undefined>): ChartStats {
  const validValues = values.filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
  if (validValues.length === 0) {
    return { current: null, min: null, max: null, average: null };
  }

  const total = validValues.reduce((sum, value) => sum + value, 0);
  return {
    current: validValues[validValues.length - 1],
    min: Math.min(...validValues),
    max: Math.max(...validValues),
    average: total / validValues.length,
  };
}

export function formatStat(value: number | null, fractionDigits = 1): string {
  return value === null ? '--' : value.toFixed(fractionDigits);
}

interface AdaptiveAxisOptions {
  hardMin: number;
  hardMax: number;
  minSpan: number;
  tickSize: number;
  fallback: [number, number];
  paddingRatio?: number;
}

/**
 * Fit the Y axis around the displayed EMA series, with breathing room and
 * a minimum span so small sensor noise does not fill the whole chart.
 * Physical bounds still apply (humidity 0–100%, ADC 0–4095, etc.).
 */
export function getAdaptiveYAxisDomain(
  values: Array<number | null | undefined>,
  { hardMin, hardMax, minSpan, tickSize, fallback, paddingRatio = 0.15 }: AdaptiveAxisOptions,
): [number, number] {
  const finite = values.filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
  if (finite.length === 0) return fallback;

  const observedMin = Math.min(...finite);
  const observedMax = Math.max(...finite);
  const center = (observedMin + observedMax) / 2;
  const fullSpan = hardMax - hardMin;
  const span = Math.min(fullSpan, Math.max(minSpan, (observedMax - observedMin) * (1 + 2 * paddingRatio)));

  let lower = center - span / 2;
  let upper = center + span / 2;

  if (lower < hardMin) {
    upper += hardMin - lower;
    lower = hardMin;
  }
  if (upper > hardMax) {
    lower -= upper - hardMax;
    upper = hardMax;
  }

  lower = Math.max(hardMin, Math.floor(lower / tickSize) * tickSize);
  upper = Math.min(hardMax, Math.ceil(upper / tickSize) * tickSize);

  if (upper - lower < minSpan) {
    if (lower <= hardMin) {
      upper = Math.min(hardMax, lower + minSpan);
    } else {
      lower = Math.max(hardMin, upper - minSpan);
    }
  }

  return [lower, upper];
}
