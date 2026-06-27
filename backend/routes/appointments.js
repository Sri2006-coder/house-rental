const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const appointmentController = require('../controllers/appointmentController');

// All appointment routes require authentication
router.use(authMiddleware);

// Request a new appointment (typically User)
router.post('/request', appointmentController.requestAppointment);

// Lifecycle updates (Owner or User depending on the action)
router.put('/:id/approve', appointmentController.approveAppointment);
router.put('/:id/reject', appointmentController.rejectAppointment);
router.put('/:id/reschedule', appointmentController.rescheduleAppointment);
router.put('/:id/complete', appointmentController.completeAppointment);
router.put('/:id/cancel', appointmentController.cancelAppointment);

// Fetch lists
router.get('/user', appointmentController.getUserAppointments);
router.get('/owner', appointmentController.getOwnerAppointments);

module.exports = router;
