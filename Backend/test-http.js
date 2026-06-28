require('dotenv').config();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('./src/modules/users/user.model');

async function testHttp() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const doctor = await User.findOne({ role: 'doctor' });
  if (!doctor) {
    console.log("No doctor found");
    process.exit(1);
  }

  // Sign JWT
  const token = jwt.sign(
    { id: doctor._id, role: doctor.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  const endpoints = [
    '/api/doctor/profile',
    '/api/doctor/stats',
    '/api/doctor/queue',
    '/api/doctor/earnings',
    '/api/doctor/reviews'
  ];

  for (const ep of endpoints) {
    const url = `http://localhost:5002${ep}`;
    console.log(`\n========================================`);
    console.log(`Request URL: GET ${url}`);
    
    try {
      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      console.log(`HTTP Status: ${res.status} ${res.statusText}`);
      const json = await res.json();
      console.log(`Response JSON:\n${JSON.stringify(json, null, 2)}`);
    } catch (err) {
      console.error("Request failed", err);
    }
  }

  process.exit(0);
}

testHttp().catch(console.error);
