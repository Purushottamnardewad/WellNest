const Appointment = require("../appointment/appointment.model");
const Bill = require("../billing/bill.model");
const { getLetterheads } = require("../doctor/doctor.service");
const { sendSuccess } = require("../../utils/response");
const { getPatientQueues } = require("../appointment/appointment.service");

const getPatientAppointments = async (req, res, next) => {
	try {
		const appointments = await Appointment.find({
			$or: [{ patientId: req.user.id }, { bookedBy: req.user.id }],
			status: { $in: ["pending", "approved"] },
		})
			.populate("doctor", "name")
			.sort({ createdAt: -1 });

		return sendSuccess(
			res,
			200,
			"Patient appointments fetched successfully",
			appointments
		);
	} catch (error) {
		return next(error);
	}
};

const getQueuePosition = async (req, res, next) => {
	try {
		const queues = await getPatientQueues(req.user.id);
		const [first] = queues;

		return sendSuccess(res, 200, "Queue position fetched successfully", {
			position: first?.position ?? 0,
			total: first?.total ?? 0,
			isLive: first?.isLive ?? false,
			queues,
		});
	} catch (error) {
		return next(error);
	}
};

const getPatientBills = async (req, res, next) => {
	try {
		const bills = await Bill.find({ patientId: req.user.id }).sort({ createdAt: -1 });

		const letterheads = await getLetterheads(bills.map((bill) => bill.doctorId));

		const formattedBills = bills.map((bill) => ({
			id: bill._id,
			status: bill.status,
			amount: bill.totalAmount,
			date: bill.billedAt || bill.createdAt,
			patientName: bill.patientName,
			doctorName: bill.doctorName,
			doctor: letterheads.get(String(bill.doctorId)),
			visitingCharges: bill.visitingCharges || 0,
			items: bill.items || [],
			paidAt: bill.paidAt,
			paymentId: bill.paymentId,
		}));

		return sendSuccess(
			res,
			200,
			"Patient bills fetched successfully",
			formattedBills
		);
	} catch (error) {
		return next(error);
	}
};

module.exports = {
	getPatientAppointments,
	getQueuePosition,
	getPatientBills,
};
