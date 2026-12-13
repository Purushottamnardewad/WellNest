const mongoose = require("mongoose");

const DemoSchema = new mongoose.Schema({ expiresAt: { type: Date, required: true, index: true } }, { timestamps: true });

module.exports = mongoose.model("Demo", DemoSchema);
