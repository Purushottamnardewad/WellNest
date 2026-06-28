require('dotenv').config();
const mongoose = require('mongoose');
const Prescription = require('./src/modules/prescription/prescription.model');

async function testHttp() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const prescription = await Prescription.findOne();
  if (!prescription) {
    console.log("No prescription found.");
    process.exit(1);
  }

  const urlView = `http://localhost:5002/api/prescriptions/view/${prescription._id}`;
  const urlDownload = `http://localhost:5002/api/prescriptions/download/${prescription._id}`;
  
  try {
    const resView = await fetch(urlView);
    console.log(`[VIEW] Content-Disposition:`, resView.headers.get('content-disposition'));
    
    const resDownload = await fetch(urlDownload);
    console.log(`[DOWNLOAD] Content-Disposition:`, resDownload.headers.get('content-disposition'));
  } catch (err) {
    console.error("Request failed", err);
  }

  process.exit(0);
}

testHttp().catch(console.error);
