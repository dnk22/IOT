export type LightLevel = 'VERY_BRIGHT' | 'BRIGHT' | 'NORMAL' | 'DARK' | 'VERY_DARK';

export interface TelemetryReading {
  temperatureC: number | null;
  humidityPct: number | null;
  lightRaw: number;
  temperatureEma: number | null;
  humidityEma: number | null;
  lightEma: number | null;
  lightLevel: LightLevel;
  dhtValid: boolean;
  uptimeMs: number;
  receivedAtMs: number;
}

export type TelemetryHistoryPoint = TelemetryReading;

export interface TelemetryHistoryResponse {
  items: TelemetryHistoryPoint[];
}

// About ten minutes at the normal ESP32 cadence of one sample every two seconds.
// This is a frontend-only window; the backend retains all incoming raw samples.
export const MAX_CHART_POINTS = 150;
