import type { DeviceStatus } from '../../types/device';
import { StatusBadge } from '../common/StatusBadge';
import { Toggle } from '../common/Toggle';
import type { Theme } from '../../hooks/useTheme';

interface DashboardHeaderProps {
  status: DeviceStatus | null;
  controlsVisible: boolean;
  onControlsVisibleChange: (visible: boolean) => void;
  theme: Theme;
  onThemeToggle: () => void;
}

export function DashboardHeader({
  status,
  controlsVisible,
  onControlsVisibleChange,
  theme,
  onThemeToggle,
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

  // Backend MQTT and ESP32 presence are independent connection states.
  // ESP32 MQTT connectivity is inferred from its online presence, not the
  // backend's mqttConnected field.
  const backendMqttLabel = !status
    ? 'MQTT: --'
    : status.mqttConnected
      ? 'MQTT: OK'
      : 'MQTT: ERROR';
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
            aria-label="Trạng thái kết nối thiết bị"
          >
            <div className="flex min-w-0 items-center gap-2 overflow-x-auto whitespace-nowrap">
              <span className="material-symbols-outlined shrink-0 text-[20px] text-primary" aria-hidden="true">memory</span>
              <span className="shrink-0 font-mono text-[11px] font-semibold tracking-wide">
                {status?.deviceId ?? 'Thiết bị'}
              </span>
              <span className="shrink-0"><StatusBadge label={presenceLabel} tone={presenceTone} pulse={deviceOnline} /></span>
              {deviceOnline && (
                <>
                  <span
                    className="min-w-0 shrink truncate font-mono text-[10px] text-on-surface-variant"
                    title={status?.wifiSsid ?? 'Chưa có thông tin Wi-Fi'}
                  >
                    {status?.wifiSsid ?? 'Chưa có Wi-Fi'}
                  </span>
                  <span className="shrink-0"><StatusBadge label="MQTT: OK" tone="cyan" /></span>
                </>
              )}
            </div>
          </section>

          <section
            className="min-w-0 rounded border border-outline-variant/35 bg-surface-lowest/40 px-3 py-2.5"
            aria-label="Trạng thái kết nối Backend"
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined shrink-0 text-[20px] text-primary" aria-hidden="true">dns</span>
              <span className="shrink-0 font-mono text-[11px] font-semibold tracking-wide">Backend</span>
              <StatusBadge label={backendMqttLabel} tone={backendMqttTone} />
            </div>
          </section>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-end xl:self-auto">
          <label className="flex items-center gap-2 font-mono text-[10px] tracking-wide text-on-surface-variant">
            <span>Hiện khu vực điều khiển</span>
            <Toggle
              checked={controlsVisible}
              onChange={onControlsVisibleChange}
              label="Hiện khu vực điều khiển thủ công và tự động hóa"
            />
          </label>
          <button
            type="button"
            onClick={onThemeToggle}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="flex h-9 w-9 items-center justify-center rounded border border-outline-variant/55 bg-surface-container text-on-surface-variant transition-colors hover:border-primary/60 hover:bg-surface-high hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
              {theme === 'dark' ? 'light_mode' : 'dark_mode'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
