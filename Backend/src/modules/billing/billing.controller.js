const Bill = require("./bill.model");
const User = require("../users/user.model");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");

const normalizeLegacyBillStatuses = async () => {
	await Bill.updateMany(
		{
			$or: [
				{ status: { $exists: false } },
				{ status: null },
				{ status: { $nin: ["unpaid", "paid"] } },
			],
		},
		{ $set: { status: "unpaid" } }
	);
};

const createBill = async (req, res, next) => {
	try {
		if (req.user.role !== "doctor") {
			return sendError(res, 403, "Only doctors can create bills");
		}

		const {
			patientId,
			patientName,
			doctorName,
			visitingCharges = 0,
			items = [],
			notes = "",
			totalAmount,
		} = req.body;

		if (!patientId) {
			return sendError(res, 400, "patientId is required");
		}

		const patient = await User.findById(patientId).select("_id role name");
		if (!patient || patient.role !== "patient") {
			return sendError(res, 404, "Patient not found");
		}

		const doctor = await User.findById(req.user.id).select("_id role name");
		if (!doctor || doctor.role !== "doctor") {
			return sendError(res, 404, "Doctor not found");
		}

		const computedItemsTotal = Array.isArray(items)
			? items.reduce((sum, item) => sum + Number(item.price || 0), 0)
			: 0;

		const computedTotal = Number(totalAmount ?? Number(visitingCharges || 0) + computedItemsTotal);

		const bill = await Bill.create({
			patientId: patient._id,
			doctorId: doctor._id,
			patientName: patientName || patient.name,
			doctorName: doctorName || doctor.name,
			visitingCharges: Number(visitingCharges || 0),
			items,
			notes,
			totalAmount: computedTotal,
			status: "unpaid",
		});

		notificationService.notifyUser({
			userId: patient._id,
			title: "New Bill Generated",
			message: `Your consultation bill of ₹${computedTotal} is ready.`,
			type: "billing",
			entityType: "bill",
			entityId: bill._id,
			actionUrl: "/patient/billing",
			priority: "high"
		});

		return sendSuccess(res, 201, "Bill created successfully", bill);
	} catch (error) {
		return next(error);
	}
};

const getBills = async (req, res, next) => {
	try {
		await normalizeLegacyBillStatuses();

		let query = {};

		if (req.user.role === "doctor") {
			query = { doctorId: req.user.id };
		} else if (req.user.role === "patient") {
			query = { patientId: req.user.id };
		} else {
			return sendError(res, 403, "Access denied. Insufficient permissions.");
		}

		const bills = await Bill.find(query).sort({ createdAt: -1 });

		return sendSuccess(res, 200, "Bills fetched successfully", bills);
	} catch (error) {
		return next(error);
	}
};

const markBillAsPaid = async (req, res, next) => {
	try {
		const { id } = req.params;

		const bill = await Bill.findOne({
			_id: id,
			patientId: req.user.id,
		});

		if (!bill) {
			return sendError(res, 404, "Bill not found");
		}

		bill.status = "paid";
		await bill.save();

		return sendSuccess(res, 200, "Bill marked as paid", bill);
	} catch (error) {
		return next(error);
	}
};

module.exports = {
	createBill,
	getBills,
	markBillAsPaid,
};
