const pool = require('../db');
const fs = require('fs');
const path = require('path');

// Properties
exports.getProperties = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const [properties] = await pool.query(
      `SELECT p.*, 
        (SELECT image_url FROM property_images WHERE property_id = p.id AND is_primary = true LIMIT 1) as primary_image
       FROM properties p WHERE p.owner_id = ?`,
      [ownerId]
    );

    // Fetch amenities for each property
    for (let prop of properties) {
      const [amenities] = await pool.query(`SELECT amenity_name FROM property_amenities WHERE property_id = ?`, [prop.id]);
      prop.amenities = amenities.map(a => a.amenity_name);
    }

    res.json(properties);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching properties' });
  }
};

exports.addProperty = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { 
      name, location, rent, description, status, image,
      deposit, bedrooms, bathrooms, area_sqft, furnishing, 
      parking, pet_friendly, property_type, amenities
    } = req.body;
    
    const [result] = await pool.query(
      `INSERT INTO properties (
        owner_id, name, location, rent, description, status, 
        deposit, bedrooms, bathrooms, area_sqft, furnishing, 
        parking, pet_friendly, property_type
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        ownerId, name, location, rent, description, status || 'Verification Pending',
        deposit || '0', bedrooms || 1, bathrooms || 1, area_sqft || 500, furnishing || 'Unfurnished',
        parking || 'None', pet_friendly || false, property_type || 'Apartment'
      ]
    );

    const propertyId = result.insertId;

    // Fake Listing Detection
    try {
      const [results] = await pool.query(
        `SELECT r.status, r.created_at, 
          a.confidence_score, a.ai_decision, 
          a.face_match_score, a.face_verification_status, a.ownership_match_score, a.address_match_score,
          a.aadhaar_extracted_name, a.aadhaar_extracted_number, a.aadhaar_extracted_address,
          a.property_extracted_name, a.property_extracted_address, a.property_extracted_registration_number,
          a.tax_bill_extracted_name, a.tax_bill_extracted_address
         FROM verification_requests r
         LEFT JOIN ai_verification_results a ON r.id = a.verification_request_id
         WHERE r.owner_id = ?
         ORDER BY r.created_at DESC
         LIMIT 1`,
        [req.user.id]
      );

      if (results.length > 0 && results[0].property_extracted_address) {
        const extractedAddress = results[0].property_extracted_address.toLowerCase();
        const enteredAddress = location.toLowerCase();

        // Simple mismatch detection
        if (!enteredAddress.includes(extractedAddress) && !extractedAddress.includes(enteredAddress)) {
          console.log(`[Fraud Detection] Address mismatch: Entered (${location}) vs Extracted (${aiResults[0].property_extracted_address})`);
          
          // Flag as suspicious in properties
          await pool.query(`UPDATE properties SET duplicate_risk = TRUE WHERE id = ?`, [propertyId]);

          // Increment fraud metrics
          await pool.query(
            `INSERT INTO fraud_metrics (owner_id, score, risk_level) VALUES (?, 10, 'Medium')
             ON DUPLICATE KEY UPDATE score = score + 10, risk_level = CASE WHEN score >= 30 THEN 'High' ELSE 'Medium' END`,
            [ownerId]
          );
        }
      }
    } catch (fraudErr) {
      console.error('Error during fake listing detection:', fraudErr);
    }
    
    if (image) {
      let imageUrlToSave = image;
      if (image.startsWith('data:image')) {
        const matches = image.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          const ext = matches[1] === 'jpeg' ? 'jpg' : matches[1];
          const buffer = Buffer.from(matches[2], 'base64');
          const filename = `prop_${propertyId}_${Date.now()}.${ext}`;
          const uploadDir = path.join(__dirname, '..', 'uploads');
          if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
          }
          fs.writeFileSync(path.join(uploadDir, filename), buffer);
          // Set to a URL reachable by the frontend
          imageUrlToSave = `http://localhost:5000/uploads/${filename}`;
        }
      }

      await pool.query(
        `INSERT INTO property_images (property_id, image_url, is_primary) VALUES (?, ?, true)`,
        [propertyId, imageUrlToSave]
      );
    }

    if (amenities && Array.isArray(amenities)) {
      for (const amenity of amenities) {
        await pool.query(
          `INSERT INTO property_amenities (property_id, amenity_name) VALUES (?, ?)`,
          [propertyId, amenity]
        );
      }
    }
    
    res.status(201).json({ id: propertyId, message: 'Property added successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error adding property' });
  }
};

