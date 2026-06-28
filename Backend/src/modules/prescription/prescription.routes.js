const express = require('express');
const {
  createPrescription,
  getPrescriptions,
  downloadPrescription,
  viewPrescription,
} = require('./prescription.controller');
const router = express.Router();

router.post('/', createPrescription);
router.get('/', getPrescriptions);
router.get('/download/:id', downloadPrescription);
router.get('/view/:id', viewPrescription);

module.exports = router;
