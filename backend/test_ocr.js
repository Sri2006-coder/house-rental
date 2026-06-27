const fs = require('fs');
const path = require('path');
const Tesseract = require('tesseract.js');
const ocrService = require('./services/ocrService');

async function runTest() {
  const propertyPath = path.join(__dirname, 'uploads', 'verifications', 'taxbill-17-1781078828614.jpeg');
  
  if (!fs.existsSync(propertyPath)) {
    console.log('File not found:', propertyPath);
    return;
  }

  const base64Data = fs.readFileSync(propertyPath, { encoding: 'base64' });
  const base64String = `data:image/jpeg;base64,${base64Data}`;

  console.log('--- STARTING OCR ON PROPERTY DEED ---');
  
  try {
    const result = await Tesseract.recognize(base64String, 'eng');
    const rawText = result.data.text.toLowerCase();
    
    console.log('--- RAW OCR TEXT ---');
    console.log(rawText);
    console.log('--------------------');
    
    console.log('PROPERTY DOCUMENT VALIDATION:');
    const ownershipKeywords = ['property deed', 'title deed', 'ownership', 'registered owner', 'deed', 'sale deed', 'registration'];
    const hasKeyword = ownershipKeywords.some(keyword => rawText.includes(keyword));
    console.log(` - Valid? ${hasKeyword}`);

  } catch (err) {
    console.error('Error during OCR test:', err);
  }
}

runTest();
