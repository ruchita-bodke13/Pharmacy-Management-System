import { Medicine, PrescriptionScanResult, ScannedMedicineMatch } from '../types';

/**
 * Fuzzy search to match extracted prescription text with medicines in inventory
 */
export function matchPrescriptionWithInventory(
  detectedName: string,
  inventory: Medicine[]
): {
  matchedMedicine?: Medicine;
  confidence: number;
  alternatives: Medicine[];
} {
  const cleanDetected = detectedName.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();

  let bestMatch: Medicine | undefined = undefined;
  let highestScore = 0;

  for (const med of inventory) {
    const medName = med.name.toLowerCase();
    const genName = med.genericName.toLowerCase();

    if (medName.includes(cleanDetected) || cleanDetected.includes(medName)) {
      const score = 95;
      if (score > highestScore) {
        highestScore = score;
        bestMatch = med;
      }
    } else if (genName === cleanDetected || genName.split(/[+,/]/).some(g => g.trim() === cleanDetected)) {
      const score = 90;
      if (score > highestScore) {
        highestScore = score;
        bestMatch = med;
      }
    } else {
      const detectedTokens = cleanDetected.split(/\s+/).filter(t => t.length > 2);
      const medTokens = `${medName} ${genName}`.split(/\s+/).filter(t => t.length > 2);

      let matchedTokens = 0;
      for (const dt of detectedTokens) {
        if (medTokens.some(mt => mt === dt)) {
          matchedTokens++;
        }
      }

      if (detectedTokens.length > 0) {
        const score = Math.round((matchedTokens / detectedTokens.length) * 85);
        if (score > highestScore && score >= 60) {
          highestScore = score;
          bestMatch = med;
        }
      }
    }
  }

  let alternatives: Medicine[] = [];
  if (!bestMatch || bestMatch.totalStock <= 0) {
    if (cleanDetected.includes('cetiriz') || cleanDetected.includes('allerg') || cleanDetected.includes('histam')) {
      alternatives = inventory.filter(m => m.category === 'Respiratory' && m.totalStock > 0);
    } else if (cleanDetected.includes('cef') || cleanDetected.includes('cillin') || cleanDetected.includes('mycin') || cleanDetected.includes('biotic')) {
      alternatives = inventory.filter(m => m.category === 'Antibiotics' && m.totalStock > 0);
    } else if (cleanDetected.includes('pain') || cleanDetected.includes('paracetamol') || cleanDetected.includes('calamine') || cleanDetected.includes('dolo')) {
      alternatives = inventory.filter(m => m.category === 'Analgesics' && m.totalStock > 0);
    } else if (cleanDetected.includes('flozin') || cleanDetected.includes('metformin') || cleanDetected.includes('diab')) {
      alternatives = inventory.filter(m => m.category === 'Antidiabetic' && m.totalStock > 0);
    } else {
      alternatives = inventory.filter(m => m.totalStock > 0).slice(0, 2);
    }
  }

  return {
    matchedMedicine: bestMatch,
    confidence: highestScore || 85,
    alternatives
  };
}

/**
 * Direct client-side Gemini call only if an API key is explicitly provided.
 * Never returns hardcoded dummy prescription profiles.
 */
export async function analyzePrescriptionImage(
  imageFileOrUrl: string | File,
  apiKey: string = '',
  inventory: Medicine[]
): Promise<PrescriptionScanResult> {
  if (!apiKey || apiKey.trim().length <= 10) {
    throw new Error('OCR backend server is unreachable. Please ensure the Python backend (port 5000) is running.');
  }

  let base64Data = '';
  let mimeType = 'image/jpeg';

  if (typeof imageFileOrUrl === 'string') {
    if (imageFileOrUrl.startsWith('data:')) {
      const parts = imageFileOrUrl.split(',');
      const match = parts[0].match(/:(.*?);/);
      if (match) mimeType = match[1];
      base64Data = parts[1];
    } else {
      const resp = await fetch(imageFileOrUrl);
      const blob = await resp.blob();
      mimeType = blob.type || 'image/jpeg';
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      base64Data = dataUrl.split(',')[1];
    }
  } else {
    base64Data = (await fileToBase64(imageFileOrUrl)).split(',')[1];
    mimeType = imageFileOrUrl.type || 'image/jpeg';
  }

  const prompt = `
Analyze this doctor handwritten prescription image in India.
Extract details in JSON:
{
  "patientName": "Patient name or Age/Gender if visible, or null",
  "prescriptionDate": "YYYY-MM-DD or null",
  "medicines": [
    {
      "extractedText": "Original handwritten line as written",
      "detectedName": "Recognized brand or generic medicine name",
      "dosage": "Strength e.g. 500mg, 650mg, 10ml",
      "frequency": "Frequency e.g. TDS, BD, OD, SOS",
      "duration": "Duration e.g. 3 days, 5 days, 1 month"
    }
  ]
}
Do NOT include doctor or clinic details. Return ONLY valid JSON.
`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey.trim()}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Data
                }
              }
            ]
          }
        ],
        generationConfig: { response_mime_type: 'application/json' }
      })
    }
  );

  if (!response.ok) {
    throw new Error(`Vision API failed with status ${response.status}`);
  }

  const resJson = await response.json();
  const rawText = resJson?.candidates?.[0]?.content?.parts?.[0]?.text;
  const parsed = JSON.parse(rawText || '{}');
  const medicinesList = parsed.medicines || [];

  const extractedMedicines: ScannedMedicineMatch[] = medicinesList.map((m: any) => {
    const { matchedMedicine, confidence, alternatives } = matchPrescriptionWithInventory(
      m.detectedName || m.extractedText || '',
      inventory
    );
    const isAvailable = Boolean(matchedMedicine && matchedMedicine.totalStock > 0);

    return {
      extractedText: m.extractedText || m.detectedName || 'Prescription item',
      detectedName: m.detectedName || m.extractedText || 'Unknown formulation',
      dosage: m.dosage || 'As prescribed',
      frequency: m.frequency || 'As directed',
      duration: m.duration || 'As prescribed',
      matchedMedicine,
      matchConfidence: confidence,
      isAvailable,
      availableStock: matchedMedicine ? matchedMedicine.totalStock : 0,
      suggestedAlternatives: alternatives,
      selectedForCart: isAvailable
    };
  });

  return {
    patientName: parsed.patientName || 'Not detected in prescription',
    prescriptionDate: parsed.prescriptionDate || new Date().toISOString().split('T')[0],
    rawText: rawText,
    extractedMedicines,
    reviewStatus: 'PENDING_REVIEW'
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
}
