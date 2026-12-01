import type Database from "better-sqlite3";
import type { SqliteDatabase } from "../database/database.js";
import type { DevicePresence } from "../../../shared/src/types/mqtt.js";

export interface StatusRecord {
  deviceId: string;
  schemaVersion: 1;
  online: boolean;
  wifiSsid: string | null;
  ipAddress: string | null;
  wifiRssiDbm: number;
  uptimeMs: number;
  firmwareVersion: string;
  lastSeenAtMs: number;
}
export interface StatusView {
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
interface StatusRow {
  device_id: string;
  online: number;
  wifi_ssid: string | null;
  ip_address: string | null;
  wifi_rssi_dbm: number | null;
  uptime_ms: number;
  firmware_version: string | null;
  last_seen_at_ms: number;
}
interface UpsertParams {
  deviceId: string;
  schemaVersion: number;
  online: number;
  wifiSsid: string | null;
  ipAddress: string | null;
  wifiRssiDbm: number;
  uptimeMs: number;
  firmwareVersion: string;
  lastSeenAtMs: number;
}
export class StatusRepository {
  private readonly upsertStatement: Database.Statement<UpsertParams>;
  private readonly getStatement: Database.Statement<[string], StatusRow>;
  private readonly touchLastSeenStatement: Database.Statement<[number, string]>;
  private readonly setOnlineStatement: Database.Statement<[number, string]>;

  constructor(database: SqliteDatabase) {
    this.upsertStatement = database.prepare<UpsertParams>(`
      INSERT INTO device_status (
        device_id, schema_version, online, wifi_ssid, ip_address,
        wifi_rssi_dbm, uptime_ms, firmware_version, last_seen_at_ms
      ) VALUES (
        @deviceId, @schemaVersion, @online, @wifiSsid, @ipAddress,
        @wifiRssiDbm, @uptimeMs, @firmwareVersion, @lastSeenAtMs
      )
      ON CONFLICT(device_id) DO UPDATE SET
        schema_version = excluded.schema_version,
        online = excluded.online,
        wifi_ssid = excluded.wifi_ssid,
        ip_address = excluded.ip_address,
        wifi_rssi_dbm = excluded.wifi_rssi_dbm,
        uptime_ms = excluded.uptime_ms,
        firmware_version = excluded.firmware_version,
        last_seen_at_ms = excluded.last_seen_at_ms
    `);
    this.getStatement = database.prepare<[string], StatusRow>(`
      SELECT device_id, online, wifi_ssid, ip_address, wifi_rssi_dbm,
             uptime_ms, firmware_version, last_seen_at_ms
      FROM device_status WHERE device_id = ?
    `);
    this.touchLastSeenStatement = database.prepare<[number, string]>(`
      UPDATE device_status
      SET last_seen_at_ms = MAX(last_seen_at_ms, ?)
      WHERE device_id = ?
    `);
    this.setOnlineStatement = database.prepare<[number, string]>(`
      UPDATE device_status SET online = ? WHERE device_id = ?
    `);
  }
  upsert(record: StatusRecord): void {
    this.upsertStatement.run({ ...record, online: record.online ? 1 : 0 });
  }
  findByDeviceId(deviceId: string): StatusView | null {
    const row = this.getStatement.get(deviceId);
    if (!row) return null;
    return {
      deviceId: row.device_id,
      online: row.online === 1,
      presence: "UNKNOWN",
      mqttConnected: false,
      wifiSsid: row.wifi_ssid,
      ipAddress: row.ip_address,
      wifiRssiDbm: row.wifi_rssi_dbm,
      uptimeMs: row.uptime_ms,
      firmwareVersion: row.firmware_version,
      lastSeenAtMs: row.last_seen_at_ms,
    };
  }
  touchLastSeen(deviceId: string, receivedAtMs: number): void {
    this.touchLastSeenStatement.run(receivedAtMs, deviceId);
  }
  setAvailabilityOnline(deviceId: string, online: boolean): void {
    this.setOnlineStatement.run(online ? 1 : 0, deviceId);
  }
}
