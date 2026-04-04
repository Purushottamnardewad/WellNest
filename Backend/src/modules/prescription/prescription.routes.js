const express = require('express');
const {
  createPrescription,
  getPrescriptions,
  downloadPrescription,
} = require('./prescription.controller');
const router = express.Router();

router.post('/', createPrescription);
router.get('/', getPrescriptions);
router.get('/download/:id', downloadPrescription);

module.exports = router;
