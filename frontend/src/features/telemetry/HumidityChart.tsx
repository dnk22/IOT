import { Area, AreaChart, Line, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TelemetryHistoryPoint } from '../../types/telemetry';
import { formatStat, getAdaptiveYAxisDomain, getChartStats } from '../../utils/chart';
import { TelemetryChartTooltip } from './TelemetryChartTooltip';

interface HumidityChartProps {
  data: TelemetryHistoryPoint[];
  showEma: boolean;
}

export function HumidityChart({ data, showEma }: HumidityChartProps) {
  const rawValues = data.map((point) => point.humidityPct);
  const stats = getChartStats(rawValues);
  const visibleValues = showEma ? [...rawValues, ...data.map((point) => point.humidityEma)] : rawValues;
  const yDomain = getAdaptiveYAxisDomain(visibleValues, {
    hardMin: 0,
    hardMax: 100,
    minSpan: 8,
    tickSize: 1,
    fallback: [0, 100],
  });

  return (
    <article className="chart-card">
      <div className="chart-header">
        <div>
          <h3 className="chart-title"><span className="chart-dot bg-secondary" />Độ ẩm (%RH)</h3>
          <p className="chart-stats">
            Hiện tại: <strong className="text-secondary">{formatStat(stats.current)}%</strong>
            {' · '}Thấp nhất: {formatStat(stats.min)}%
            {' · '}Cao nhất: {formatStat(stats.max)}%
          </p>
        </div>
      </div>
      <div className="h-44 w-full" aria-label="Biểu đồ độ ẩm EMA thời gian thực">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="humidityFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="10%" stopColor="#4edea3" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#4edea3" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="receivedAtMs" type="number" scale="time" domain={['dataMin', 'dataMax']} hide />
            <YAxis domain={yDomain} tickCount={5} tickFormatter={(value: number) => `${value}%`} tick={{ fill: '#869397', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ stroke: 'rgba(78, 222, 163, 0.35)', strokeWidth: 1 }} content={<TelemetryChartTooltip sensor="humidity" showEma={showEma} />} />
            <Area type="monotone" dataKey="humidityPct" name="Raw" connectNulls={false} stroke="#4edea3" strokeWidth={2} fill="url(#humidityFill)" dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            {showEma && <Line type="monotone" dataKey="humidityEma" name="EMA" connectNulls={false} stroke="#94a3b8" strokeOpacity={0.55} strokeWidth={1.25} strokeDasharray="5 5" dot={false} activeDot={false} isAnimationActive={false} />}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
