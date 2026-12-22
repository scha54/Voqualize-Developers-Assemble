import type { ResidenceFormData } from "./residence-schema";

export interface SampleDocumentDefinition {
  id: string;
  docType: "identity_card" | "utility_bill" | "rent_agreement";
  fileName: string;
  badge: string;
  label: string;
  description: string;
  rawText: string;
  extractedFields: Partial<ResidenceFormData>;
  confidence: number;
  highlightVariant: "match" | "mismatch" | "supplemental";
}

/**
 * Three realistic fictional Indian documents for zero-friction hackathon demos.
 * All names, numbers, and addresses are synthetic demonstration data.
 */
export const SAMPLE_DOCUMENTS: SampleDocumentDefinition[] = [
  {
    id: "sample-aadhaar-match",
    docType: "identity_card",
    fileName: "sample-id-card-ananya-das.png",
    badge: "Matches Demo Profile",
    label: "Sample Identity & Address Card",
    description: "Fictional Aadhaar-style card for Ananya Das (Kolkata, 700019). Clean extraction.",
    rawText: [
      "SAMPLE CITIZEN IDENTITY CARD (DEMONSTRATION ONLY)",
      "Name: Ananya Das",
      "D/O: Subrata Das",
      "DOB: 14/08/2002",
      "Gender: Female",
      "UID: XXXX XXXX 4821",
      "Address: 14B, Rashbehari Avenue, Ballygunge",
      "District: Kolkata",
      "State: West Bengal",
      "PIN: 700019",
    ].join("\n"),
    extractedFields: {
      fullName: "Ananya Das",
      guardianName: "Subrata Das",
      dateOfBirth: "2002-08-14",
      gender: "female",
      aadhaarLast4: "4821",
      streetAddress: "14B, Rashbehari Avenue, Ballygunge",
      district: "Kolkata",
      state: "West Bengal",
      pinCode: "700019",
    },
    confidence: 0.96,
    highlightVariant: "match",
  },
  {
    id: "sample-bill-mismatch",
    docType: "utility_bill",
    fileName: "sample-electric-bill-mismatch.png",
    badge: "Triggers Mismatch Alert",
    label: "Sample Electricity Bill (Old Address)",
    description: "Shows 'Ananya Dass' & old Howrah PIN 711101 to demonstrate contradiction detection.",
    rawText: [
      "SAMPLE POWER SUPPLY CORPORATION (DEMONSTRATION ONLY)",
      "Consumer Name: Ananya Dass",
      "Billing Address: 42, GT Road, Shibpur",
      "District: Howrah",
      "State: West Bengal",
      "PIN: 711101",
      "Bill Month: November 2026",
      "Status: Paid",
    ].join("\n"),
    extractedFields: {
      fullName: "Ananya Dass",
      streetAddress: "42, GT Road, Shibpur",
      district: "Howrah",
      state: "West Bengal",
      pinCode: "711101",
    },
    confidence: 0.92,
    highlightVariant: "mismatch",
  },
  {
    id: "sample-rent-agreement",
    docType: "rent_agreement",
    fileName: "sample-rent-agreement-ballygunge.png",
    badge: "Rented Home Proof",
    label: "Sample Rent Agreement",
    description: "Confirms continuous residential tenancy in Ballygunge, Kolkata (700019).",
    rawText: [
      "SAMPLE RESIDENTIAL LEASE AGREEMENT (DEMONSTRATION ONLY)",
      "Tenant Name: Ananya Das",
      "Guardian: Subrata Das",
      "Premises: 14B, Rashbehari Avenue, Ballygunge",
      "Ward / Tehsil: Alipore / Ward 68",
      "District: Kolkata",
      "State: West Bengal",
      "PIN: 700019",
      "Duration: 7 Years Continuous Tenancy",
    ].join("\n"),
    extractedFields: {
      fullName: "Ananya Das",
      guardianName: "Subrata Das",
      streetAddress: "14B, Rashbehari Avenue, Ballygunge",
      tehsil: "Alipore / Ward 68",
      district: "Kolkata",
      state: "West Bengal",
      pinCode: "700019",
      yearsAtAddress: "7",
      addressType: "rented",
    },
    confidence: 0.94,
    highlightVariant: "supplemental",
  },
];

export function renderSampleDocumentDataUrl(doc: SampleDocumentDefinition): string {
  const accent =
    doc.highlightVariant === "mismatch"
      ? "#B45309"
      : doc.highlightVariant === "match"
        ? "#2D6A4F"
        : "#C86432";

  const lines = doc.rawText
    .split("\n")
    .slice(1)
    .map(
      (line, idx) =>
        `<text x="28" y="${96 + idx * 24}" font-family="sans-serif" font-size="13" fill="#172B2A">${escapeXml(line)}</text>`,
    )
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="320" viewBox="0 0 520 320">
    <rect width="520" height="320" rx="14" fill="#FFFDF9" stroke="${accent}" stroke-width="2"/>
    <rect x="0" y="0" width="520" height="58" rx="14" fill="${accent}" fill-opacity="0.12"/>
    <text x="28" y="34" font-family="sans-serif" font-size="15" font-weight="700" fill="${accent}">${escapeXml(doc.label)}</text>
    <text x="28" y="51" font-family="sans-serif" font-size="10" fill="#5A6B69">SYNTHETIC DEMO DOCUMENT — NOT A GOVERNMENT RECORD</text>
    ${lines}
    <rect x="348" y="254" width="144" height="36" rx="8" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-dasharray="4 3"/>
    <text x="420" y="276" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="600" fill="${accent}">DEMO SAMPLE ONLY</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeXml(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
