const crypto = require("crypto");
const razorpay = require("./razorpay.client");
const Bill = require("../billing/bill.model");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");

const createOrder = async (req, res, next) => {
  try {
    if (req.user.role !== "patient") {
      return sendError(res, 403, "Only patients can create payment orders");
    }

    const { amount, billId } = req.body;

    if (!amount || !billId) {
      return sendError(res, 400, "amount and billId are required");
    }

    const bill = await Bill.findOne({ _id: billId, patientId: req.user.id });
    if (!bill) {
      return sendError(res, 404, "Bill not found");
    }

    const amountInPaise = Math.round(Number(amount) * 100);
    if (Number.isNaN(amountInPaise) || amountInPaise <= 0) {
      return sendError(res, 400, "Invalid amount");
    }

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: `bill_${billId}`,
      notes: {
        billId: String(billId),
        patientId: String(req.user.id),
      },
    });

    bill.razorpayOrderId = order.id;
    await bill.save();

    return sendSuccess(res, 201, "Order created successfully", order);
  } catch (error) {
    return next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    if (req.user.role !== "patient") {
      return sendError(res, 403, "Only patients can verify payments");
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      billId,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !billId) {
      return sendError(res, 400, "Missing payment verification fields");
    }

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

    const isValid =
      expectedSignature.length === razorpay_signature.length &&
      crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(razorpay_signature));

    if (!isValid) {
      return sendError(res, 400, "Invalid payment signature");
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
      actionUrl: "/patient/billing",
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
