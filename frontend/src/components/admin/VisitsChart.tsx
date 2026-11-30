import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, ArrowUpRight, CalendarDays, Sparkles, TrendingUp } from 'lucide-react';
import type { VisitData } from '@/types';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

interface VisitsChartProps {
  data: VisitData[];
  isLoading?: boolean;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ value?: number; payload?: VisitData }>;
}

function ChartTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;

  return (
    <div className="rounded-xl border border-white/10 bg-slate-950/95 px-3.5 py-2.5 text-white shadow-2xl backdrop-blur">
      <p className="text-[11px] font-medium uppercase tracking-widest text-slate-400">
        {point?.date || point?.label}
      </p>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="text-xl font-bold tabular-nums">{payload[0]?.value ?? 0}</span>
        <span className="text-xs text-slate-300">visites</span>
      </div>
    </div>
  );
}

export default function VisitsChart({ data, isLoading }: VisitsChartProps) {
  const chartData = useMemo(
    () => data.map((item, index) => ({ ...item, index })),
    [data]
  );

  const summary = useMemo(() => {
    const total = chartData.reduce((sum, item) => sum + Number(item.count || 0), 0);
    const average = chartData.length ? Math.round(total / chartData.length) : 0;
    const peak = chartData.reduce<VisitData | null>(
      (best, item) => (!best || Number(item.count) > Number(best.count) ? item : best),
      null
    );
    return { total, average, peak };
  }, [chartData]);

  return (
    <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white shadow-xl shadow-slate-900/20">
      {/* Halo décoratif */}
      <div className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />

      <CardHeader className="relative flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-cyan-500 shadow-lg shadow-primary/25">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight">Activité du site</h2>
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Évolution des visites · 30 derniers jours
            </p>
          </div>
        </div>
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300">
          <CalendarDays className="h-3.5 w-3.5" />
          30 jours
        </div>
      </CardHeader>

      <CardContent className="relative pt-5">
        {isLoading ? (
          <Skeleton className="h-[300px] w-full bg-white/10" />
        ) : (
          <>
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm transition-colors hover:bg-white/10">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Total période
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums">
                  {summary.total.toLocaleString()}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm transition-colors hover:bg-white/10">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Moyenne / jour
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="text-2xl font-bold tabular-nums">{summary.average}</span>
                  <ArrowUpRight className="h-4 w-4 text-emerald-400" />
                </div>
              </div>
              <div className="col-span-2 rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm transition-colors hover:bg-white/10 sm:col-span-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Meilleur jour
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-2xl font-bold tabular-nums">
                    {summary.peak ? Number(summary.peak.count).toLocaleString() : 0}
                  </span>
                  <span className="truncate text-xs text-slate-400">
                    {summary.peak?.label ?? '—'}
                  </span>
                  <TrendingUp className="ml-auto h-4 w-4 shrink-0 text-cyan-300" />
                </div>
              </div>
            </div>

            <div className={cn('h-[290px] w-full', chartData.length === 0 && 'opacity-60')}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                  <defs>
                    <linearGradient id="visitsArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.45} />
                      <stop offset="55%" stopColor="#6366f1" stopOpacity={0.16} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="visitsLine" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#a78bfa" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="rgba(255,255,255,0.08)"
                    strokeDasharray="4 6"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={28}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={44}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{ stroke: 'rgba(255,255,255,0.25)', strokeDasharray: '4 4' }}
                  />
                  {summary.average > 0 && (
                    <ReferenceLine
                      y={summary.average}
                      stroke="rgba(255,255,255,0.18)"
                      strokeDasharray="3 5"
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="url(#visitsLine)"
                    strokeWidth={3}
                    fill="url(#visitsArea)"
                    activeDot={{
                      r: 6,
                      fill: '#fff',
                      stroke: '#38bdf8',
                      strokeWidth: 3,
                    }}
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
              {chartData.length === 0 && (
                <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-slate-400">
                  Aucune visite enregistrée sur cette période
                </p>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
