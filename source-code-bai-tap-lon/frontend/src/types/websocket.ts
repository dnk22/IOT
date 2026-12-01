import type { DeviceStatus } from './device';
import type { TelemetryReading } from './telemetry';
export type WebSocketConnectionState = 'connecting' | 'connected' | 'disconnected';
export type WebSocketMessage =
  | { type: 'telemetry'; data: TelemetryReading }
  | { type: 'status'; data: DeviceStatus };
