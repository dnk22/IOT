import type { TelemetryHistoryPoint } from '../../types/telemetry';
import { formatChartTooltipTime } from '../../utils/formatTime';

type Sensor = 'temperature' | 'humidity' | 'light';

interface TelemetryChartTooltipProps {
  sensor: Sensor;
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: TelemetryHistoryPoint }>;
}

function formatValue(value: number | null, unit: string, digits: number): string {
  return value === null || !Number.isFinite(value) ? '--' : `${value.toFixed(digits)} ${unit}`;
}

/** Raw samples are never hidden or altered in storage; hover exposes the
 * exact raw reading alongside the EMA line displayed in the chart.
 */
export function TelemetryChartTooltip({ sensor, active, payload }: TelemetryChartTooltipProps) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  let raw: number | null;
  let ema: number | null;
  let unit: string;
  let digits: number;

  switch (sensor) {
    case 'temperature':
      raw = point.temperatureC;
      ema = point.temperatureEma;
      unit = '°C';
      digits = 1;
      break;
    case 'humidity':
      raw = point.humidityPct;
      ema = point.humidityEma;
      unit = '%RH';
      digits = 1;
      break;
    case 'light':
      raw = point.lightRaw;
      ema = point.lightEma;
      unit = 'ADC';
      digits = 0;
      break;
  }

  return (
    <div
      className="rounded border px-3 py-2 font-mono text-[11px] shadow-lg"
      style={{ background: '#171f33', borderColor: '#3d494c', color: '#d5e2e5' }}
    >
      <p className="mb-2 border-b border-white/10 pb-1 text-[10px] text-slate-400">
        {formatChartTooltipTime(point.receivedAtMs)}
      </p>
      <div className="flex items-center justify-between gap-5">
        <span className="text-slate-400">Giá trị gốc</span>
        <strong>{formatValue(raw, unit, digits)}</strong>
      </div>
      <div className="mt-1 flex items-center justify-between gap-5">
        <span className="text-slate-400">EMA (xu hướng)</span>
        <strong>{formatValue(ema, unit, digits)}</strong>
      </div>
    </div>
  );
}
