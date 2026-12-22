import type { ResidenceFormData } from "@/lib/domain/residence-schema";

/**
 * Heuristic parser for Indian identity cards, utility bills, and rent agreements.
 * Extracts only masked last-4 digits for Aadhaar-like sequences to avoid retaining full IDs.
 */
export function parseDocumentText(rawText: string): Partial<ResidenceFormData> {
  const fields: Partial<ResidenceFormData> = {};
  const text = rawText.replace(/\r/g, "");

  // Full name
  const nameMatch = text.match(/(?:consumer\s+name|tenant\s+name|applicant\s+name|name)\s*[:\-]\s*([A-Za-z][A-Za-z\s.]{2,48})/i);
  if (nameMatch?.[1]) {
    fields.fullName = nameMatch[1].trim().split("\n")[0].trim();
  }

  // Guardian name
  const guardianMatch = text.match(/(?:s\/o|d\/o|c\/o|father|guardian|mother)\s*[:\-]?\s*([A-Za-z][A-Za-z\s.]{2,48})/i);
  if (guardianMatch?.[1]) {
    fields.guardianName = guardianMatch[1].trim().split("\n")[0].trim();
  }

  // Date of birth (DD/MM/YYYY or YYYY-MM-DD)
  const dobDmy = text.match(/(?:dob|date\s+of\s+birth|birth)\s*[:\-]?\s*(\d{2})[\/\-](\d{2})[\/\-](\d{4})/i);
  if (dobDmy) {
    fields.dateOfBirth = `${dobDmy[3]}-${dobDmy[2]}-${dobDmy[1]}`;
  } else {
    const dobIso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
    if (dobIso) fields.dateOfBirth = dobIso[0];
  }

  // Gender
  if (/\bgender\s*[:\-]?\s*female\b/i.test(text) || /\bfemale\b/i.test(text)) {
    fields.gender = "female";
  } else if (/\bgender\s*[:\-]?\s*male\b/i.test(text)) {
    fields.gender = "male";
  }

  // Masked Aadhaar last 4 digits (never keep full 12-digit number)
  const uidMasked = text.match(/(?:xxxx|[\*]{4})\s*(?:xxxx|[\*]{4})\s*(\d{4})/i);
  const uidFull = text.match(/\b\d{4}\s?\d{4}\s?(\d{4})\b/);
  if (uidMasked?.[1]) {
    fields.aadhaarLast4 = uidMasked[1];
  } else if (uidFull?.[1]) {
    fields.aadhaarLast4 = uidFull[1];
  }

  // PIN code (6 digits)
  const pinMatch = text.match(/(?:pin(?:\s*code)?|postal)\s*[:\-]?\s*([1-9]\d{5})\b/i) || text.match(/\b([1-9]\d{5})\b/);
  if (pinMatch?.[1]) {
    fields.pinCode = pinMatch[1];
  }

  // Mobile
  const mobileMatch = text.match(/\b([6-9]\d{9})\b/);
  if (mobileMatch?.[1]) {
    fields.mobile = mobileMatch[1];
  }

  // Address
  const addrMatch = text.match(/(?:billing\s+address|premises|address)\s*[:\-]\s*([^\n]{6,120})/i);
  if (addrMatch?.[1]) {
    fields.streetAddress = addrMatch[1].trim();
  }

  // District
  const districtMatch = text.match(/district\s*[:\-]\s*([A-Za-z\s]{2,40})/i);
  if (districtMatch?.[1]) {
    fields.district = districtMatch[1].trim().split("\n")[0].trim();
  }

  // Tehsil / Ward
  const tehsilMatch = text.match(/(?:tehsil|taluka|ward\s*\/\s*tehsil|ward)\s*[:\-]\s*([A-Za-z0-9\/\s\-]{2,40})/i);
  if (tehsilMatch?.[1]) {
    fields.tehsil = tehsilMatch[1].trim().split("\n")[0].trim();
  }

  // State
  const stateMatch = text.match(/state\s*[:\-]\s*([A-Za-z\s]{2,40})/i);
  if (stateMatch?.[1]) {
    fields.state = stateMatch[1].trim().split("\n")[0].trim();
  }

  // Stay duration
  const yearsMatch = text.match(/(\d{1,2})\s*(?:years?|yrs?)\s*(?:continuous|tenancy|stay)?/i);
  if (yearsMatch?.[1]) {
    fields.yearsAtAddress = yearsMatch[1];
  }

  if (/lease|rent\s+agreement|tenant/i.test(text)) {
    fields.addressType = "rented";
  }

  return fields;
}
