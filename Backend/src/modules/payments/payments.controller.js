const crypto = require("crypto");
const razorpay = require("./razorpay.client");
const Bill = require("../billing/bill.model");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");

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

    let order;
    try {
      order = await razorpay.orders.create({
        // Always the saved total: the browser must not decide what to pay
        amount: Math.round(bill.totalAmount * 100),
        currency: "INR",
        receipt: `bill_${billId}`,
        notes: {
          billId: String(billId),
          patientId: String(req.user.id),
        },
      });
    } catch (err) {
      // Razorpay errors carry their own 401/400, which would look like ours
      console.error("Razorpay order failed:", err.error?.description || err.message);
      return sendError(res, 502, "Payments are unavailable right now. Please try again later.");
    }

    bill.razorpayOrderId = order.id;
    await bill.save();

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

    // A repeated request must not notify everyone twice
    if (bill.status === "paid") {
      return sendSuccess(res, 200, "Payment verified successfully", bill);
    }

    bill.status = "paid";
    bill.paymentId = razorpay_payment_id;
    bill.paidAt = new Date();
    await bill.save();

    // Notify patient
    notificationService.notifyUser({
      userId: bill.patientId,
      title: "Payment Successful",
      message: `Your payment of ₹${bill.totalAmount} has been received.`,
      type: "payment",
      entityType: "bill",
      entityId: bill._id,
      actionUrl: "/patient/bills",
      priority: "high"
    });

    // Notify doctor
    notificationService.notifyUser({
      userId: bill.doctorId,
      title: "Payment Received",
      message: `${bill.patientName} paid ₹${bill.totalAmount} for their consultation.`,
      type: "payment",
      entityType: "bill",
      entityId: bill._id,
      actionUrl: "/doctor/billing",
      priority: "high"
    });

    return sendSuccess(res, 200, "Payment verified successfully", bill);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  createOrder,
  verifyPayment,
};
