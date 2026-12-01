import { Area, AreaChart, Line, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TelemetryHistoryPoint } from '../../types/telemetry';
import { formatStat, getAdaptiveYAxisDomain, getChartStats } from '../../utils/chart';
import { TelemetryChartTooltip } from './TelemetryChartTooltip';

interface TemperatureChartProps {
  data: TelemetryHistoryPoint[];
  showEma: boolean;
}

export function TemperatureChart({ data, showEma }: TemperatureChartProps) {
  const rawValues = data.map((point) => point.temperatureC);
  const stats = getChartStats(rawValues);
  const visibleValues = showEma ? [...rawValues, ...data.map((point) => point.temperatureEma)] : rawValues;
  const yDomain = getAdaptiveYAxisDomain(visibleValues, {
    hardMin: -40,
    hardMax: 80,
    minSpan: 2,
    tickSize: 0.5,
    fallback: [20, 40],
  });

  return (
    <article className="chart-card border-primary/20">
      <div className="chart-header">
        <div>
          <h3 className="chart-title"><span className="chart-dot bg-primary" />Nhiệt độ (°C)</h3>
          <p className="chart-stats">
            Hiện tại: <strong className="text-primary">{formatStat(stats.current)}°C</strong>
            {' · '}Trung bình: {formatStat(stats.average)}°C
            {' · '}Thấp nhất: {formatStat(stats.min)}°C
            {' · '}Cao nhất: {formatStat(stats.max)}°C
          </p>
        </div>
      </div>
      <div className="h-64 w-full sm:h-72" aria-label="Biểu đồ nhiệt độ EMA thời gian thực">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 18, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="temperatureFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="10%" stopColor="#4cd7f6" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#4cd7f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="receivedAtMs" type="number" scale="time" domain={['dataMin', 'dataMax']} hide />
            <YAxis domain={yDomain} tickCount={5} tickFormatter={(value: number) => `${value}°`} tick={{ fill: '#869397', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ stroke: 'rgba(76, 215, 246, 0.35)', strokeWidth: 1 }} content={<TelemetryChartTooltip sensor="temperature" showEma={showEma} />} />
            <Area type="monotone" dataKey="temperatureC" name="Raw" connectNulls={false} stroke="#4cd7f6" strokeWidth={2.5} fill="url(#temperatureFill)" dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
            {showEma && <Line type="monotone" dataKey="temperatureEma" name="EMA" connectNulls={false} stroke="#94a3b8" strokeOpacity={0.55} strokeWidth={1.25} strokeDasharray="5 5" dot={false} activeDot={false} isAnimationActive={false} />}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
