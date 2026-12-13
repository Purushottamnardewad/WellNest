const crypto = require("crypto");
const razorpay = require("./razorpay.client");
const Bill = require("../billing/bill.model");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");

const notifyPaid = (bill) => {
  const details = {
    type: "payment",
    entityType: "bill",
    entityId: bill._id,
    priority: "high",
  };

  notificationService.notifyUser({
    ...details,
    userId: bill.patientId,
    title: "Payment Successful",
    message: `Your payment of ₹${bill.totalAmount} has been received.`,
    actionUrl: "/patient/bills",
  });
  notificationService.notifyUser({
    ...details,
    userId: bill.doctorId,
    title: "Payment Received",
    message: `${bill.patientName} paid ₹${bill.totalAmount} for their consultation.`,
    actionUrl: "/doctor/billing",
  });
};

// Marks a bill paid exactly once, however many requests arrive together.
const markPaid = async (bill, paymentId) => {
  const paid = await Bill.findOneAndUpdate(
    { _id: bill._id, status: { $ne: "paid" } },
    { $set: { status: "paid", paymentId, paidAt: new Date() } },
    { returnDocument: "after" }
  );
  if (paid) notifyPaid(paid);
  return paid ?? Bill.findById(bill._id);
};

/**
 * Looks at the order from an earlier attempt. The patient may have paid and
 * then lost their connection, or closed the window and come back to try again.
 */
const checkPreviousOrder = async (bill, amount) => {
  if (!bill.razorpayOrderId) return {};

  let order;
  try {
    order = await razorpay.orders.fetch(bill.razorpayOrderId);
  } catch (err) {
    // Unknown to Razorpay, for example after switching to another account
    if (err.statusCode === 400) return {};
    throw err;
  }
  if (order.amount !== amount) return {};

  if (order.status === "paid") {
    const { items } = await razorpay.orders.fetchPayments(order.id);
    const payment = items.find((item) => item.status === "captured");
    // Stop here rather than risk charging twice
    if (!payment) throw new Error(`Order ${order.id} is paid but has no captured payment`);
    return { paymentId: payment.id };
  }

  return { order };
};

const createOrder = async (req, res, next) => {
  try {
    const { billId } = req.body;

    const bill = await Bill.findOne({ _id: billId, patientId: req.user.id });
    if (!bill) {
      return sendError(res, 404, "Bill not found");
    }

    if (bill.status === "paid") {
      return sendError(res, 409, "This bill is already paid");
    }

    // Always the saved total: the browser must not decide what to pay
    const amount = Math.round(bill.totalAmount * 100);

    let order;
    try {
      const previous = await checkPreviousOrder(bill, amount);
      if (previous.paymentId) {
        await markPaid(bill, previous.paymentId);
        return sendError(res, 409, "We found your earlier payment, so this bill is already paid");
      }

      order = previous.order ?? (await razorpay.orders.create({
        amount,
        currency: "INR",
        receipt: `bill_${billId}`,
        notes: {
          billId: String(billId),
          patientId: String(req.user.id),
        },
      }));
    } catch (err) {
      // Razorpay errors carry their own 401/400, which would look like ours
      console.error("Razorpay order failed:", err.error?.description || err.message);
      return sendError(res, 502, "Payments are unavailable right now. Please try again later.");
    }

    if (bill.razorpayOrderId !== order.id) {
      bill.razorpayOrderId = order.id;
      await bill.save();
    }

    return sendSuccess(res, 201, "Order created successfully", order);
  } catch (error) {
    return next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      billId,
    } = req.body;

    const bill = await Bill.findOne({
      _id: billId,
      patientId: req.user.id,
      razorpayOrderId: razorpay_order_id,
    });

    if (!bill) {
      return sendError(res, 404, "Bill not found");
    }

    const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!razorpayKeySecret) {
      return sendError(res, 500, "Razorpay secret is not configured");
    }

    const expectedSignature = crypto
      .createHmac("sha256", razorpayKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expected = Buffer.from(expectedSignature);
    const received = Buffer.from(razorpay_signature);
    const isValid = expected.length === received.length && crypto.timingSafeEqual(expected, received);

    if (!isValid) {
      return sendError(res, 400, "Invalid payment signature");
    }

    const paid = await markPaid(bill, razorpay_payment_id);
    return sendSuccess(res, 200, "Payment verified successfully", paid);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createOrder,
  verifyPayment,
};
