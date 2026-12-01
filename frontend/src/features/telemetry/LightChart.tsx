import { Area, AreaChart, Line, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TelemetryHistoryPoint } from '../../types/telemetry';
import { formatStat, getAdaptiveYAxisDomain, getChartStats } from '../../utils/chart';
import { TelemetryChartTooltip } from './TelemetryChartTooltip';

interface LightChartProps {
  data: TelemetryHistoryPoint[];
  showEma: boolean;
}

export function LightChart({ data, showEma }: LightChartProps) {
  const rawValues = data.map((point) => point.lightRaw);
  const stats = getChartStats(rawValues);
  const visibleValues = showEma ? [...rawValues, ...data.map((point) => point.lightEma)] : rawValues;
  const yDomain = getAdaptiveYAxisDomain(visibleValues, {
    hardMin: 0,
    hardMax: 4095,
    minSpan: 400,
    tickSize: 50,
    fallback: [0, 4095],
  });

  return (
    <article className="chart-card">
      <div className="chart-header">
        <div>
          <h3 className="chart-title"><span className="chart-dot bg-tertiary" />Ánh sáng (ADC thô)</h3>
          <p className="chart-stats">
            Hiện tại: <strong className="text-tertiary">{formatStat(stats.current, 0)} ADC</strong>
            {' · '}Thấp nhất: {formatStat(stats.min, 0)}
            {' · '}Cao nhất: {formatStat(stats.max, 0)}
          </p>
        </div>
      </div>
      <div className="h-44 w-full" aria-label="Biểu đồ ánh sáng EMA thời gian thực">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="lightFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="10%" stopColor="#ffb95f" stopOpacity={0.22} />
                <stop offset="100%" stopColor="#ffb95f" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis dataKey="receivedAtMs" type="number" scale="time" domain={['dataMin', 'dataMax']} hide />
            <YAxis domain={yDomain} tickCount={5} tick={{ fill: '#869397', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ stroke: 'rgba(255, 185, 95, 0.35)', strokeWidth: 1 }} content={<TelemetryChartTooltip sensor="light" showEma={showEma} />} />
            <Area type="stepAfter" dataKey="lightRaw" name="Raw" stroke="#ffb95f" strokeWidth={2} fill="url(#lightFill)" dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            {showEma && <Line type="monotone" dataKey="lightEma" name="EMA" stroke="#94a3b8" strokeOpacity={0.55} strokeWidth={1.25} strokeDasharray="5 5" dot={false} activeDot={false} isAnimationActive={false} />}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
