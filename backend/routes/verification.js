const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/owner/submit', authMiddleware, verificationController.submitOwnerVerification);
router.get('/owner/status', authMiddleware, verificationController.getOwnerVerificationStatus);
router.get('/trust-score', authMiddleware, verificationController.getTrustScore);
router.get('/trust-score/:userId', authMiddleware, verificationController.getTrustScore);

module.exports = router;
