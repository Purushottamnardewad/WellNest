import { useEffect, useState } from 'react';
import PageTransition from '@/components/shared/PageTransition';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
    return <div className="flex items-center justify-center h-full"><Loader2 className="w-8 h-8 animate-spin text-teal-600" /></div>;
  }

  return (
    <PageTransition>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Today's Earnings</CardTitle><TrendingUp className="w-5 h-5 text-green-600"/></CardHeader>
                <CardContent><p className="text-3xl font-bold">${earnings.today.value}</p><p className="text-sm text-green-600">+{earnings.today.change}% from yesterday</p></CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Monthly Earnings</CardTitle><Calendar className="w-5 h-5 text-blue-600"/></CardHeader>
                <CardContent><p className="text-3xl font-bold">${earnings.monthly.value}</p><p className="text-sm text-blue-600">{earnings.monthly.month}</p></CardContent>
            </Card>
             <Card>
                <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Total Earnings</CardTitle><DollarSign className="w-5 h-5 text-purple-600"/></CardHeader>
                <CardContent><p className="text-3xl font-bold">${earnings.total.value}</p><p className="text-sm text-purple-600">Lifetime total</p></CardContent>
            </Card>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
                <CardHeader><CardTitle>Earnings Trend</CardTitle><CardDescription>Last 7 days</CardDescription></CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={earnings.trend}>
                            <XAxis dataKey="name" stroke="#888888" fontSize={12} />
                            <YAxis stroke="#888888" fontSize={12} tickFormatter={(value) => `$${value}`} />
                            <Tooltip />
                            <Bar dataKey="value" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
            <Card>
                <CardHeader><CardTitle>Download Reports</CardTitle><CardDescription>Export your earnings data.</CardDescription></CardHeader>
                <CardContent className="space-y-4">
                     <button onClick={() => exportToPDF(earnings, 'Monthly_Report')} className="w-full flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                        <div className="flex items-center space-x-3">
                            <FileText className="w-8 h-8 text-red-600"/>
                            <div><p className="font-medium text-left">Monthly Report (PDF)</p><p className="text-sm text-gray-500 text-left">Detailed earnings breakdown</p></div>
                        </div>
                        <Download className="w-5 h-5 text-gray-400" />
                    </button>
                    <button onClick={() => exportToExcel(earnings.trend, 'Earnings_Data')} className="w-full flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                        <div className="flex items-center space-x-3">
                            <FileSpreadsheet className="w-8 h-8 text-green-600"/>
                            <div><p className="font-medium text-left">Earnings Data (Excel)</p><p className="text-sm text-gray-500 text-left">Raw data for analysis</p></div>
                        </div>
                        <Download className="w-5 h-5 text-gray-400" />
                    </button>
                </CardContent>
            </Card>
        </div>
      </div>
    </PageTransition>
  );
};

export default EarningsPage;
