const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');

// Need a simple admin middleware check
const adminMiddleware = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Access denied. Admin only.' });
  }
};

router.get('/dashboard-stats', authMiddleware, adminMiddleware, adminController.getDashboardStats);
router.get('/pending-verifications', authMiddleware, adminMiddleware, adminController.getPendingVerifications);
router.put('/verifications/:id/status', authMiddleware, adminMiddleware, adminController.updateVerificationStatus);
router.get('/verifications/:id/ocr-details', authMiddleware, adminMiddleware, adminController.getOcrDetails);

module.exports = router;
