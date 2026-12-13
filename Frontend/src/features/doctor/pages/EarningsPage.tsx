import { useEffect, useState } from 'react';
import { PageLoader } from '@/components/shared/PageLoader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getEarningsData } from '@/utils/api';
import { generateEarningsPDF, exportToCSV } from '@/utils/pdf';
import { formatMoney, formatMoneyShort } from '@/utils/money';
import { clinicDay } from '@/utils/clinicTime';
import { useAuth } from '@/context/AuthContext';
import { TrendingUp, Calendar, IndianRupee, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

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
      <div className="flex flex-col items-center justify-center h-full bg-background p-6">
        <IndianRupee className="w-16 h-16 text-muted-foreground/50 mb-4" />
        <h2 className="text-2xl font-bold text-foreground">Earnings Not Available</h2>
        <p className="text-muted-foreground text-center mt-2 max-w-md">
          We couldn't load your earnings. Please refresh the page.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6">

        {/* STATS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          <Card className="bg-card text-card-foreground border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Today's Earnings</CardTitle>
              <TrendingUp className="w-5 h-5 text-primary" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{formatMoney(earnings.today.value)}</p>
              <p className={`text-sm ${earnings.today.change < 0 ? 'text-destructive' : 'text-success'}`}>
                {earnings.today.change === null
                  ? 'Nothing earned yesterday to compare with'
                  : `${earnings.today.change > 0 ? '+' : ''}${earnings.today.change}% from yesterday`}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card text-card-foreground border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Monthly Earnings</CardTitle>
              <Calendar className="w-5 h-5 text-primary" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{formatMoney(earnings.monthly.value)}</p>
              <p className="text-sm text-muted-foreground">
                {earnings?.monthly?.month || 'N/A'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card text-card-foreground border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Total Earnings</CardTitle>
              <IndianRupee className="w-5 h-5 text-primary" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{formatMoney(earnings.total.value)}</p>
              <p className="text-sm text-muted-foreground">
                Lifetime total
              </p>
            </CardContent>
          </Card>

        </div>

        {/* CHART + EXPORT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* CHART */}
          <Card className="bg-card text-card-foreground border-border">
            <CardHeader>
              <CardTitle>Earnings Trend</CardTitle>
              <CardDescription>Last 7 days</CardDescription>
            </CardHeader>

            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={earnings?.trend || []}>
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} width={56} tickLine={false} axisLine={false} tickFormatter={formatMoneyShort} />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--muted))' }}
                    contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8 }}
                    labelStyle={{ color: 'hsl(var(--popover-foreground))' }}
                    itemStyle={{ color: 'hsl(var(--popover-foreground))' }}
                    formatter={(value) => [formatMoney(Number(value)), 'Earned']}
                  />
                  <Bar dataKey="value" fill="hsl(var(--primary))" maxBarSize={24} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* EXPORT */}
          <Card className="bg-card text-card-foreground border-border">
            <CardHeader>
              <CardTitle>Download Reports</CardTitle>
              <CardDescription>Export your earnings data.</CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">

              {/* PDF */}
              <button
                onClick={() => generateEarningsPDF(earnings, user?.name ?? 'Doctor')}
                className="w-full flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted transition"
              >
                <div className="flex items-center space-x-3">
                  <FileText className="w-8 h-8 text-primary" />
                  <div>
                    <p className="font-medium text-left">Monthly Report (PDF)</p>
                    <p className="text-sm text-muted-foreground text-left">
                      Detailed earnings breakdown
                    </p>
                  </div>
                </div>
                <Download className="w-5 h-5 text-muted-foreground" />
              </button>

              {/* EXCEL */}
              <button
                onClick={() => exportToCSV(earnings.transactions.map((t: any) => ({ Date: clinicDay(new Date(t.date)), Patient: t.patientName, Amount: t.amount })), 'earnings')}
                className="w-full flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted transition"
              >
                <div className="flex items-center space-x-3">
                  <FileSpreadsheet className="w-8 h-8 text-primary" />
                  <div>
                    <p className="font-medium text-left">Recent Payments (CSV)</p>
                    <p className="text-sm text-muted-foreground text-left">
                      Last 10 payments, opens in Excel
                    </p>
                  </div>
                </div>
                <Download className="w-5 h-5 text-muted-foreground" />
              </button>

            </CardContent>
          </Card>

        </div>

      </div>
    </>
  );
};

export default EarningsPage;