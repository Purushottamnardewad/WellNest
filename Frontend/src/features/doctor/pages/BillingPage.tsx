import { useEffect, useMemo, useState } from 'react';
import PageTransition from '@/components/shared/PageTransition';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { getBills } from '@/utils/api';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import jsPDF from 'jspdf';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface BillItem {
  id: string;
  name: string;
  price: number;
}

interface Bill {
  id: string;
  patientName?: string;
  doctorName?: string;
  visitingCharges?: number;
  items?: BillItem[];
  totalAmount?: number;
  amount?: number;
  patient?: { name: string };
  date: string;
  status: string;
}

const BillingPage = () => {
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [doctorName, setDoctorName] = useState('Profile');
  const [visitingCharges, setVisitingCharges] = useState(0);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<BillItem[]>([
    { id: 'item-1', name: '', price: 0 },
  ]);

  useEffect(() => {
    const fetchBills = async () => {
      setLoading(true);
      const data = await getBills();
      setBills(data ?? []);
      setLoading(false);
    };
    fetchBills();
  }, []);

  const totalAmount = useMemo(() => {
    return (
      visitingCharges +
      items.reduce((sum, item) => sum + Number(item.price || 0), 0)
    );
  }, [items, visitingCharges]);

  const resetForm = () => {
    setPatientName('');
    setDoctorName('');
    setVisitingCharges(0);
    setNotes('');
    setItems([{ id: 'item-1', name: '', price: 0 }]);
  };

  const handleAddItem = () => {
    setItems((current) => [
      ...current,
      { id: `item-${current.length + 1}-${Date.now()}`, name: '', price: 0 },
    ]);
  };

  const handleRemoveItem = (id: string) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const handleItemChange = (
    id: string,
    field: 'name' | 'price',
    value: string
  ) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: field === 'price' ? Number(value) : value,
            }
          : item
      )
    );
  };

  const handleCreateBill = () => {
    const timestamp = new Date().toISOString();
    const newBill: Bill = {
      id: `inv-${Date.now()}`,
      patientName,
      doctorName,
      visitingCharges,
      items,
      totalAmount,
      date: timestamp,
      status: 'Paid',
    };

    setBills((current) => [newBill, ...current]);
    setIsDialogOpen(false);
    resetForm();
  };

  const generateInvoicePDF = (bill: Bill) => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 40;
    const green = '#16803d';
    const lineHeight = 18;
    const invoiceDateObj = bill.date ? new Date(bill.date) : new Date();
    const invoiceDate = invoiceDateObj.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const invoiceTime = invoiceDateObj.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const formatCurrency = (value: number) => `₹${Number(value).toFixed(2)}`;

    doc.setTextColor(green);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(28);
    doc.text('WELLNEST.com', margin, 60);

    doc.setFontSize(14);
    doc.setFont('helvetica', 'normal');
    doc.text('Medical Invoice', margin, 86);

    const detailsTop = 110;
    const detailsHeight = 90;
    doc.setDrawColor(220);
    doc.setLineWidth(1);
    doc.rect(margin, detailsTop, pageWidth - margin * 2, detailsHeight);

    doc.setFontSize(11);
    doc.setTextColor('#000000');
    doc.text(`Patient Name: ${bill.patientName ?? 'N/A'}`, margin + 10, detailsTop + lineHeight);
    doc.text(`Doctor Name: ${bill.doctorName ?? 'N/A'}`, margin + 10, detailsTop + lineHeight * 2);
    doc.text(`Date: ${invoiceDate}`, margin + 10, detailsTop + lineHeight * 3);
    doc.text(`Time: ${invoiceTime}`, margin + 10, detailsTop + lineHeight * 4);
    doc.text(`Invoice ID: ${bill.id}`, pageWidth - margin - 10, detailsTop + lineHeight, { align: 'right' });

    const itemsSectionTop = detailsTop + detailsHeight + 30;
    const itemsList = bill.items ?? [];
    const itemsTotal = itemsList.reduce((sum, item) => sum + Number(item.price || 0), 0);
    const finalTotal = Number(bill.totalAmount ?? (Number(bill.visitingCharges ?? 0) + itemsTotal));
    const tableHeaderY = itemsSectionTop;
    const rowHeight = 24;
    const tableHeight = rowHeight * (itemsList.length + 1) + 10;

    doc.setDrawColor(220);
    doc.rect(margin, itemsSectionTop - 20, pageWidth - margin * 2, tableHeight + 15);

    doc.setFontSize(12);
    doc.setTextColor(green);
    doc.text('Billing Details', margin + 10, itemsSectionTop - 4);

    const priceX = pageWidth - margin - 10;
    doc.setFontSize(10);
    doc.setTextColor('#000000');
    doc.text('Item Name', margin + 10, tableHeaderY + rowHeight / 2);
    doc.text('Price', priceX, tableHeaderY + rowHeight / 2, { align: 'right' });
    doc.setLineWidth(0.5);
    doc.line(margin + 10, tableHeaderY + rowHeight / 2 + 4, pageWidth - margin - 10, tableHeaderY + rowHeight / 2 + 4);

    itemsList.forEach((item, index) => {
      const rowY = tableHeaderY + rowHeight + index * rowHeight;
      doc.text(item.name || '-', margin + 10, rowY + rowHeight / 2 - 4);
      const formattedPrice = formatCurrency(Number(item.price ?? 0));
      doc.text(formattedPrice, priceX, rowY + rowHeight / 2 - 4, { align: 'right' });
    });

    const summaryTop = itemsSectionTop + tableHeight + 25;
    const summaryHeight = 80;
    doc.setDrawColor(220);
    doc.rect(margin, summaryTop, pageWidth - margin * 2, summaryHeight);

    doc.setFontSize(12);
    doc.setTextColor(green);
    doc.text('Summary', margin + 10, summaryTop + 20);

    doc.setFontSize(10);
    doc.setTextColor('#000000');
    doc.text(`Visiting Charges: ${formatCurrency(Number(bill.visitingCharges ?? 0))}`, margin + 10, summaryTop + 40);
    doc.text(`Items Total: ${formatCurrency(itemsTotal)}`, margin + 10, summaryTop + 58);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(green);
    doc.text(`Final Total: ${formatCurrency(finalTotal)}`, margin + 10, summaryTop + 76);

    const pdfBlob = doc.output('blob');
    const url = URL.createObjectURL(pdfBlob);
    window.open(url);

    // Optional cleanup: revoke the object URL after the preview has had time to open.
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="p-6 bg-background text-foreground min-h-screen">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Billing & Invoices</h1>
            <p className="text-sm text-muted-foreground">
              View and manage patient invoices.
            </p>
          </div>
          <Button onClick={() => setIsDialogOpen(true)}>New Bill</Button>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-3xl overflow-y-auto bg-card text-card-foreground">
            <DialogHeader>
              <DialogTitle>Create New Bill</DialogTitle>
            </DialogHeader>

            <div className="grid gap-6 py-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="patientName">Patient Name</Label>
                  <Input
                    id="patientName"
                    value={patientName}
                    onChange={(event) => setPatientName(event.target.value)}
                    placeholder="Enter patient name"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="doctorName">Doctor Name</Label>
                  <Input
                    id="doctorName"
                    value={doctorName}
                    onChange={(event) => setDoctorName(event.target.value)}
                    placeholder="Enter doctor name"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="visitingCharges">Visiting Charges</Label>
                  <Input
                    id="visitingCharges"
                    type="number"
                    value={visitingCharges}
                    onChange={(event) => setVisitingCharges(Number(event.target.value))}
                    placeholder="0"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Optional notes"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-border bg-muted p-4">
                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-medium">Medicines / Injections</p>
                    <p className="text-xs text-muted-foreground">
                      Add items and prices for the bill.
                    </p>
                  </div>
                  <Button variant="outline" type="button" onClick={handleAddItem}>
                    Add Item
                  </Button>
                </div>

                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="grid gap-4 rounded-md border border-border bg-background p-4 sm:grid-cols-[1.8fr_1fr_auto]"
                    >
                      <div className="grid gap-2">
                        <Label htmlFor={`itemName-${item.id}`}>Item Name</Label>
                        <Input
                          id={`itemName-${item.id}`}
                          value={item.name}
                          onChange={(event) => handleItemChange(item.id, 'name', event.target.value)}
                          placeholder="Medicine or injection"
                        />
                      </div>

                      <div className="grid gap-2">
                        <Label htmlFor={`itemPrice-${item.id}`}>Price</Label>
                        <Input
                          id={`itemPrice-${item.id}`}
                          type="number"
                          value={item.price}
                          onChange={(event) => handleItemChange(item.id, 'price', event.target.value)}
                          placeholder="0"
                        />
                      </div>

                      <div className="flex items-end justify-end">
                        <Button
                          variant="destructive"
                          size="sm"
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-border bg-muted p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-sm font-medium">Total Amount</p>
                    <p className="text-2xl font-semibold">₹{totalAmount.toFixed(2)}</p>
                </div>
              </div>
            </div>

            <DialogFooter className="mt-2 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setIsDialogOpen(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button type="button" onClick={handleCreateBill}>
                Create Bill
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Card className="bg-card text-card-foreground border-border">
          <CardHeader>
            <CardTitle>Invoice List</CardTitle>
          </CardHeader>

          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice ID</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Date / Time</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {bills.map((bill) => {
                  const displayAmount = bill.totalAmount ?? bill.amount ?? 0;
                  const displayPatient = bill.patientName ?? bill.patient?.name ?? 'Unknown';

                  return (
                    <TableRow key={bill.id} className="hover:bg-muted">
                      <TableCell className="font-medium">{bill.id.toUpperCase()}</TableCell>
                      <TableCell>{displayPatient}</TableCell>
                      <TableCell>{new Date(bill.date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</TableCell>
                      <TableCell>₹{displayAmount.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={bill.status === 'Paid' ? 'default' : 'destructive'}>
                          {bill.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" type="button" onClick={() => generateInvoicePDF(bill)}>
                          View Invoice
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
};

export default BillingPage;