/**
 * OCR Service Module
 * 
 * Implements a strict Anti-Broker Owner Verification System.
 * Performs Document Authenticity Validation, OCR Extraction, and Ownership Verification using Tesseract.js.
 */
const Tesseract = require('tesseract.js');
const stringSimilarity = require('string-similarity');

/**
 * Extracts text from a base64 image or a text file.
 */
const extractText = async (file) => {
  const base64 = file.base64 || '';
  if (!base64.includes(';base64,')) {
    return '';
  }

  // 1. Check if the base64 is already plain text (simulated/text uploads)
  try {
    const parts = base64.split(';base64,');
    const decoded = Buffer.from(parts[1], 'base64').toString('utf8');
    if (/^[a-zA-Z0-9\s\.,#:\-\n_@\(\)\/]+$/.test(decoded.trim().substring(0, 50))) {
      return decoded; // Return original case for better regex
    }
  } catch (err) {
    // Ignore decoding errors, proceed to Tesseract
  }

  // 2. Use Tesseract to extract text from the binary image
  try {
    const result = await Tesseract.recognize(
      base64,
      'eng'
    );
    return result.data.text; // Return original case
  } catch (error) {
    console.error('[Tesseract] Extraction Error:', error);
    return '';
  }
};

/**
 * Validates document type structure against OCR extracted text.
 */
const validateDocumentStructure = (extractedText, docType) => {
  if (!extractedText || extractedText.trim() === '') {
    return { valid: false, status: 'Invalid Document Format', reason: 'Could not extract any text from image. (Blank or unsupported)' };
  }

  const lowerText = extractedText.toLowerCase();

  if (lowerText.includes('dashboard') || lowerText.includes('handwritten') || lowerText.includes('blank')) {
    return { valid: false, status: 'Invalid Document Format', reason: 'Invalid keywords detected in document.' };
  }

  if (docType === 'AADHAAR') {
    const govKeywords = ['government of india', 'unique identification', 'aadhaar', 'uidai', 'india'];
    const hasGovKeyword = govKeywords.some(keyword => lowerText.includes(keyword));
    const hasPattern = /\d{4}\s?\d{4}\s?\d{4}|\d{12}/.test(lowerText);
    
    if (!hasGovKeyword && !hasPattern) {
      return { valid: false, status: 'Invalid Aadhaar', reason: 'Aadhaar layout keywords or 12-digit number pattern not found.' };
    }
  } else if (docType === 'PROPERTY_DEED') {
    const ownershipKeywords = ['property deed', 'title deed', 'ownership', 'registered owner', 'deed', 'sale deed', 'registration'];
    const hasKeyword = ownershipKeywords.some(keyword => lowerText.includes(keyword));
    
    if (!hasKeyword) {
      return { valid: false, status: 'Invalid Property Document', reason: 'Official ownership keywords not found.' };
    }
  } else if (docType === 'TAX_BILL') {
    const taxKeywords = ['municipal', 'municipality', 'corporation', 'tax bill', 'tax assessment', 'property tax', 'bbmp'];
    const hasKeyword = taxKeywords.some(keyword => lowerText.includes(keyword));
    
    if (!hasKeyword) {
      return { valid: false, status: 'Invalid Tax Bill', reason: 'Municipality name or tax bill format not found.' };
    }
  }

  return { valid: true };
};

/**
 * Heuristic/Regex-based parsing of fields
 */
const parseAadhaar = (text) => {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  let fields = {
    name: { value: '', confidence: 0 },
    number: { value: '', confidence: 0 },
    dob: { value: '', confidence: 0 },
    gender: { value: '', confidence: 0 },
    address: { value: '', confidence: 0 }
  };

  // 1. Number
  const numMatch = text.match(/\d{4}\s?\d{4}\s?\d{4}|\d{12}/);
  if (numMatch) fields.number = { value: numMatch[0].trim(), confidence: 100 };

  // 2. DOB
  const dobMatch = text.match(/(?:DOB|Date of Birth|YOB|Year of Birth)[\s:]*(\d{2}\/\d{2}\/\d{4}|\d{4})/i);
  let dobLineIndex = -1;
  if (dobMatch) {
    fields.dob = { value: dobMatch[1], confidence: 100 };
    dobLineIndex = lines.findIndex(l => /(?:DOB|Date of Birth|YOB|Year of Birth)/i.test(l));
  } else {
    const fallbackDob = text.match(/\d{2}\/\d{2}\/\d{4}/);
    if (fallbackDob) fields.dob = { value: fallbackDob[0], confidence: 60 };
  }

  // 3. Gender
  const genderMatch = text.match(/(Male|Female|Transgender)/i);
  if (genderMatch) fields.gender = { value: genderMatch[0], confidence: 100 };

  // 4. Name
  if (dobLineIndex > 0) {
    const potentialName = lines[dobLineIndex - 1];
    if (potentialName && !/government|india/i.test(potentialName)) {
      fields.name = { value: potentialName.replace(/[:|-]/g, '').trim(), confidence: 80 };
    }
  }
  if (!fields.name.value) {
     const nameMatch = text.match(/Name[\s:]+([A-Za-z\s]+)/i);
     if (nameMatch) fields.name = { value: nameMatch[1].trim(), confidence: 90 };
  }

  // 5. Address
  const addressMatch = text.match(/(?:Address|C\/O|S\/O|D\/O|W\/O)[\s:]*(.*?\d{6})/is);
  if (addressMatch) {
    fields.address = { value: addressMatch[1].replace(/\n/g, ' ').trim(), confidence: 90 };
  } else {
    const pinMatch = text.match(/(.*?\d{6})/is);
    if (pinMatch && pinMatch[1].length > 20) {
      const parts = pinMatch[1].split('\n');
      fields.address = { value: parts.slice(-3).join(' ').trim(), confidence: 50 };
    }
  }

  return fields;
};

const parseProperty = (text) => {
  let fields = {
    owner_name: { value: '', confidence: 0 },
    registration_number: { value: '', confidence: 0 },
    survey_number: { value: '', confidence: 0 },
    address: { value: '', confidence: 0 }
  };

  const regMatch = text.match(/(?:Reg No|Registration No|Doc No)[\s\.:]*([A-Z0-9\-\/]+)/i);
  if (regMatch) fields.registration_number = { value: regMatch[1].trim(), confidence: 90 };

  const surveyMatch = text.match(/(?:Survey No|Sy\.? No|S\.? No)[\s\.:]*([\d\/A-Z]+)/i);
  if (surveyMatch) fields.survey_number = { value: surveyMatch[1].trim(), confidence: 90 };

  const ownerMatch = text.match(/(?:Purchaser|Buyer|In favour of|Name)[\s\.:]+([A-Za-z ]+)(?:\n|$)/i);
  if (ownerMatch) {
    fields.owner_name = { value: ownerMatch[1].trim(), confidence: 80 };
  } else {
    const sriMatch = text.match(/(?:Sri|Smt|Mr|Mrs)[\s\.:]+([A-Za-z ]+)(?:\n|$)/i);
    if (sriMatch) fields.owner_name = { value: sriMatch[1].trim(), confidence: 60 };
  }

  let addressMatch = text.match(/(?:Schedule of Property|Bounded by|Address)[\s\.:]*(.*?\d{6})/is);
  if (addressMatch) {
    let rawAddress = addressMatch[1].replace(/\n/g, ' ').trim();
    // Strip common boilerplate prefix
    rawAddress = rawAddress.replace(/All that piece and parcel of the residential property situated at:?\s*/i, '');
    fields.address = { value: rawAddress.trim(), confidence: 80 };
  }

  return fields;
};

const parseTaxBill = (text) => {
  let fields = {
    owner_name: { value: '', confidence: 0 },
    tax_bill_number: { value: '', confidence: 0 },
    assessment_number: { value: '', confidence: 0 },
    address: { value: '', confidence: 0 }
  };

  const assMatch = text.match(/(?:Assessment No|PID No|Property ID)[\s\.:]*([A-Z0-9\-]+)/i);
  if (assMatch) fields.assessment_number = { value: assMatch[1].trim(), confidence: 90 };

  const billMatch = text.match(/(?:Bill No|Receipt No|Challan No)[\s\.:]*([A-Z0-9\-]+)/i);
  if (billMatch) fields.tax_bill_number = { value: billMatch[1].trim(), confidence: 90 };

  const ownerMatch = text.match(/(?:Name of Assessee|Owner Name|Owner|Sri\/Smt|Name)[\s\.:]*([A-Z\s]+)(?:\n|$)/i);
  if (ownerMatch) fields.owner_name = { value: ownerMatch[1].trim(), confidence: 80 };

  const addressMatch = text.match(/(?:Address|Location)[\s\.:]*(.*?\d{6})/is);
  if (addressMatch) fields.address = { value: addressMatch[1].replace(/\n/g, ' ').trim(), confidence: 80 };

  return fields;
};


/**
 * Simulates a standalone Face Match check.
 */
exports.verifyFace = async (files, ownerInfo) => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  return {
    face_match_score: 85,
    face_verification_status: 'Good Match',
    isMatch: true
  };
};