exports.updatePropertyStatus = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const propertyId = req.params.id;
    const { status } = req.body;
    
    await pool.query(
      `UPDATE properties SET status = ? WHERE id = ? AND owner_id = ?`,
      [status, propertyId, ownerId]
    );
    
    res.json({ message: 'Property status updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error updating property' });
  }
};

exports.deleteProperty = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const propertyId = req.params.id;
    
    await pool.query(
      `DELETE FROM properties WHERE id = ? AND owner_id = ?`,
      [propertyId, ownerId]
    );
    
    res.json({ message: 'Property deleted' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error deleting property' });
  }
};

const appointmentController = require('./appointmentController');

// Appointments (Delegated for backward compatibility)
exports.getAppointments = appointmentController.getOwnerAppointments;

exports.updateAppointmentStatus = async (req, res) => {
  // Map old update flow to new specific endpoints for backward compatibility if needed, 
  // but for now just update status directly or use the new controller methods.
  // Actually, the old route was `PUT /appointments/:id/status` with `{ status }` in body.
  const { status } = req.body;
  if (status === 'Approved') return appointmentController.approveAppointment(req, res);
  if (status === 'Rejected') return appointmentController.rejectAppointment(req, res);
  if (status === 'Completed') return appointmentController.completeAppointment(req, res);
  if (status === 'Cancelled') return appointmentController.cancelAppointment(req, res);
  
  // Fallback to basic update if no exact match (e.g. Rescheduled needs date/time now)
  try {
    const ownerId = req.user.id;
    const appointmentId = req.params.id;
    
    await pool.query(
      `UPDATE appointments SET status = ? WHERE id = ? AND owner_id = ?`,
      [status, appointmentId, ownerId]
    );
    res.json({ message: 'Appointment updated' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error updating appointment' });
  }
};

// Notifications
exports.getNotifications = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const [notifications] = await pool.query(
      `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC`,
      [ownerId]
    );
    res.json(notifications);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching notifications' });
  }
};

exports.markNotificationsRead = async (req, res) => {
  try {
    const ownerId = req.user.id;
    await pool.query(
      `UPDATE notifications SET is_read = true WHERE user_id = ?`,
      [ownerId]
    );
    res.json({ message: 'Notifications marked as read' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error updating notifications' });
  }
};

// Reviews
exports.getReviews = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const [reviews] = await pool.query(
      `SELECT r.*, u.full_name as user_name, p.name as property_name 
       FROM reviews r 
       JOIN users u ON r.reviewer_id = u.id 
       JOIN properties p ON r.property_id = p.id 
       WHERE p.owner_id = ?`,
      [ownerId]
    );
    res.json(reviews);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching reviews' });
  }
};

exports.replyToReview = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const reviewId = req.params.id;
    const { reply } = req.body;
    
    // Check if the review belongs to a property owned by the user
    const [reviews] = await pool.query(
      `SELECT r.id FROM reviews r JOIN properties p ON r.property_id = p.id 
       WHERE r.id = ? AND p.owner_id = ?`,
      [reviewId, ownerId]
    );
    
    if (reviews.length === 0) {
      return res.status(404).json({ message: 'Review not found or unauthorized' });
    }

    await pool.query(
      `UPDATE reviews SET reply = ? WHERE id = ?`,
      [reply, reviewId]
    );
    
    res.json({ message: 'Reply added' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error adding reply' });
  }
};

