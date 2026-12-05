import type { LightLevel } from '../../types/telemetry';
import { formatClockTime } from '../../utils/formatTime';

const lightLevelLabels: Record<LightLevel, string> = {
  VERY_BRIGHT: 'Rất sáng',
  BRIGHT: 'Sáng',
  NORMAL: 'Bình thường',
  DARK: 'Tối',
  VERY_DARK: 'Rất tối',
};

interface LightCardProps {
  value: number | null;
  ema: number | null;
  level: LightLevel | null;
  showSemanticLevel: boolean;
  receivedAtMs: number | null;
  offline: boolean;
}

export function LightCard({ value, ema, level, showSemanticLevel, receivedAtMs, offline }: LightCardProps) {
  return (
    <article className={`metric-card ${offline ? 'border-tertiary/30 opacity-75' : ''}`}>
      <div className="metric-heading">
        <span className="material-symbols-outlined text-[20px] text-tertiary" aria-hidden="true">light_mode</span>
        <span>Cảm biến ánh sáng</span>
        {offline ? (
          <span className="ml-auto rounded border border-tertiary/35 bg-tertiary/10 px-1.5 py-0.5 text-[8px] text-tertiary">NGOẠI TUYẾN</span>
        ) : (
          <span className={`ml-auto h-1.5 w-1.5 rounded-full ${value === null ? 'bg-error' : 'bg-secondary shadow-[0_0_8px_rgba(78,222,163,0.8)]'}`} />
        )}
      </div>
      <div className="mt-4">
        {showSemanticLevel ? (
          <span className="metric-value">
            {level ? `${lightLevelLabels[level]} (${value ?? '--'} ADC)` : '--'}
          </span>
        ) : (
          <div className="flex items-baseline gap-1.5">
            <span className="metric-value">{value ?? '--'}</span>
            <span className="metric-unit">ADC</span>
          </div>
        )}
      </div>
      <div className="metric-footer">
        <span className="rounded bg-surface-lowest px-1.5 py-0.5 text-outline">
          {offline ? `Dữ liệu cuối: ${formatClockTime(receivedAtMs)} · ` : ''}
          {showSemanticLevel
            ? `EMA: ${ema === null ? '--' : ema.toFixed(0)}`
            : `Trung bình: ${ema === null ? '--' : ema.toFixed(0)} · 0–4095`}
        </span>
      </div>
    </article>
  );
}
