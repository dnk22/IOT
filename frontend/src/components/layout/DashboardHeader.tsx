import type { DeviceStatus } from '../../types/device';
import { StatusBadge } from '../common/StatusBadge';
import { Toggle } from '../common/Toggle';

interface DashboardHeaderProps {
  status: DeviceStatus | null;
  controlsVisible: boolean;
  onControlsVisibleChange: (visible: boolean) => void;
}

export function DashboardHeader({
  status,
  controlsVisible,
  onControlsVisibleChange,
}: DashboardHeaderProps) {
  const presence = status?.presence ?? 'UNKNOWN';
  const deviceOnline = presence === 'ONLINE';
  const presenceLabel = deviceOnline
    ? 'Trực tuyến'
    : presence === 'OFFLINE'
      ? 'Ngoại tuyến'
      : 'Chưa xác định';
  const presenceTone = deviceOnline
    ? 'online'
    : presence === 'OFFLINE'
      ? 'offline'
      : 'warning';

  // mqttConnected describes the Backend -> HiveMQ connection, not the ESP32.
  // ESP32 MQTT reachability is inferred from its online availability/telemetry.
  const backendMqttLabel = !status
    ? 'MQTT chưa xác định'
    : status.mqttConnected
      ? 'MQTT đã kết nối'
      : 'MQTT mất kết nối';
  const backendMqttTone = !status
    ? 'warning'
    : status.mqttConnected
      ? 'cyan'
      : 'offline';

  return (
    <header className="panel mb-4 p-3 sm:p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2">
          <section
            className="min-w-0 rounded border border-outline-variant/35 bg-surface-lowest/40 px-3 py-2.5"
            aria-label="Trạng thái kết nối ESP32"
          >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">memory</span>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wide">ESP32</span>
              <span className="font-mono text-[10px] text-outline">{status?.deviceId ?? 'esp32_01'}</span>
              <StatusBadge label={presenceLabel} tone={presenceTone} pulse={deviceOnline} />
            </div>
            {deviceOnline && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-outline-variant/20 pt-2">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[10px] text-on-surface-variant">
                  <span className="material-symbols-outlined shrink-0 text-[18px] text-primary" aria-hidden="true">wifi</span>
                  <span className="min-w-0 break-all">Wi-Fi: {status?.wifiSsid ?? 'Chưa có thông tin'}</span>
                  {status?.wifiRssiDbm !== null && status?.wifiRssiDbm !== undefined && (
                    <strong className="shrink-0 text-secondary">({status.wifiRssiDbm} dBm)</strong>
                  )}
                </span>
                <StatusBadge label="MQTT đã kết nối" tone="cyan" />
              </div>
            )}
          </section>

          <section
            className="min-w-0 rounded border border-outline-variant/35 bg-surface-lowest/40 px-3 py-2.5"
            aria-label="Trạng thái kết nối Backend"
          >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
              <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">dns</span>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wide">Backend</span>
              <StatusBadge label={backendMqttLabel} tone={backendMqttTone} />
            </div>
          </section>
        </div>

        <label className="flex shrink-0 items-center gap-2 self-end font-mono text-[10px] tracking-wide text-on-surface-variant xl:self-auto">
          <span>Hiện khu vực điều khiển</span>
          <Toggle
            checked={controlsVisible}
            onChange={onControlsVisibleChange}
            label="Hiện khu vực điều khiển thủ công và tự động hóa"
          />
        </label>
      </div>
    </header>
  );
}
