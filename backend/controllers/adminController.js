const pool = require('../db');

exports.getDashboardStats = async (req, res) => {
  try {
    const [[{ total_users }]] = await pool.query("SELECT COUNT(*) as total_users FROM users WHERE role = 'user'");
    const [[{ total_owners }]] = await pool.query("SELECT COUNT(*) as total_owners FROM users WHERE role = 'owner'");
    const [[{ total_properties }]] = await pool.query("SELECT COUNT(*) as total_properties FROM properties");
    
    // Updated verification stats queries
    const [[{ pending_verifications }]] = await pool.query(
      "SELECT COUNT(*) as pending_verifications FROM verification_requests WHERE status IN ('Pending', 'Pending_Admin_Review')"
    );
    const [[{ verified_owners }]] = await pool.query(
      "SELECT COUNT(*) as verified_owners FROM users WHERE role = 'owner' AND is_verified = TRUE"
    );
    const [[{ rejected_owners }]] = await pool.query(
      "SELECT COUNT(*) as rejected_owners FROM verification_requests WHERE status = 'Rejected'"
    );
    const [[{ invalid_documents }]] = await pool.query(
      "SELECT COUNT(*) as invalid_documents FROM ai_verification_results WHERE ai_decision = 'Reject' AND (verification_status LIKE 'Invalid%' OR verification_status = 'Invalid Document Format')"
    );
    const [[{ total_appointments }]] = await pool.query("SELECT COUNT(*) as total_appointments FROM appointments");
    const [[{ fraud_alerts }]] = await pool.query("SELECT COUNT(*) as fraud_alerts FROM fraud_detection_logs WHERE risk_level IN ('Medium', 'High')");

    res.json({
      total_users,
      total_owners,
      total_properties,
      pending_verifications,
      verified_owners,
      rejected_owners,
      invalid_documents,
      total_appointments,
      fraud_alerts
    });
  } catch (error) {
    console.error('Admin dashboard stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getPendingVerifications = async (req, res) => {
  try {
    const [verifications] = await pool.query(`
      SELECT 
        v.id, v.status, v.created_at,
        u.full_name as owner_name, u.email, u.phone, u.id as owner_id,
        ai.confidence_score, ai.ai_decision,
        ai.face_match_score, ai.ownership_match_score, ai.address_match_score,
        (SELECT document_url FROM owner_documents WHERE verification_request_id = v.id AND document_type = 'AADHAAR' LIMIT 1) as aadhaar_url,
        (SELECT document_url FROM owner_documents WHERE verification_request_id = v.id AND document_type = 'SELFIE' LIMIT 1) as selfie_url,
        (SELECT document_url FROM owner_documents WHERE verification_request_id = v.id AND document_type = 'PROPERTY_DEED' LIMIT 1) as property_url,
        (SELECT document_url FROM owner_documents WHERE verification_request_id = v.id AND document_type = 'PAN' LIMIT 1) as tax_bill_url
      FROM verification_requests v
      JOIN users u ON v.owner_id = u.id
      LEFT JOIN ai_verification_results ai ON ai.verification_request_id = v.id
      WHERE v.status IN ('Pending', 'Pending_Admin_Review')
      ORDER BY v.created_at DESC
    `);
    res.json(verifications);
  } catch (error) {
    console.error('Get pending verifications error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateVerificationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Verified', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const [result] = await pool.query('UPDATE verification_requests SET status = ? WHERE id = ?', [status, id]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Verification record not found' });
    }

    const [vRow] = await pool.query('SELECT owner_id FROM verification_requests WHERE id = ?', [id]);
    if (vRow.length > 0) {
      if (status === 'Verified') {
        await pool.query('UPDATE users SET is_verified = TRUE WHERE id = ?', [vRow[0].owner_id]);
      } else if (status === 'Rejected') {
        await pool.query('UPDATE users SET is_verified = FALSE WHERE id = ?', [vRow[0].owner_id]);
      }
    }

    res.json({ message: `Verification status updated to ${status}` });
  } catch (error) {
    console.error('Update verification error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const fs = require('fs');
const path = require('path');
const ocrService = require('../services/ocrService');

exports.getOcrDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    const [docs] = await pool.query('SELECT document_type, document_url FROM owner_documents WHERE verification_request_id = ?', [id]);
    const [userRows] = await pool.query('SELECT u.full_name FROM verification_requests v JOIN users u ON v.owner_id = u.id WHERE v.id = ?', [id]);
    
    if (docs.length === 0 || userRows.length === 0) {
      return res.status(404).json({ message: 'Documents not found' });
    }

    const files = {};
    for (const doc of docs) {
      if (doc.document_url && doc.document_url.startsWith('/uploads')) {
        const filePath = path.join(__dirname, '..', doc.document_url);
        if (fs.existsSync(filePath)) {
          const ext = path.extname(filePath).substring(1) || 'jpeg';
          const base64Data = fs.readFileSync(filePath, { encoding: 'base64' });
          const base64String = `data:image/${ext};base64,${base64Data}`;
          
          if (doc.document_type === 'AADHAAR') files.aadhaar = { base64: base64String };
          if (doc.document_type === 'PROPERTY_DEED') files.property_deed = { base64: base64String };
          if (doc.document_type === 'PAN' || doc.document_type === 'TAX_BILL') files.tax_bill = { base64: base64String };
        }
      }
    }

    const ownerInfo = { full_name: userRows[0].full_name };
    const aiResult = await ocrService.verifyDocuments(files, ownerInfo);

    res.json(aiResult.extended_data || {});
  } catch (error) {
    console.error('Get OCR Details error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
