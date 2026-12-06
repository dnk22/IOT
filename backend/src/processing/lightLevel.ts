export type LightLevel =
  | "VERY_BRIGHT"
  | "BRIGHT"
  | "NORMAL"
  | "DARK"
  | "VERY_DARK";

// Initial calibration for the current LDR module: stronger light produces
// a lower ADC reading. Classify the raw ADC reading so the label matches the displayed value. These
// semantic thresholds can be recalibrated without changing stored telemetry.
export const LIGHT_LEVEL_THRESHOLDS = {
  veryBrightMax: 799,
  brightMax: 1_599,
  normalMax: 2_499,
  darkMax: 3_299,
} as const;

export function classifyLightLevel(lightRaw: number): LightLevel {
  if (lightRaw <= LIGHT_LEVEL_THRESHOLDS.veryBrightMax) return "VERY_BRIGHT";
  if (lightRaw <= LIGHT_LEVEL_THRESHOLDS.brightMax) return "BRIGHT";
  if (lightRaw <= LIGHT_LEVEL_THRESHOLDS.normalMax) return "NORMAL";
  if (lightRaw <= LIGHT_LEVEL_THRESHOLDS.darkMax) return "DARK";
  return "VERY_DARK";
}
