import type { DeviceStatus } from '../../types/device';
import { ApiError, isRecord, requestJson } from './client';

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}
export function parseDeviceStatus(value: unknown): DeviceStatus {
  if (
    !isRecord(value) ||
    typeof value.deviceId !== 'string' ||
    typeof value.online !== 'boolean' ||
    !(value.presence === 'ONLINE' || value.presence === 'OFFLINE' || value.presence === 'UNKNOWN') ||
    typeof value.mqttConnected !== 'boolean' ||
    !isNullableString(value.wifiSsid) ||
    !isNullableString(value.ipAddress) ||
    !(value.wifiRssiDbm === null || (typeof value.wifiRssiDbm === 'number' && Number.isFinite(value.wifiRssiDbm))) ||
    typeof value.uptimeMs !== 'number' ||
    !Number.isSafeInteger(value.uptimeMs) || value.uptimeMs < 0 ||
    !isNullableString(value.firmwareVersion) ||
    typeof value.lastSeenAtMs !== 'number' ||
    !Number.isSafeInteger(value.lastSeenAtMs) || value.lastSeenAtMs < 0
  ) {
    throw new ApiError('Backend trả về trạng thái thiết bị không hợp lệ.', 502, 'INVALID_STATUS_PAYLOAD');
  }
  return value as unknown as DeviceStatus;
}
export async function getDeviceStatus(signal?: AbortSignal): Promise<DeviceStatus> {
  return parseDeviceStatus(await requestJson('/api/status', { signal }));
}
