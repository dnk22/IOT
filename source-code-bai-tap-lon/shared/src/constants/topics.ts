const TOPIC_ROOT = 'iot';
export const TELEMETRY_SUBSCRIPTION_TOPIC = `${TOPIC_ROOT}/+/telemetry`;
export const STATUS_SUBSCRIPTION_TOPIC = `${TOPIC_ROOT}/+/status`;
export function telemetryTopic(deviceId: string): string { return `${TOPIC_ROOT}/${deviceId}/telemetry`; }
export function statusTopic(deviceId: string): string { return `${TOPIC_ROOT}/${deviceId}/status`; }
export function availabilityTopic(deviceId: string): string { return `${TOPIC_ROOT}/${deviceId}/availability`; }
