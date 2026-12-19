import { createPaymentOrder, verifyPayment } from '@/utils/api';

const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

let script: Promise<void> | null = null;

const loadCheckout = () => {
  script ??= new Promise<void>((resolve, reject) => {
    const element = document.createElement('script');
    element.src = SCRIPT_URL;
    element.onload = () => resolve();
    element.onerror = () => {
      // Forget the failure so the next click tries again
      script = null;
      element.remove();
      reject(new Error('Unable to load Razorpay checkout'));
    };
    document.body.appendChild(element);
  });
  return script;
};

/**
 * Opens Razorpay checkout for a bill. Resolves to true once the server has
 * confirmed the payment, or false if the patient closed the window.
 * Razorpay lets them retry a failed payment in the same window.
 */
export const payBill = async (bill: { id: string; patientName?: string }, email?: string): Promise<boolean> => {
  const key = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;
  if (!key) throw new Error('Razorpay key is missing');

  await loadCheckout();
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new Error('Unable to load Razorpay checkout');

  const order = await createPaymentOrder(bill.id);

  return new Promise((resolve, reject) => {
    new Razorpay({
      key,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      name: 'WellNest',
      description: `Invoice ${bill.id}`,
      prefill: { name: bill.patientName ?? '', email: email ?? '' },
      theme: { color: '#1a6642' },
      handler: (response: RazorpayResponse) =>
        verifyPayment({ ...response, billId: bill.id }).then(() => resolve(true), reject),
      modal: { ondismiss: () => resolve(false) },
    }).open();
  });
};
