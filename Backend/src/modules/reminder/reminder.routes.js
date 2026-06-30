const express = require('express');
const router = express.Router();
const reminderController = require('./reminder.controller');
const verifyToken = require('../../middleware/verifyToken');
const requireRole = require('../../middleware/requireRole');

router.use(verifyToken);
router.use(requireRole('patient'));

router.get('/', reminderController.getReminders);
router.patch('/:id/status', reminderController.updateStatus);

module.exports = router;