/**
 * Anti-Broker Document Authenticity Verification, OCR Extraction, and Decision Engine.
 */
exports.verifyDocuments = async (files, ownerInfo) => {
  console.log(`[OCR Service] Starting Real OCR Validation for owner: ${ownerInfo.full_name}...`);

  const aadhaarFile = files.aadhaar || {};
  const propertyFile = files.property_deed || {};
  const taxFile = files.tax_bill || {};

  console.log(`[OCR Service] Running Tesseract on documents...`);
  const [aadhaarText, propertyText, taxText] = await Promise.all([
    extractText(aadhaarFile),
    extractText(propertyFile),
    extractText(taxFile)
  ]);

  // Document Authenticity Validation
  const aadhaarVal = validateDocumentStructure(aadhaarText, 'AADHAAR');
  if (!aadhaarVal.valid) {
    return { document_validity_score: 0, verification_status: aadhaarVal.status, confidence_score: 0, ai_decision: 'Reject', reasons: [aadhaarVal.reason] };
  }

  const propertyVal = validateDocumentStructure(propertyText, 'PROPERTY_DEED');
  if (!propertyVal.valid) {
    return { document_validity_score: 0, verification_status: propertyVal.status, confidence_score: 0, ai_decision: 'Reject', reasons: [propertyVal.reason] };
  }

  const taxVal = validateDocumentStructure(taxText, 'TAX_BILL');
  if (!taxVal.valid) {
    return { document_validity_score: 0, verification_status: taxVal.status, confidence_score: 0, ai_decision: 'Reject', reasons: [taxVal.reason] };
  }

  const validityScore = 40;

  // OCR Field Extraction
  const aadhaarData = parseAadhaar(aadhaarText);
  const propertyData = parseProperty(propertyText);
  const taxData = parseTaxBill(taxText);

  if (!aadhaarData.name.value || !propertyData.owner_name.value || !propertyData.address.value || !taxData.address.value) {
     return {
       document_validity_score: validityScore,
       verification_status: 'Rejected',
       confidence_score: validityScore,
       ai_decision: 'Reject',
       reasons: ['OCR failed to extract required fields (Name or Address) from documents.']
     };
  }

  // String Similarity Matching
  const nameSim = stringSimilarity.compareTwoStrings(aadhaarData.name.value.toLowerCase(), propertyData.owner_name.value.toLowerCase());
  const addressSim = stringSimilarity.compareTwoStrings(propertyData.address.value.toLowerCase(), taxData.address.value.toLowerCase());

  const nameMatch = nameSim > 0.7;
  const addressMatch = addressSim > 0.7;

  const ownershipScore = nameMatch ? 30 : 0;
  const addressScore = addressMatch ? 30 : 0;
  const confidenceScore = validityScore + ownershipScore + addressScore;

  let decision = 'Reject';
  let verificationStatus = 'Rejected';

  if (nameMatch && addressMatch) {
    decision = 'Admin_Review';
    verificationStatus = 'Pending_Admin_Review';
  } else if (nameMatch || addressMatch) {
    decision = 'Admin_Review';
    verificationStatus = 'Pending_Admin_Review';
  } else {
    decision = 'Reject';
    verificationStatus = 'Rejected';
  }

  console.log(`[OCR Service] Match Results -> Name: ${nameSim.toFixed(2)}, Address: ${addressSim.toFixed(2)}`);

  return {
    document_validity_score: validityScore,
    // Original DB required fields
    aadhaar_name: aadhaarData.name.value,
    aadhaar_number: aadhaarData.number.value,
    aadhaar_address: aadhaarData.address.value,
    property_owner_name: propertyData.owner_name.value,
    property_address: propertyData.address.value,
    property_registration_number: propertyData.registration_number.value,
    tax_bill_owner_name: taxData.owner_name.value,
    tax_bill_address: taxData.address.value,
    tax_bill_number: taxData.tax_bill_number.value,
    verification_status: verificationStatus,
    confidence_score: confidenceScore,
    ai_decision: decision,
    reasons: [],
    
    // New Extended API Fields (Phase 1)
    extended_data: {
      raw_ocr_text: {
        aadhaar: aadhaarText,
        property: propertyText,
        tax_bill: taxText
      },
      aadhaar: {
        dob: aadhaarData.dob.value,
        gender: aadhaarData.gender.value,
        confidences: {
          name: aadhaarData.name.confidence,
          number: aadhaarData.number.confidence,
          dob: aadhaarData.dob.confidence,
          gender: aadhaarData.gender.confidence,
          address: aadhaarData.address.confidence
        }
      },
      property: {
        survey_number: propertyData.survey_number.value,
        confidences: {
          owner_name: propertyData.owner_name.confidence,
          registration_number: propertyData.registration_number.confidence,
          survey_number: propertyData.survey_number.confidence,
          address: propertyData.address.confidence
        }
      },
      tax_bill: {
        assessment_number: taxData.assessment_number.value,
        confidences: {
          owner_name: taxData.owner_name.confidence,
          tax_bill_number: taxData.tax_bill_number.confidence,
          assessment_number: taxData.assessment_number.confidence,
          address: taxData.address.confidence
        }
      },
      similarities: {
        name_match: nameSim,
        address_match: addressSim
      }
    }
  };
};
