import { PatientLayout } from "../layouts/PatientLayout";
import { Receipt, FileText, Download, CreditCard, AlertCircle, Clock, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

// Mock data for bills
const billsData = [
  {
    id: "INV-2024-001",
    title: "Cardiology Consultation",
    department: "Cardiology",
    date: "Dec 26, 2024",
    amount: 2500,
    status: "pending" as const,
  },
  {
    id: "INV-2024-002",
    title: "Blood Work & Lab Tests",
    department: "Laboratory",
    date: "Dec 20, 2024",
    amount: 3500,
    status: "pending" as const,
  },
  {
    id: "INV-2024-003",
    title: "X-Ray Imaging",
    department: "Radiology",
    date: "Dec 15, 2024",
    amount: 1800,
    status: "overdue" as const,
  },
  {
    id: "INV-2024-004",
    title: "General Checkup",
    department: "General Medicine",
    date: "Dec 10, 2024",
    amount: 1200,
    status: "paid" as const,
  },
  {
    id: "INV-2024-005",
    title: "Prescription Medications",
    department: "Pharmacy",
    date: "Dec 5, 2024",
    amount: 650,
    status: "paid" as const,
  },
];

const statusConfig = {
  pending: {
    label: "Pending",
    icon: Clock,
    className: "bg-warning/10 text-warning",
  },
  overdue: {
    label: "Overdue",
    icon: AlertCircle,
    className: "bg-destructive/10 text-destructive",
  },
  paid: {
    label: "Paid",
    icon: CheckCircle,
    className: "bg-success/10 text-success",
  },
};

export default function BillsPage() {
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
                <p className="text-3xl font-bold">₹7,800</p>
                <p className="text-xs text-destructive mt-1">↑ 2 new this week</p>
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
                <p className="text-3xl font-bold">2 bills</p>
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
                <p className="text-3xl font-bold">₹1,800</p>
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
            {billsData.map((bill) => {
              const statusInfo = statusConfig[bill.status];
              const StatusIcon = statusInfo.icon;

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
                    <h3 className="font-semibold text-foreground">{bill.title}</h3>
                    <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                      <span>{bill.id}</span>
                      <span>•</span>
                      <span>{bill.department}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{bill.date}</p>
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
                    <p className="text-xl font-bold">₹{bill.amount.toLocaleString()}</p>
                  </div>

                  {/* Download Button */}
                  <button
                    className="p-2 rounded-lg hover:bg-muted transition-colors"
                    title="Download Invoice"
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
      </div>
    </PatientLayout>
  );
}