import { useEffect, useState } from 'react';
import { ChartTooltip } from '@/components/shared/ChartTooltip';
import { AXIS_TICK, BAR, GRID_STROKE, HOVER_BAND } from '@/components/shared/chartTheme';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageLoader } from '@/components/shared/PageLoader';
import { StatsCard, StatsGrid } from '@/components/shared/StatsCard';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { getEarningsData } from '@/utils/api';
import { generateEarningsPDF, exportToCSV } from '@/utils/pdf';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney, formatMoneyShort } from '@/utils/money';
import { clinicDay } from '@/utils/clinicTime';
import { useAuth } from '@/context/AuthContext';
import { TrendingDown, TrendingUp, Calendar, IndianRupee, Download, FileText, FileSpreadsheet, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';
import { toast } from 'sonner';

const REPORT_ROW =
  'flex w-full items-center gap-3 px-4 py-3 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5';
const REPORT_ICON = 'flex size-8 shrink-0 items-center justify-center rounded-md bg-foreground/[0.06] text-muted-foreground [&_svg]:size-4';

const EarningsPage = () => {
  const { user } = useAuth();
  const [earnings, setEarnings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEarnings = async () => {
      setLoading(true);
      const data = await getEarningsData();
      setEarnings(data);
      setLoading(false);
    };
    fetchEarnings();
  }, []);

  if (loading) {
    return <PageLoader />;
  }

  if (!earnings) {
    return (
      <EmptyState
        icon={<IndianRupee />}
        title="Earnings Not Available"
        titleAs="h2"
        description="We couldn't load your earnings. Please refresh the page."
        className="py-24"
      />
    );
  }

  const { change } = earnings.today;
  const Trend = change < 0 ? TrendingDown : TrendingUp;

  return (
    <div className="space-y-8">

      {/* STATS */}
      <StatsGrid className="sm:grid-cols-3">
        <StatsCard
          title="Today's Earnings"
          value={formatMoney(earnings.today.value)}
          icon={<IndianRupee />}
          note={
            <span className={cn('inline-flex items-center gap-1 tabular-nums', change < 0 ? 'text-destructive' : change > 0 && 'text-success')}>
              {Boolean(change) && <Trend className="size-3.5 shrink-0" aria-hidden />}
              {change === null
                ? 'Nothing earned yesterday to compare with'
                : `${change > 0 ? '+' : ''}${change}% from yesterday`}
            </span>
          }
        />
        <StatsCard
          title="Monthly Earnings"
          value={formatMoney(earnings.monthly.value)}
          icon={<Calendar />}
          note={earnings?.monthly?.month || 'N/A'}
        />
        <StatsCard
          title="Total Earnings"
          value={formatMoney(earnings.total.value)}
          icon={<Wallet />}
          note="Lifetime total"
        />
      </StatsGrid>

      {/* CHART + EXPORT */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">

        {/* CHART */}
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader>
            <CardTitle>Earnings Trend</CardTitle>
            <CardDescription>Last 7 days</CardDescription>
          </CardHeader>

          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={earnings?.trend || []} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={GRID_STROKE} />
                <XAxis dataKey="name" interval={0} tick={AXIS_TICK} tickLine={false} axisLine={{ stroke: GRID_STROKE }} />
                <YAxis tick={AXIS_TICK} width={52} tickLine={false} axisLine={false} tickFormatter={formatMoneyShort} />
                <Tooltip
                  cursor={HOVER_BAND}
                  content={({ active, payload, label }) =>
                    active && payload?.length
                      ? <ChartTooltip value={`Earned: ${formatMoney(Number(payload[0].value))}`} label={String(label)} />
                      : null
                  }
                />
                <Bar dataKey="value" {...BAR} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* EXPORT */}
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Download Reports</CardTitle>
            <CardDescription>Export your earnings data.</CardDescription>
          </CardHeader>

          <div className="divide-y border-t">

            {/* PDF */}
            <button
              onClick={() => generateEarningsPDF(earnings, user?.name ?? 'Doctor').catch((err) => toast.error(errorMessage(err)))}
              className={REPORT_ROW}
            >
              <span className={REPORT_ICON} aria-hidden><FileText /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Monthly Report (PDF)</span>
                <span className="block text-xs text-muted-foreground">
                  Detailed earnings breakdown
                </span>
              </span>
              <Download className="size-4 shrink-0 text-subtle-foreground" aria-hidden />
            </button>

            {/* EXCEL */}
            <button
              onClick={() => exportToCSV(earnings.transactions.map((t: any) => ({ Date: clinicDay(new Date(t.date)), Patient: t.patientName, Amount: t.amount })), 'earnings')}
              className={REPORT_ROW}
            >
              <span className={REPORT_ICON} aria-hidden><FileSpreadsheet /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">Recent Payments (CSV)</span>
                <span className="block text-xs text-muted-foreground">
                  Last 10 payments, opens in Excel
                </span>
              </span>
              <Download className="size-4 shrink-0 text-subtle-foreground" aria-hidden />
            </button>

          </div>
        </Card>

      </div>

    </div>
  );
};

export default EarningsPage;
