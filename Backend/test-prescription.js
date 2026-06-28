require('dotenv').config();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('./src/modules/users/user.model');
const Prescription = require('./src/modules/prescription/prescription.model');

async function testHttp() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const doctor = await User.findOne({ role: 'doctor' });
  const patient = await User.findOne({ role: 'patient' });

  // Sign JWT
  const token = jwt.sign(
    { id: doctor._id, role: doctor.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  const payload = {
    patientId: patient._id.toString(),
    patientName: patient.name,
    doctorName: doctor.name,
    medications: [{ name: "Aspirin", dosage: "10mg", duration: "5 days", instructions: "After meals" }],
    notes: "Test notes",
    createdAt: new Date().toISOString()
  };

  const url = `http://localhost:5002/api/prescriptions`;
  
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });
    console.log(`HTTP Status: ${res.status} ${res.statusText}`);
    const json = await res.json();
    console.log(`Response JSON:\n${JSON.stringify(json, null, 2)}`);
    
    // verify db
    const created = await Prescription.findById(json.data.id);
    console.log("DB Verification:", !!created ? "SUCCESS" : "FAILED");
  } catch (err) {
    console.error("Request failed", err);
  }

  process.exit(0);
}

testHttp().catch(console.error);
