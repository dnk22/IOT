import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TelemetryHistoryPoint } from '../../types/telemetry';
import { formatStat, getAdaptiveYAxisDomain, getChartStats } from '../../utils/chart';
import { TelemetryChartTooltip } from './TelemetryChartTooltip';

interface TemperatureChartProps {
  data: TelemetryHistoryPoint[];
  showEma: boolean;
  offline: boolean;
}

export function TemperatureChart({ data, showEma, offline }: TemperatureChartProps) {
  const values = data.map((point) => showEma ? point.temperatureEma : point.temperatureC);
  const stats = getChartStats(values);
  const yDomain = getAdaptiveYAxisDomain(values, {
    hardMin: -40,
    hardMax: 80,
    minSpan: 2,
    tickSize: 0.5,
    fallback: [20, 40],
  });
  const latestLabel = offline ? (showEma ? 'EMA cuối' : 'Dữ liệu cuối') : (showEma ? 'EMA gần nhất' : 'Hiện tại');

  return (
    <article className={`chart-card border-primary/20 ${offline ? 'opacity-75' : ''}`}>
      <div className="chart-header">
        <div>
          <h3 className="chart-title"><span className="chart-dot bg-primary" />Nhiệt độ (°C)</h3>
          <p className="chart-stats">
            {latestLabel}: <strong className="text-primary">{formatStat(stats.current)}°C</strong>
            {' · '}Trung bình: {formatStat(stats.average)}°C
            {' · '}Thấp nhất: {formatStat(stats.min)}°C
            {' · '}Cao nhất: {formatStat(stats.max)}°C
          </p>
        </div>
      </div>
      <div className="relative h-64 w-full sm:h-72" aria-label={`Biểu đồ nhiệt độ ${showEma ? 'EMA' : 'Raw'}${offline ? ' từ dữ liệu cuối' : ' thời gian thực'}`}>
        {offline && <span className="pointer-events-none absolute right-2 top-1 z-10 rounded bg-surface-high/95 px-2 py-1 font-mono text-[8px] text-tertiary">DỮ LIỆU ĐÃ DỪNG</span>}
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 18, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="temperatureFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="10%" stopColor="rgb(var(--primary))" stopOpacity={0.25} />
                <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis dataKey="receivedAtMs" type="number" scale="time" domain={['dataMin', 'dataMax']} hide />
            <YAxis domain={yDomain} tickCount={5} tickFormatter={(value: number) => `${value}°`} tick={{ fill: 'rgb(var(--outline))', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ stroke: 'rgb(var(--primary) / 0.35)', strokeWidth: 1 }} content={<TelemetryChartTooltip sensor="temperature" showEma={showEma} />} />
            <Area key={showEma ? 'ema' : 'raw'} type="monotone" dataKey={showEma ? 'temperatureEma' : 'temperatureC'} name={showEma ? 'EMA' : 'Raw'} connectNulls={false} stroke="rgb(var(--primary))" strokeWidth={2.5} fill="url(#temperatureFill)" dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
