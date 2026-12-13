import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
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

const AXIS = { fontSize: 12, fill: 'hsl(var(--muted-foreground))' };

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
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {filled.length === 0 ? (
          <p className="flex h-60 items-center justify-center text-sm text-muted-foreground">{empty}</p>
        ) : (
          <>
            <div className="h-60" aria-hidden>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" tickFormatter={formatShortDay} tick={AXIS} tickLine={false} axisLine={{ stroke: 'hsl(var(--border))' }} minTickGap={24} />
                  <YAxis ticks={ticks} domain={[0, ticks[ticks.length - 1]]} tickFormatter={formatAxis} tick={AXIS} tickLine={false} axisLine={false} width={52} />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--muted))' }}
                    content={({ active, payload }) => {
                      const point = payload?.[0]?.payload as DayValue | undefined;
                      if (!active || !point) return null;
                      return (
                        <div className="rounded-md border border-border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-md">
                          <p className="font-semibold">{format(point.value)} {valueLabel}</p>
                          <p className="text-muted-foreground">{formatDay(point.day)}</p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="value" fill="hsl(var(--primary))" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Show as a table</summary>
              <table className="mt-2 w-full">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th className="py-1 font-medium">Day</th>
                    <th className="py-1 text-right font-medium">{title}</th>
                  </tr>
                </thead>
                <tbody>
                  {filled.map(({ day, value }) => (
                    <tr key={day} className="border-t border-border">
                      <td className="py-1">{formatDay(day)}</td>
                      <td className="py-1 text-right tabular-nums">{format(value)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-muted-foreground">Days with nothing are left out.</p>
            </details>
          </>
        )}
      </CardContent>
    </Card>
  );
}
