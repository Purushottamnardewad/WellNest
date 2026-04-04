const Appointment = require("../appointment/appointment.model");
const Bill = require("../billing/bill.model");
const { sendSuccess } = require("../../utils/response");

const timeToMinutes = (time = "") => {
	const value = time.trim();
	const amPmMatch = value.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);

	if (amPmMatch) {
		let hours = Number(amPmMatch[1]);
		const minutes = Number(amPmMatch[2]);
		const period = amPmMatch[3].toUpperCase();

		if (period === "PM" && hours < 12) hours += 12;
		if (period === "AM" && hours === 12) hours = 0;

		return hours * 60 + minutes;
	}

	const [hours, minutes] = value.split(":").map(Number);
	if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
		return hours * 60 + minutes;
	}

	return Number.MAX_SAFE_INTEGER;
};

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
		const userId = req.user.id;

		const dayStart = new Date();
		dayStart.setHours(0, 0, 0, 0);

		const dayEnd = new Date();
		dayEnd.setHours(23, 59, 59, 999);

		const appointments = await Appointment.find({
			date: { $gte: dayStart, $lte: dayEnd },
			status: { $in: ["approved", "ongoing"] },
		}).sort({ createdAt: 1 });

		const sortedAppointments = appointments.sort(
			(a, b) => timeToMinutes(a.time) - timeToMinutes(b.time)
		);

		const index = sortedAppointments.findIndex(
			(appointment) => String(appointment.patientId) === String(userId)
		);

		return sendSuccess(res, 200, "Queue position fetched successfully", {
			position: index >= 0 ? index + 1 : 0,
			total: sortedAppointments.length,
			isLive: index >= 0 ? sortedAppointments[index]?.status === "ongoing" : false,
		});
	} catch (error) {
		return next(error);
	}
};

const getPatientBills = async (req, res, next) => {
	try {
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

		const bills = await Bill.find({ patientId: req.user.id }).sort({ createdAt: -1 });

		const formattedBills = bills.map((bill) => ({
			id: bill._id,
			status: bill.status,
			amount: bill.totalAmount,
			date: bill.billedAt || bill.createdAt,
			patientName: bill.patientName,
			doctorName: bill.doctorName,
			items: bill.items || [],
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
