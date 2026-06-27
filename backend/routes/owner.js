const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');
const verificationMiddleware = require('../middleware/verificationMiddleware');
const ownerController = require('../controllers/ownerController');

// Protect all routes in this file with auth and role middlewares
router.use(authMiddleware);
router.use(roleMiddleware('owner'));

router.get('/dashboard', (req, res) => {
  res.json({ message: 'Welcome to Owner Dashboard', user: req.user });
});

// Property Management (Requires Verification)
router.get('/properties', ownerController.getProperties);
router.post('/properties', verificationMiddleware, ownerController.addProperty);
router.put('/properties/:id/status', verificationMiddleware, ownerController.updatePropertyStatus);
router.delete('/properties/:id', verificationMiddleware, ownerController.deleteProperty);

// Appointments (Requires Verification)
router.get('/appointments', verificationMiddleware, ownerController.getAppointments);
router.put('/appointments/:id/status', verificationMiddleware, ownerController.updateAppointmentStatus);

// Notifications
router.get('/notifications', ownerController.getNotifications);
router.put('/notifications/mark-read', ownerController.markNotificationsRead);

// Reviews (Requires Verification)
router.get('/reviews', verificationMiddleware, ownerController.getReviews);
router.post('/reviews/:id/reply', verificationMiddleware, ownerController.replyToReview);

// Analytics & Profile
router.get('/analytics', ownerController.getAnalytics);
router.get('/profile', ownerController.getProfile);
const userController = require('../controllers/userController');
router.post('/avatar', userController.uploadAvatar);

// Verification
router.get('/verification/status', ownerController.getVerificationStatus);
router.post('/verification/verify-face', ownerController.verifyFace);
router.post('/verification/submit', ownerController.submitVerification);

module.exports = router;
