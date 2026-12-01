export type DevicePresence = 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
export interface DeviceStatus {
  deviceId: string;
  online: boolean;
  presence: DevicePresence;
  mqttConnected: boolean;
  wifiSsid: string | null;
  ipAddress: string | null;
  wifiRssiDbm: number | null;
  uptimeMs: number;
  firmwareVersion: string | null;
  lastSeenAtMs: number;
}
