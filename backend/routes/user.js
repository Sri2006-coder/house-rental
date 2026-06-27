const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

const userController = require('../controllers/userController');

// Protect all routes in this file with auth and role middlewares
router.use(authMiddleware);
router.use(roleMiddleware('user'));

// Properties
router.get('/properties', userController.getProperties);
router.get('/properties/:id', userController.getPropertyDetails);

// Wishlist
router.get('/wishlist', userController.getWishlist);
router.post('/wishlist', userController.addToWishlist);
router.delete('/wishlist/:propertyId', userController.removeFromWishlist);

// Appointments
router.get('/appointments', userController.getAppointments);
router.post('/appointments', userController.bookAppointment);

// Notifications
router.get('/notifications', userController.getNotifications);
router.put('/notifications/mark-read', userController.markNotificationsRead);

// Profile
router.get('/profile', userController.getProfile);
router.post('/avatar', userController.uploadAvatar);

module.exports = router;
