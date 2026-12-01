export interface TelemetryPayload { schemaVersion: 1; deviceId: string; temperatureC: number | null; humidityPct: number | null; lightRaw: number; dhtValid: boolean; uptimeMs: number; }
export interface StatusPayload { schemaVersion: 1; deviceId: string; wifiSsid?: string | null; ipAddress?: string | null; wifiRssiDbm: number; uptimeMs: number; firmwareVersion: string; }
export type DevicePresence = 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
