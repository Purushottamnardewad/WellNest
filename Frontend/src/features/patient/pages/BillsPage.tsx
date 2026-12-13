import { useState } from 'react';
import { CheckCircle, Clock, CreditCard, FileText, ReceiptIndianRupee } from 'lucide-react';
import { toast } from 'sonner';
import InvoiceViewer from '@/components/shared/InvoiceViewer';
import { PageLoader } from '@/components/shared/PageLoader';
import { StatsCard } from '@/components/shared/StatsCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/context/AuthContext';
import { getPatientBills } from '@/utils/api';
import type { PatientBill } from '@/utils/api';
import { formatDate } from '@/utils/clinicTime';
import { errorMessage } from '@/utils/errorMessage';
import { formatMoney } from '@/utils/money';
import { payBill } from '@/utils/razorpay';
import { useLoad } from '@/utils/useLoad';

const sum = (bills: PatientBill[]) => bills.reduce((total, bill) => total + bill.amount, 0);

export default function BillsPage() {
  const { user } = useAuth();
  const { data: bills, error, reload } = useLoad(getPatientBills);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<PatientBill | null>(null);

  const handlePay = async (bill: PatientBill) => {
    // Our dialog would keep the keyboard and clicks away from Razorpay's window
    setSelected(null);
    setPayingId(bill.id);
    try {
      if (await payBill(bill, user?.email)) toast.success('Payment successful');
    } catch (err) {
      toast.error(errorMessage(err));
    }
    await reload();
    setPayingId(null);
  };

  if (error && !bills) return <p role="alert" className="text-sm text-destructive">{error}</p>;
  if (!bills) return <PageLoader />;

  const unpaid = bills.filter((bill) => bill.status !== 'paid');
  const paid = bills.filter((bill) => bill.status === 'paid');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatsCard title="To pay" value={formatMoney(sum(unpaid))} icon={<ReceiptIndianRupee className="h-5 w-5" />} />
        <StatsCard title="Unpaid bills" value={unpaid.length} icon={<Clock className="h-5 w-5" />} />
        <StatsCard title="Paid so far" value={formatMoney(sum(paid))} icon={<CheckCircle className="h-5 w-5" />} />
      </div>

      <Card>
        <h2 className="border-b border-border p-4 text-lg font-semibold sm:px-6">Your bills</h2>
        {bills.length === 0 && <p className="p-6 text-sm text-muted-foreground">No bills yet.</p>}
        <ul className="divide-y divide-border">
          {bills.map((bill) => (
            <li key={bill.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:px-6">
              <div className="min-w-0 flex-1 basis-48">
                <h3 className="font-medium">{bill.doctorName}, for {bill.patientName}</h3>
                <p className="text-sm text-muted-foreground">{formatDate(bill.date)}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={bill.status === 'paid' ? 'paid' : 'unpaid'} />
                <p className="text-lg font-semibold tabular-nums">{formatMoney(bill.amount)}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" aria-label={`Invoice from ${bill.doctorName}, ${formatDate(bill.date)}`} onClick={() => setSelected(bill)}>
                  <FileText className="mr-2 h-4 w-4" aria-hidden /> Invoice
                </Button>
                {bill.status !== 'paid' && (
                  <Button size="sm" disabled={payingId !== null} onClick={() => handlePay(bill)}>
                    <CreditCard className="mr-2 h-4 w-4" aria-hidden /> {payingId === bill.id ? 'Paying...' : 'Pay'}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <DialogContent aria-describedby={undefined} className="max-w-3xl">
            <DialogHeader><DialogTitle>Invoice</DialogTitle></DialogHeader>
            <InvoiceViewer bill={selected} onPay={() => handlePay(selected)} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
