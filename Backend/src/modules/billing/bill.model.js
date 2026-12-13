const mongoose = require("mongoose");

const BillItemSchema = new mongoose.Schema(
	{
		name: { type: String, required: true, trim: true },
		price: { type: Number, required: true, min: 0 },
	},
	{ _id: false }
);

const BillSchema = new mongoose.Schema(
	{
		// Set on everything that belongs to a demo, see utils/clinic.js
		demoId: { type: mongoose.Schema.Types.ObjectId, ref: "Demo", index: true },
		patientId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
			index: true,
		},
		doctorId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			required: true,
			index: true,
		},
		familyMemberId: { type: mongoose.Schema.Types.ObjectId, ref: "FamilyMember", default: null },
		patientName: { type: String, required: true, trim: true },
		doctorName: { type: String, required: true, trim: true },
		visitingCharges: { type: Number, default: 0, min: 0 },
		items: { type: [BillItemSchema], default: [] },
		notes: { type: String, trim: true, default: "" },
		totalAmount: { type: Number, required: true, min: 0 },
		status: {
			type: String,
			enum: ["unpaid", "paid"],
			default: "unpaid",
		},
		razorpayOrderId: { type: String, trim: true, default: "" },
		paymentId: { type: String, trim: true, default: "" },
		paidAt: { type: Date },
		billedAt: { type: Date, default: Date.now },
	},
	{ timestamps: true }
);

module.exports = mongoose.model("Bill", BillSchema);
