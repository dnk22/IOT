import { formatClockTime } from '../../utils/formatTime';

interface TemperatureCardProps {
  value: number | null;
  ema: number | null;
  valid: boolean;
  receivedAtMs: number | null;
  offline: boolean;
}

export function TemperatureCard({ value, ema, valid, receivedAtMs, offline }: TemperatureCardProps) {
  const available = valid && value !== null;
  return (
    <article className={`metric-card group ${offline ? 'border-tertiary/30 opacity-75' : ''}`}>
      <div className="metric-heading">
        <span className="material-symbols-outlined text-[19px] text-tertiary" aria-hidden="true">device_thermostat</span>
        <span>Nhiệt độ</span>
        {offline ? (
          <span className="ml-auto rounded border border-tertiary/35 bg-tertiary/10 px-1.5 py-0.5 text-[8px] text-tertiary">NGOẠI TUYẾN</span>
        ) : (
          <span className={`ml-auto h-1.5 w-1.5 rounded-full ${available ? 'bg-secondary shadow-[0_0_8px_rgba(78,222,163,0.8)]' : 'bg-error'}`} />
        )}
      </div>
      <div className="mt-4 flex items-baseline gap-1.5">
        <span className="metric-value">{available ? value.toFixed(1) : '--'}</span>
        <span className="metric-unit">°C</span>
      </div>
      <div className="metric-footer">
        <span className="rounded bg-surface-lowest px-1.5 py-0.5 text-outline">
          {offline ? `Dữ liệu cuối: ${formatClockTime(receivedAtMs)} · ` : ''}Trung bình: {ema === null ? '--' : `${ema.toFixed(1)}°C`}{offline ? '' : ` · ${formatClockTime(receivedAtMs)}`}
        </span>
      </div>
    </article>
  );
}
