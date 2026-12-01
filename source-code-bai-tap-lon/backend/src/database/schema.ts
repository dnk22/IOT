import type { SqliteDatabase } from "./database.js";

export function initializeSchema(database: SqliteDatabase): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS sensor_readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      device_id TEXT NOT NULL,
      schema_version INTEGER NOT NULL,
      temperature_c REAL,
      humidity_pct REAL,
      light_raw INTEGER NOT NULL,
      dht_valid INTEGER NOT NULL,
      uptime_ms INTEGER NOT NULL,
      temperature_ema REAL,
      humidity_ema REAL,
      light_ema REAL,
      received_at_ms INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sensor_readings_device_time
      ON sensor_readings(device_id, received_at_ms DESC);
    CREATE TABLE IF NOT EXISTS device_status (
      device_id TEXT PRIMARY KEY,
      schema_version INTEGER NOT NULL,
      online INTEGER NOT NULL,
      wifi_ssid TEXT,
      ip_address TEXT,
      wifi_rssi_dbm INTEGER,
      uptime_ms INTEGER NOT NULL,
      firmware_version TEXT,
      last_seen_at_ms INTEGER NOT NULL
    );
  `);
}
