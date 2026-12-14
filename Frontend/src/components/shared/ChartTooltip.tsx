/** What you see when hovering over a chart. */
export function ChartTooltip({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md">
      <p className="font-medium tabular-nums">{value}</p>
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
}
