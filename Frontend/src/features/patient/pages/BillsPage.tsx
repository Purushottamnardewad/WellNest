import { PatientLayout } from "../layouts/PatientLayout";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Receipt, FileText, Download, CreditCard, AlertCircle, Clock, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import InvoiceViewer from "@/components/shared/InvoiceViewer";
import { API_BASE } from "@/utils/api";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

type BillStatus = "unpaid" | "paid";

interface PatientBill {
  id: string;
  status: string;
  amount: number;
  date: string;
  patientName?: string;
  doctorName?: string;
  items?: { name: string; price: number }[];
}

const statusConfig = {
  unpaid: {
    label: "Unpaid",
    icon: Clock,
    className: "bg-yellow-100 text-yellow-700",
  },
  paid: {
    label: "Paid",
    icon: CheckCircle,
    className: "bg-green-100 text-green-700",
  },
};

export default function BillsPage() {
  const [bills, setBills] = useState<PatientBill[]>([]);
  const [selectedBill, setSelectedBill] = useState<PatientBill | null>(null);
  const [isInvoiceDialogOpen, setIsInvoiceDialogOpen] = useState(false);

  const fetchBills = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      setBills([]);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/patient/bills`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      setBills(data.data ?? []);
    } catch (error) {
      console.error("Failed to fetch patient bills", error);
      setBills([]);
    }
  }, []);

  useEffect(() => {
    fetchBills();
  }, [fetchBills]);

  const normalizedBills = useMemo(() => {
    return bills.map((bill) => {
      const normalizedStatus = (bill.status || "").toLowerCase();
      const status: BillStatus =
        normalizedStatus === "paid" ? "paid" : "unpaid";

      return {
        ...bill,
        status,
      };
    });
  }, [bills]);

  const totalPending = useMemo(
    () => normalizedBills.filter((bill) => bill.status !== "paid").reduce((sum, bill) => sum + Number(bill.amount || 0), 0),
    [normalizedBills]
  );

  const dueSoonCount = useMemo(
    () => normalizedBills.filter((bill) => bill.status === "unpaid").length,
    [normalizedBills]
  );

  const overdueAmount = useMemo(
    () => normalizedBills.filter((bill) => bill.status === "unpaid").reduce((sum, bill) => sum + Number(bill.amount || 0), 0),
    [normalizedBills]
  );

  return (
    <PatientLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Bills & Payments</h1>
          <p className="text-muted-foreground mt-1">
            Manage your medical bills and payment history
          </p>
        </div>

        {/* Summary Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Total Pending */}
          <div className="p-5 rounded-xl bg-card border shadow-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Total Pending</p>
                <p className="text-3xl font-bold">₹{totalPending.toLocaleString()}</p>
                <p className="text-xs text-destructive mt-1">{dueSoonCount} active bills</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center">
                <Receipt className="h-6 w-6 text-destructive" />
              </div>
            </div>
          </div>

          {/* Due Soon */}
          <div className="p-5 rounded-xl bg-card border shadow-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Due Soon</p>
                <p className="text-3xl font-bold">{dueSoonCount} bills</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-warning/10 flex items-center justify-center">
                <Clock className="h-6 w-6 text-warning" />
              </div>
            </div>
          </div>

          {/* Overdue */}
          <div className="p-5 rounded-xl bg-card border shadow-card">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Overdue</p>
                <p className="text-3xl font-bold">₹{overdueAmount.toLocaleString()}</p>
              </div>
              <div className="w-12 h-12 rounded-lg bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="h-6 w-6 text-destructive" />
              </div>
            </div>
          </div>
        </div>

        {/* Recent Bills Section */}
        <div className="rounded-xl bg-card border shadow-card">
          <div className="p-6 border-b border-border">
            <h2 className="text-xl font-semibold">Recent Bills</h2>
          </div>

          <div className="divide-y divide-border">
            {normalizedBills.map((bill) => {
              const statusInfo = statusConfig[bill.status];
              const StatusIcon = statusInfo.icon;
              const billDate = bill.date
                ? new Date(bill.date).toLocaleDateString()
                : "-";
              const itemCount = bill.items?.length ?? 0;

              return (
                <div
                  key={bill.id}
                  className="p-6 flex items-center gap-4 hover:bg-muted/50 transition-colors"
                >
                  {/* Icon */}
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>

                  {/* Bill Details */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-foreground">Consultation Bill</h3>
                    <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                      <span>{bill.id}</span>
                      <span>•</span>
                      <span>{itemCount} item(s)</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{billDate}</p>
                  </div>

                  {/* Status Badge */}
                  <div
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium",
                      statusInfo.className
                    )}
                  >
                    <StatusIcon className="h-3.5 w-3.5" />
                    <span>{statusInfo.label}</span>
                  </div>

                  {/* Amount */}
                  <div className="text-right">
                    <p className="text-xl font-bold">₹{Number(bill.amount || 0).toLocaleString()}</p>
                  </div>

                  {/* Download Button */}
                  <button
                    className="p-2 rounded-lg hover:bg-muted transition-colors"
                    title="Download Invoice"
                    type="button"
                    onClick={() => {
                      setSelectedBill(bill);
                      setIsInvoiceDialogOpen(true);
                    }}
                  >
                    <Download className="h-5 w-5 text-muted-foreground" />
                  </button>

                  {/* Pay Button - Only show if not paid */}
                  {bill.status !== "paid" && (
                    <button className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center gap-2 font-medium">
                      <CreditCard className="h-4 w-4" />
                      Pay
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <Dialog open={isInvoiceDialogOpen} onOpenChange={setIsInvoiceDialogOpen}>
          <DialogContent className="max-w-3xl overflow-y-auto bg-card text-card-foreground">
            <DialogHeader>
              <DialogTitle>Invoice Preview</DialogTitle>
            </DialogHeader>

            {selectedBill ? (
              <InvoiceViewer
                bill={selectedBill}
                allowPay
                onPaid={(updatedBill) => {
                  const updatedId = updatedBill._id || updatedBill.id;
                  if (!updatedId) return;

                  const normalizedItems = Array.isArray(updatedBill.items)
                    ? updatedBill.items.map((item) => ({
                        name: item.name || "-",
                        price: Number(item.price || 0),
                      }))
                    : undefined;

                  const normalizedStatus = (updatedBill.status || "Paid").toLowerCase();
                  const paidStatus = normalizedStatus === "paid" ? "paid" : "unpaid";
                  const normalizedAmount = Number(
                    updatedBill.amount ?? updatedBill.totalAmount ?? 0
                  );

                  setBills((current) =>
                    current.map((bill) => {
                      const billId = bill.id;
                      if (String(billId) !== String(updatedId)) {
                        return bill;
                      }

                      return {
                        ...bill,
                        status: paidStatus,
                        amount: normalizedAmount || Number(bill.amount || 0),
                        date: updatedBill.date || bill.date,
                        patientName: updatedBill.patientName || bill.patientName,
                        doctorName: updatedBill.doctorName || bill.doctorName,
                        items: normalizedItems || bill.items,
                      };
                    })
                  );

                  setSelectedBill((current) =>
                    current
                      ? {
                          ...current,
                          status: paidStatus,
                        amount: normalizedAmount || Number(current.amount || 0),
                        date: updatedBill.date || current.date,
                        patientName: updatedBill.patientName || current.patientName,
                        doctorName: updatedBill.doctorName || current.doctorName,
                        items: normalizedItems || current.items,
                        }
                      : current
                  );

                  // Keep UI instant with optimistic update, then sync with server state.
                  fetchBills();
                }}
              />
            ) : null}

            <DialogFooter className="mt-2 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                type="button"
                onClick={() => setIsInvoiceDialogOpen(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </PatientLayout>
  );
}