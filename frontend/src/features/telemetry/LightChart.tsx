import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { TelemetryHistoryPoint } from '../../types/telemetry';
import { formatStat, getAdaptiveYAxisDomain, getChartStats } from '../../utils/chart';
import { TelemetryChartTooltip } from './TelemetryChartTooltip';

interface LightChartProps {
  data: TelemetryHistoryPoint[];
  showEma: boolean;
  offline: boolean;
}

export function LightChart({ data, showEma, offline }: LightChartProps) {
  const values = data.map((point) => showEma ? point.lightEma : point.lightRaw);
  const stats = getChartStats(values);
  const yDomain = getAdaptiveYAxisDomain(values, {
    hardMin: 0,
    hardMax: 4095,
    minSpan: 400,
    tickSize: 50,
    fallback: [0, 4095],
  });
  const latestLabel = offline ? (showEma ? 'EMA cuối' : 'Dữ liệu cuối') : (showEma ? 'EMA gần nhất' : 'Hiện tại');

  return (
    <article className={`chart-card ${offline ? 'opacity-75' : ''}`}>
      <div className="chart-header">
        <div>
          <h3 className="chart-title"><span className="chart-dot bg-tertiary" />Ánh sáng (ADC)</h3>
          <p className="chart-stats">
            {latestLabel}: <strong className="text-tertiary">{formatStat(stats.current, 0)} ADC</strong>
            {' · '}Thấp nhất: {formatStat(stats.min, 0)}
            {' · '}Cao nhất: {formatStat(stats.max, 0)}
          </p>
        </div>
      </div>
      <div className="relative h-44 w-full" aria-label={`Biểu đồ ánh sáng ${showEma ? 'EMA' : 'Raw'}${offline ? ' từ dữ liệu cuối' : ' thời gian thực'}`}>
        {offline && <span className="pointer-events-none absolute right-2 top-1 z-10 rounded bg-surface-high/95 px-2 py-1 font-mono text-[8px] text-tertiary">DỮ LIỆU ĐÃ DỪNG</span>}
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="lightFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="10%" stopColor="rgb(var(--tertiary))" stopOpacity={0.22} />
                <stop offset="100%" stopColor="rgb(var(--tertiary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis dataKey="receivedAtMs" type="number" scale="time" domain={['dataMin', 'dataMax']} hide />
            <YAxis domain={yDomain} tickCount={5} tick={{ fill: 'rgb(var(--outline))', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ stroke: 'rgb(var(--tertiary) / 0.35)', strokeWidth: 1 }} content={<TelemetryChartTooltip sensor="light" showEma={showEma} />} />
            <Area key={showEma ? 'ema' : 'raw'} type={showEma ? 'monotone' : 'stepAfter'} dataKey={showEma ? 'lightEma' : 'lightRaw'} name={showEma ? 'EMA' : 'Raw'} connectNulls={false} stroke="rgb(var(--tertiary))" strokeWidth={2} fill="url(#lightFill)" dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </article>
  );
}
