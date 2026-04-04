import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { generateInvoicePDF } from "@/utils/pdf";
import { toast } from "sonner";
import { useState } from "react";

type InvoiceItem = {
  name?: string;
  price?: number;
};

type InvoiceBill = {
  _id?: string;
  invoiceId?: string;
  id?: string;
  date?: string;
  billedAt?: string;
  patientName?: string;
  doctorName?: string;
  amount?: number;
  totalAmount?: number;
  status?: string;
  items?: InvoiceItem[];
};

type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  receipt?: string;
};

type RazorpayPaymentResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

interface InvoiceViewerProps {
  bill: InvoiceBill;
  className?: string;
  allowPay?: boolean;
  onPaid?: (updatedBill: InvoiceBill) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, callback: () => void) => void;
    };
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;

const loadRazorpayScript = () => {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }

  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise((resolve) => {
    const existingScript = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');

    if (existingScript) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
};

const formatCurrency = (value: number) =>
  `₹${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))}`;

const normalizeStatus = (value?: string) => {
  const status = (value || "unpaid").toLowerCase();
  if (status === "paid") return "paid";
  return "unpaid";
};

export default function InvoiceViewer({
  bill,
  className,
  allowPay = false,
  onPaid,
}: InvoiceViewerProps) {
  const invoiceId = bill?._id || bill?.invoiceId || bill?.id || "N/A";
  const billIdentifier = bill?._id || bill?.id;
  const invoiceDate = bill?.date || bill?.billedAt || new Date().toISOString();
  const items = Array.isArray(bill?.items) ? bill.items : [];
  const totalAmount = Number(bill?.amount ?? bill?.totalAmount ?? 0);
  const status = normalizeStatus(bill?.status);
  const statusLabel = status === "paid" ? "Paid" : "Unpaid";
  const [paying, setPaying] = useState(false);

  const handlePayNow = async () => {
    if (!billIdentifier || status === "paid") {
      toast.error("Unable to process payment for this invoice");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please login again to continue");
      return;
    }

    try {
      setPaying(true);
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded || !window.Razorpay) {
        throw new Error("Unable to load Razorpay checkout");
      }

      const orderResponse = await fetch("http://localhost:5002/api/payments/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: totalAmount,
          billId: billIdentifier,
        }),
      });

      const orderPayload = await orderResponse.json();

      if (!orderResponse.ok || !orderPayload?.success) {
        throw new Error(orderPayload?.message || "Failed to create payment order");
      }

      const order: RazorpayOrder = orderPayload.data;
      const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;

      if (!razorpayKey) {
        throw new Error("Razorpay key is missing");
      }

      const options = {
        key: razorpayKey,
        amount: order.amount,
        currency: order.currency,
        name: "WellNest",
        description: `Payment for invoice ${invoiceId}`,
        order_id: order.id,
        prefill: {
          name: bill.patientName || "",
          email: "",
        },
        theme: {
          color: "#16803d",
        },
        handler: async (response: RazorpayPaymentResponse) => {
          try {
            const verifyResponse = await fetch("http://localhost:5002/api/payments/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                ...response,
                billId: billIdentifier,
              }),
            });

            const verifyPayload = await verifyResponse.json();

            if (!verifyResponse.ok || !verifyPayload?.success) {
              throw new Error(verifyPayload?.message || "Payment verification failed");
            }

            const updatedBill = verifyPayload.data;
            onPaid?.({
              ...bill,
              ...updatedBill,
              status: updatedBill?.status || "paid",
            });

            toast.success("Payment successful");
            setPaying(false);
          } catch (error) {
            const message = error instanceof Error ? error.message : "Payment verification failed";
            toast.error(message);
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
          },
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on("payment.failed", () => {
        toast.error("Payment failed");
        setPaying(false);
      });
      razorpayInstance.open();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to start payment";
      toast.error(message);
      setPaying(false);
    }
  };
  const handlePayment = handlePayNow;

  return (
    <div className={cn("rounded-xl border border-border bg-card p-5", className)}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-foreground">WellNest</h2>
          <p className="text-sm text-muted-foreground">Healthcare Invoice</p>
        </div>
        <div className="text-right text-sm text-muted-foreground">
          <p>
            Invoice ID: <span className="font-medium text-foreground">{invoiceId}</span>
          </p>
          <p>
            Date:{" "}
            <span className="font-medium text-foreground">
              {new Date(invoiceDate).toLocaleDateString()}
            </span>
          </p>
        </div>
      </div>

      <div className="my-4 h-px bg-border" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
        <div>
          <p className="text-muted-foreground">Patient Name</p>
          <p className="font-medium text-foreground">{bill?.patientName || "N/A"}</p>
        </div>
        <div>
          <p className="text-muted-foreground">Doctor Name</p>
          <p className="font-medium text-foreground">{bill?.doctorName || "N/A"}</p>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-lg border border-border">
        <div className="grid grid-cols-[1fr_auto] bg-muted/50 px-4 py-2 text-sm font-semibold text-foreground">
          <p>Item</p>
          <p>Price (₹)</p>
        </div>

        {(items.length ? items : [{ name: "Consultation", price: totalAmount }]).map((item, index) => (
          <div
            key={`${item.name || "item"}-${index}`}
            className="grid grid-cols-[1fr_auto] border-t border-border px-4 py-2 text-sm"
          >
            <p className="text-foreground">{item.name || "-"}</p>
            <p className="text-foreground">{formatCurrency(Number(item.price || 0))}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-lg border border-border bg-muted/40 px-4 py-3">
        <div className="flex items-center justify-between">
          <p className="text-base font-semibold text-foreground">Total Amount</p>
          <p className="text-xl font-bold text-foreground">{formatCurrency(totalAmount)}</p>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Status:{" "}
          <span
            className={cn(
              "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
              status === "paid"
                ? "bg-green-100 text-green-700"
                : "bg-yellow-100 text-yellow-700"
            )}
          >
            {statusLabel}
          </span>
        </p>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        {allowPay && bill.status === "unpaid" && (
          <button
            type="button"
            onClick={handlePayment}
            disabled={paying}
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {paying ? "Processing..." : "Pay Now"}
          </button>
        )}
        <Button type="button" onClick={() => generateInvoicePDF(bill)}>
          Download PDF
        </Button>
      </div>

      <p className="mt-4 text-xs text-muted-foreground">Generated by WellNest</p>
    </div>
  );
}
