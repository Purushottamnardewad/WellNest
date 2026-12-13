const { z } = require("zod");
const { objectId, text } = require("../../utils/validators");

const createOrderSchema = z.object({ billId: objectId("Bill") });

const verifyPaymentSchema = z.object({
  billId: objectId("Bill"),
  razorpay_order_id: text("Order ID", 100),
  razorpay_payment_id: text("Payment ID", 100),
  razorpay_signature: text("Signature", 200),
});

module.exports = { createOrderSchema, verifyPaymentSchema };
