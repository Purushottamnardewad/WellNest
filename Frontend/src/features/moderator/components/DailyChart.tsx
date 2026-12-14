import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartTooltip } from '@/components/shared/ChartTooltip';
import { AXIS_TICK, BAR, GRID_STROKE, HOVER_BAND } from '@/components/shared/chartTheme';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDay, formatShortDay } from '@/utils/clinicTime';
import type { DayValue } from '@/utils/moderatorApi';

interface DailyChartProps {
  title: string;
  valueLabel: string;
  data: DayValue[];
  format?: (value: number) => string;
  formatAxis?: (value: number) => string;
  empty: string;
}

/** Round steps from zero to just past the highest value: 0, 1K, 2K and so on. */
const roundTicks = (highest: number) => {
  const size = 10 ** Math.floor(Math.log10(highest / 4));
  const step = Math.max(1, size * ([1, 2, 5, 10].find((n) => n * size >= highest / 4) ?? 10));
  return Array.from({ length: Math.ceil(highest / step) + 1 }, (_, i) => i * step);
};

/** One bar per day, with the same numbers available as a table. */
export function DailyChart({ title, valueLabel, data, format = String, formatAxis = format, empty }: DailyChartProps) {
  const filled = data.filter(({ value }) => value > 0);
  const ticks = roundTicks(Math.max(1, ...data.map(({ value }) => value)));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {filled.length === 0 ? (
          <p className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">{empty}</p>
        ) : (
          <>
            <div className="h-[220px]" aria-hidden>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke={GRID_STROKE} />
                  <XAxis dataKey="day" tickFormatter={formatShortDay} tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: GRID_STROKE }} minTickGap={24} />
                  <YAxis ticks={ticks} domain={[0, ticks[ticks.length - 1]]} tickFormatter={formatAxis} tick={AXIS_TICK} tickLine={false} axisLine={false} width={52} />
                  <Tooltip
                    cursor={HOVER_BAND}
                    content={({ active, payload }) => {
                      const point = payload?.[0]?.payload as DayValue | undefined;
                      if (!active || !point) return null;
                      return <ChartTooltip value={`${format(point.value)} ${valueLabel}`} label={formatDay(point.day)} />;
                    }}
                  />
                  <Bar dataKey="value" {...BAR} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <details className="mt-3 text-xs">
              <summary className="focus-ring w-fit cursor-pointer rounded-sm text-muted-foreground transition-colors hover:text-foreground">Show as a table</summary>
              <table className="mt-3 w-full tabular-nums">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-1 font-medium">Day</th>
                    <th className="py-1 text-right font-medium">{title}</th>
                  </tr>
                </thead>
                <tbody>
                  {filled.map(({ day, value }) => (
                    <tr key={day} className="border-t">
                      <td className="py-1.5">{formatDay(day)}</td>
                      <td className="py-1.5 text-right">{format(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-muted-foreground">Days with nothing are left out.</p>
            </details>
          </>
        )}
      </CardContent>
    </Card>
  );
}