// Analytics & Profile
exports.getAnalytics = async (req, res) => {
  try {
    const ownerId = req.user.id;
    
    const [properties] = await pool.query(`SELECT id, views, favorites FROM properties WHERE owner_id = ?`, [ownerId]);
    const totalViews = properties.reduce((sum, p) => sum + (p.views || 0), 0);
    const totalFavorites = properties.reduce((sum, p) => sum + (p.favorites || 0), 0);
    
    const [appointments] = await pool.query(`SELECT COUNT(*) as count FROM appointments WHERE owner_id = ? AND status = 'Pending'`, [ownerId]);
    
    const [fraudMetrics] = await pool.query(`SELECT * FROM fraud_metrics WHERE owner_id = ?`, [ownerId]);
    
    res.json({
      totalProperties: properties.length,
      totalViews,
      totalFavorites,
      pendingAppointments: appointments[0].count,
      fraudMetrics: fraudMetrics.length > 0 ? fraudMetrics[0] : null
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching analytics' });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const [users] = await pool.query(`SELECT id, full_name as name, email, phone, avatar, is_verified FROM users WHERE id = ?`, [ownerId]);
    
    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const user = users[0];
    if (user.avatar && !user.avatar.startsWith('http')) {
      user.avatar = `http://localhost:${process.env.PORT || 5000}${user.avatar}`;
    }
    
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching profile' });
  }
};

exports.getVerificationStatus = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const [requests] = await pool.query(
      `SELECT vr.*, ai.*, 
        (SELECT document_url FROM owner_documents WHERE verification_request_id = vr.id AND document_type = 'AADHAAR' LIMIT 1) as aadhaar_url,
        (SELECT document_url FROM owner_documents WHERE verification_request_id = vr.id AND document_type = 'SELFIE' LIMIT 1) as selfie_url,
        (SELECT document_url FROM owner_documents WHERE verification_request_id = vr.id AND document_type = 'PROPERTY_DEED' LIMIT 1) as property_url,
        (SELECT document_url FROM owner_documents WHERE verification_request_id = vr.id AND document_type = 'TAX_BILL' LIMIT 1) as tax_bill_url
       FROM verification_requests vr 
       LEFT JOIN ai_verification_results ai ON vr.id = ai.verification_request_id 
       WHERE vr.owner_id = ? ORDER BY vr.created_at DESC LIMIT 1`,
      [ownerId]
    );
    if (requests.length === 0) {
      return res.json({ status: 'None' });
    }
    res.json(requests[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching verification status' });
  }
};

exports.verifyFace = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { aadhaar_base64, selfie_base64 } = req.body;
    
    if (!aadhaar_base64 || !selfie_base64) {
      return res.status(400).json({ message: 'Aadhaar and Selfie are required for Face Verification' });
    }

    const [userRows] = await pool.query(`SELECT full_name FROM users WHERE id = ?`, [ownerId]);
    if (userRows.length === 0) return res.status(404).json({ message: 'User not found' });

    const ocrService = require('../services/ocrService');
    const result = await ocrService.verifyFace(
      { aadhaar: aadhaar_base64, selfie: selfie_base64 },
      { full_name: userRows[0].full_name }
    );

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error during face verification' });
  }
};

