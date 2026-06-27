const fs = require('fs');
const path = require('path');
const Tesseract = require('tesseract.js');
const ocrService = require('./services/ocrService');
const stringSimilarity = require('string-similarity');

async function extractRaw(fileBase64) {
  try {
    const result = await Tesseract.recognize(fileBase64, 'eng');
    return result.data.text;
  } catch (err) {
    return 'Error extracting: ' + err.message;
  }
}

async function runFullTest() {
  const uploadsDir = path.join(__dirname, 'uploads', 'verifications');
  
  const aadhaarPath = path.join(uploadsDir, 'aadhaar-17-1781079254398.jpeg');
  const propertyPath = path.join(uploadsDir, 'property-17-1781079254401.jpeg');
  const taxbillPath = path.join(uploadsDir, 'taxbill-17-1781079254404.jpeg');
  
  if (!fs.existsSync(aadhaarPath) || !fs.existsSync(propertyPath) || !fs.existsSync(taxbillPath)) {
    console.log('One or more files missing');
    return;
  }

  const aadhaarB64 = `data:image/jpeg;base64,${fs.readFileSync(aadhaarPath, { encoding: 'base64' })}`;
  const propertyB64 = `data:image/jpeg;base64,${fs.readFileSync(propertyPath, { encoding: 'base64' })}`;
  const taxbillB64 = `data:image/jpeg;base64,${fs.readFileSync(taxbillPath, { encoding: 'base64' })}`;

  console.log('--- RAW OCR TEXT ---');
  const aadhaarRaw = await extractRaw(aadhaarB64);
  console.log('AADHAAR RAW:\n' + aadhaarRaw);
  const propertyRaw = await extractRaw(propertyB64);
  console.log('\nPROPERTY RAW:\n' + propertyRaw);
  const taxbillRaw = await extractRaw(taxbillB64);
  console.log('\nTAXBILL RAW:\n' + taxbillRaw);
  console.log('--------------------');
  
  console.log('\n--- FULL OCR SERVICE VERIFICATION ---');
  const ownerInfo = { full_name: 'test owner' };
  const verificationResult = await ocrService.verifyDocuments({
    aadhaar: { base64: aadhaarB64 },
    property_deed: { base64: propertyB64 },
    tax_bill: { base64: taxbillB64 }
  }, ownerInfo);
  
  console.log(JSON.stringify(verificationResult, null, 2));

  // Compute similarity manually for logs
  console.log('\n--- SIMILARITY SCORES ---');
  if (verificationResult.aadhaar_name && verificationResult.property_owner_name) {
    const nameSim = stringSimilarity.compareTwoStrings(verificationResult.aadhaar_name.toLowerCase(), verificationResult.property_owner_name.toLowerCase());
    console.log(`Aadhaar Name <-> Property Owner Name: ${nameSim.toFixed(2)}`);
  }
  if (verificationResult.property_address && verificationResult.tax_bill_address) {
    const addressSim = stringSimilarity.compareTwoStrings(verificationResult.property_address.toLowerCase(), verificationResult.tax_bill_address.toLowerCase());
    console.log(`Property Address <-> Tax Bill Address: ${addressSim.toFixed(2)}`);
  }
}

runFullTest();
