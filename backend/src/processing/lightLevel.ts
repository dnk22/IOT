export type LightLevel =
  | "VERY_BRIGHT"
  | "BRIGHT"
  | "NORMAL"
  | "DARK"
  | "VERY_DARK";

// Initial calibration for the current LDR module: stronger light produces
// a lower ADC reading. Keep raw/EMA values as the source data so these
// semantic thresholds can be recalibrated without changing stored telemetry.
export const LIGHT_LEVEL_THRESHOLDS = {
  veryBrightMax: 799,
  brightMax: 1_599,
  normalMax: 2_499,
  darkMax: 3_299,
} as const;

export function classifyLightLevel(lightEma: number): LightLevel {
  if (lightEma <= LIGHT_LEVEL_THRESHOLDS.veryBrightMax) return "VERY_BRIGHT";
  if (lightEma <= LIGHT_LEVEL_THRESHOLDS.brightMax) return "BRIGHT";
  if (lightEma <= LIGHT_LEVEL_THRESHOLDS.normalMax) return "NORMAL";
  if (lightEma <= LIGHT_LEVEL_THRESHOLDS.darkMax) return "DARK";
  return "VERY_DARK";
}
