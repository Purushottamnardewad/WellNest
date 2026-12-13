const Bill = require("./bill.model");
const { findPatient } = require("../users/user.service");
const { hasPatient } = require("../appointment/appointment.service");
const { sendSuccess, sendError } = require("../../utils/response");
const notificationService = require("../notification/notification.service");

const createBill = async (req, res, next) => {
	try {
		const { patientId, patientName, visitingCharges, items, notes } = req.body;

		const patient = (await hasPatient(req.user.id, patientId)) && (await findPatient(patientId));
		if (!patient) {
			return sendError(res, 404, "Patient not found");
		}

		const totalAmount = items.reduce((sum, item) => sum + item.price, visitingCharges);
		if (totalAmount < 1) {
			return sendError(res, 422, "The bill total must be at least ₹1");
		}

		const bill = await Bill.create({
			patientId: patient._id,
			doctorId: req.user.id,
			patientName: patientName || patient.name,
			doctorName: req.user.name,
			visitingCharges,
			items,
			notes,
			totalAmount,
			status: "unpaid",
		});

		notificationService.notifyUser({
			userId: patient._id,
			title: "New Bill Generated",
			message: `Your consultation bill of ₹${totalAmount} is ready.`,
			type: "billing",
			entityType: "bill",
			entityId: bill._id,
			actionUrl: "/patient/bills",
			priority: "high"
		});

		return sendSuccess(res, 201, "Bill created successfully", bill);
	} catch (error) {
		return next(error);
	}
};

const getBills = async (req, res, next) => {
	try {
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

module.exports = {
	createBill,
	getBills,
};
