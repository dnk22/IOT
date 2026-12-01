import type { StatusPayload } from "../../../shared/src/types/mqtt.js";
import type { StatusRecord, StatusRepository, StatusView } from "../repositories/statusRepository.js";
import { logger } from "../utils/logger.js";

export interface StatusUpdateConsumer { statusUpdated(receivedAtMs: number): StatusView; }
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function optionalString(value: unknown): boolean {
  return value === undefined || value === null || typeof value === "string";
}
export function isValidStatusPayload(
  value: unknown,
  configuredDeviceId: string,
  topicDeviceId: string,
): value is StatusPayload {
  return (
    isObject(value) && value.schemaVersion === 1 &&
    typeof value.deviceId === "string" && value.deviceId.length > 0 &&
    value.deviceId === configuredDeviceId && value.deviceId === topicDeviceId &&
    optionalString(value.wifiSsid) && optionalString(value.ipAddress) &&
    typeof value.wifiRssiDbm === "number" && Number.isFinite(value.wifiRssiDbm) &&
    typeof value.uptimeMs === "number" && Number.isSafeInteger(value.uptimeMs) &&
    value.uptimeMs >= 0 && typeof value.firmwareVersion === "string" &&
    value.firmwareVersion.length > 0
  );
}
export class StatusService {
  constructor(
    private readonly deviceId: string,
    private readonly repository: StatusRepository,
    private readonly updates: StatusUpdateConsumer,
  ) {}
  handle(payload: unknown, topicDeviceId: string, receivedAtMs: number): StatusView | null {
    if (!isValidStatusPayload(payload, this.deviceId, topicDeviceId)) {
      logger.warn("[Status] Invalid payload dropped.");
      return null;
    }
    const record: StatusRecord = {
      ...payload,
      online: true,
      wifiSsid: payload.wifiSsid ?? null,
      ipAddress: payload.ipAddress ?? null,
      lastSeenAtMs: receivedAtMs,
    };
    try { this.repository.upsert(record); }
    catch (error) {
      logger.error("[Status] Persistence failed", error);
      return null;
    }
    return this.updates.statusUpdated(receivedAtMs);
  }
}
