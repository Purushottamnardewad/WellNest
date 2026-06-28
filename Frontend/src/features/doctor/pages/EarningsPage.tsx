import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { getEarningsData } from '@/utils/api';
import { exportToPDF, exportToExcel } from '@/utils/pdf';
import { Loader2, TrendingUp, Calendar, DollarSign, Download, FileText, FileSpreadsheet } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

const EarningsPage = () => {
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
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!earnings) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-background p-6">
        <DollarSign className="w-16 h-16 text-muted-foreground/50 mb-4" />
        <h2 className="text-2xl font-bold text-foreground">Earnings Not Available</h2>
        <p className="text-muted-foreground text-center mt-2 max-w-md">
          The earnings feature is currently not implemented on the server. Please check back later once this module goes live.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="p-6 space-y-6 bg-background text-foreground min-h-screen">

        {/* STATS */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          <Card className="bg-card text-card-foreground border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Today's Earnings</CardTitle>
              <TrendingUp className="w-5 h-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">${earnings?.today?.value || 0}</p>
              <p className="text-sm text-green-500">
                +{earnings?.today?.change || 0}% from yesterday
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card text-card-foreground border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Monthly Earnings</CardTitle>
              <Calendar className="w-5 h-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">${earnings?.monthly?.value || 0}</p>
              <p className="text-sm text-muted-foreground">
                {earnings?.monthly?.month || 'N/A'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-card text-card-foreground border-border">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Total Earnings</CardTitle>
              <DollarSign className="w-5 h-5 text-purple-500" />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">${earnings?.total?.value || 0}</p>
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
                  <XAxis dataKey="name" stroke="#888" fontSize={12} />
                  <YAxis stroke="#888" fontSize={12} tickFormatter={(value) => `$${value}`} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#4f46e5" radius={[4, 4, 0, 0]} />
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
                onClick={() => exportToPDF(earnings, 'Monthly_Report')}
                className="w-full flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted transition"
              >
                <div className="flex items-center space-x-3">
                  <FileText className="w-8 h-8 text-red-500" />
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
                onClick={() => exportToExcel(earnings?.trend || [], 'Earnings_Data')}
                className="w-full flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted transition"
              >
                <div className="flex items-center space-x-3">
                  <FileSpreadsheet className="w-8 h-8 text-green-500" />
                  <div>
                    <p className="font-medium text-left">Earnings Data (Excel)</p>
                    <p className="text-sm text-muted-foreground text-left">
                      Raw data for analysis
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