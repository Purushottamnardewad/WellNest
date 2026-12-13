const express = require('express');
const {
  createPrescription,
  getPrescriptions,
  downloadPrescription,
  viewPrescription,
} = require('./prescription.controller');
const verifyToken = require('../../middleware/verifyToken');
const requireRole = require('../../middleware/requireRole');
const validate = require('../../middleware/validate');
const { createPrescriptionSchema } = require('./prescription.validation');

const router = express.Router();

router.use(verifyToken);

router.post('/', requireRole('doctor'), validate(createPrescriptionSchema), createPrescription);
router.get('/', requireRole(['doctor', 'patient']), getPrescriptions);
router.get('/download/:id', requireRole(['doctor', 'patient']), downloadPrescription);
router.get('/view/:id', requireRole(['doctor', 'patient']), viewPrescription);

module.exports = router;