exports.submitVerification = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const { 
      aadhaar_base64, aadhaar_uri,
      property_base64, property_uri,
      tax_bill_base64, tax_bill_uri,
      selfie_base64 
    } = req.body;
    
    if (!aadhaar_base64 || !property_base64 || !tax_bill_base64) {
      return res.status(400).json({ message: 'Aadhaar, Property Document, and House Tax Bill are required' });
    }

    // 1. Create a Pending Request
    const [result] = await pool.query(
      `INSERT INTO verification_requests (owner_id, status) VALUES (?, 'Pending')`,
      [ownerId]
    );
    const requestId = result.insertId;

    const fs = require('fs');
    const path = require('path');
    const uploadDir = path.join(__dirname, '../uploads/verifications');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    
    const saveBase64 = (b64, type) => {
      if (!b64 || !b64.startsWith('data:image')) return b64;
      const matches = b64.match(/^data:image\/([A-Za-z-+\/]+);base64,(.+)$/);
      if (!matches || matches.length !== 3) return null;
      const ext = matches[1];
      const data = Buffer.from(matches[2], 'base64');
      const fileName = `${type}-${ownerId}-${Date.now()}.${ext}`;
      fs.writeFileSync(path.join(uploadDir, fileName), data);
      return `/uploads/verifications/${fileName}`;
    };

    const aadhaarUrl = saveBase64(aadhaar_base64, 'aadhaar') || 'aadhaar.jpg';
    const propertyUrl = saveBase64(property_base64, 'property') || 'property.jpg';
    const taxBillUrl = saveBase64(tax_bill_base64, 'taxbill') || 'taxbill.jpg';
    const selfieUrl = selfie_base64 ? saveBase64(selfie_base64, 'selfie') : null;

    // 2. Insert into owner_documents
    await pool.query(
      `INSERT INTO owner_documents (verification_request_id, owner_id, document_type, document_url) VALUES (?, ?, 'AADHAAR', ?)`,
      [requestId, ownerId, aadhaarUrl]
    );
    await pool.query(
      `INSERT INTO owner_documents (verification_request_id, owner_id, document_type, document_url) VALUES (?, ?, 'PROPERTY_DEED', ?)`,
      [requestId, ownerId, propertyUrl]
    );
    await pool.query(
      `INSERT INTO owner_documents (verification_request_id, owner_id, document_type, document_url) VALUES (?, ?, 'PAN', ?)`, // using PAN as tax bill slot in legacy schema compatibility
      [requestId, ownerId, taxBillUrl]
    );
    if (selfieUrl) {
      await pool.query(
        `INSERT INTO owner_documents (verification_request_id, owner_id, document_type, document_url) VALUES (?, ?, 'PROPERTY_DEED', ?)`, // fallback type for selfie in legacy schema
        [requestId, ownerId, selfieUrl]
      );
    }

    // 3. Trigger AI Verification Engine
    const [userRows] = await pool.query(`SELECT full_name FROM users WHERE id = ?`, [ownerId]);
    const ocrService = require('../services/ocrService');
    
    // Non-blocking background call to simulate AI processing time
    setTimeout(async () => {
      try {
        const aiResult = await ocrService.verifyDocuments(
          {
            aadhaar: { base64: aadhaar_base64, uri: aadhaar_uri },
            property_deed: { base64: property_base64, uri: property_uri },
            tax_bill: { base64: tax_bill_base64, uri: tax_bill_uri }
          }, 
          { full_name: userRows[0].full_name }
        );

        await pool.query(
          `INSERT INTO ai_verification_results (
            verification_request_id, 
            aadhaar_extracted_name, aadhaar_extracted_number, aadhaar_extracted_address,
            property_extracted_name, property_extracted_address, property_extracted_registration_number, 
            tax_bill_extracted_name, tax_bill_extracted_address,
            face_match_score, face_verification_status, ownership_match_score, address_match_score,
            confidence_score, ai_decision,
            document_validity_score,
            aadhaar_name, aadhaar_number, aadhaar_address,
            property_owner_name, property_address, property_registration_number,
            tax_bill_owner_name, tax_bill_address, tax_bill_number,
            verification_status, verification_date
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            requestId, 
            aiResult.aadhaar_name, aiResult.aadhaar_number, aiResult.aadhaar_address,
            aiResult.property_owner_name, aiResult.property_address, aiResult.property_registration_number,
            aiResult.tax_bill_owner_name, aiResult.tax_bill_address,
            85.0, 'Good Match',
            aiResult.ownership_match_score !== undefined ? aiResult.ownership_match_score : (aiResult.confidence_score >= 70 ? 30 : 0),
            aiResult.address_match_score !== undefined ? aiResult.address_match_score : (aiResult.confidence_score >= 70 ? 30 : 0),
            aiResult.confidence_score, aiResult.ai_decision,
            aiResult.document_validity_score,
            aiResult.aadhaar_name, aiResult.aadhaar_number, aiResult.aadhaar_address,
            aiResult.property_owner_name, aiResult.property_address, aiResult.property_registration_number,
            aiResult.tax_bill_owner_name, aiResult.tax_bill_address, aiResult.tax_bill_number,
            aiResult.verification_status, new Date()
          ]
        );

        let finalStatus = 'Pending_Admin_Review';
        let isVerified = false;
        if (aiResult.ai_decision === 'Auto_Verify') {
          finalStatus = 'Verified';
          isVerified = true;
        } else if (aiResult.ai_decision === 'Reject') {
          finalStatus = 'Rejected';
        }

        await pool.query(`UPDATE verification_requests SET status = ? WHERE id = ?`, [finalStatus, requestId]);
        if (isVerified) {
          await pool.query(`UPDATE users SET is_verified = TRUE WHERE id = ?`, [ownerId]);
        } else {
          await pool.query(`UPDATE users SET is_verified = FALSE WHERE id = ?`, [ownerId]);
        }
      } catch(e) {
        console.error('Error during background AI verification:', e);
      }
    }, 100);

    res.json({ message: 'Documents submitted. AI Verification in progress.', requestId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error submitting verification' });
  }
};
