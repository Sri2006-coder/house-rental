const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const authMiddleware = require('../middleware/authMiddleware');

router.get('/eligibility/:propertyId', authMiddleware, reviewController.checkEligibility);
router.post('/', authMiddleware, reviewController.submitReview);
router.get('/property/:id', reviewController.getPropertyReviews);
router.get('/owner', authMiddleware, reviewController.getOwnerReviews);

module.exports = router;
