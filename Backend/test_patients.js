require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./src/modules/users/user.model');
const jwt = require('jsonwebtoken');

async function testPatients() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    
    // Get a doctor
    const doctor = await User.findOne({ role: 'doctor' });
    if (!doctor) throw new Error("No doctor found");
    
    // Generate token
    const token = jwt.sign({ id: doctor._id, role: doctor.role }, process.env.JWT_SECRET, { expiresIn: "1h" });
    
    // Test getAllPatients
    const res = await fetch(`http://localhost:5002/api/doctor/patients`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log(`HTTP Status: ${res.status}`);
    const data = await res.json();
    console.log("Response Payload:", JSON.stringify(data.data[0], null, 2));

    process.exit(0);
  } catch (error) {
    console.error("Test failed:", error);
    process.exit(1);
  }
}

testPatients();
