require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/modules/users/user.model');
const Appointment = require('./src/modules/appointment/appointment.model');
const jwt = require('jsonwebtoken');

async function testApi() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    
    // Get a doctor
    const doctor = await User.findOne({ role: 'doctor' });
    if (!doctor) throw new Error("No doctor found");
    
    // Generate token
    const token = jwt.sign({ id: doctor._id, role: doctor.role }, process.env.JWT_SECRET, { expiresIn: "1h" });
    
    // Get an appointment
    const appointment = await Appointment.findOne({ doctorId: doctor._id });
    if (!appointment) throw new Error("No appointment found for this doctor");
    
    console.log(`Testing with Appointment ID: ${appointment._id}`);
    
    // Test valid ID
    const res = await fetch(`http://localhost:5002/api/appointments/${appointment._id}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log(`Valid ID HTTP Status: ${res.status}`);
    const data = await res.json();
    console.log("Valid ID Payload:", JSON.stringify(data.data, null, 2));
    
    // Test invalid ID
    const invalidId = new mongoose.Types.ObjectId();
    const resInvalid = await fetch(`http://localhost:5002/api/appointments/${invalidId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log(`Invalid ID HTTP Status: ${resInvalid.status}`);
    const dataInvalid = await resInvalid.json();
    console.log("Invalid ID Payload:", JSON.stringify(dataInvalid, null, 2));

    process.exit(0);
  } catch (error) {
    console.error("Test failed:", error);
    process.exit(1);
  }
}

testApi();
