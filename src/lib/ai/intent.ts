import type { ResidenceFieldKey, ResidenceFormData } from "@/lib/domain/residence-schema";
import type { LocaleCode } from "@/lib/i18n/types";
import type { IntentType } from "./types";

/** Detects explicit language switches or Devanagari/Bengali scripts */
export function detectScriptLocale(text: string): LocaleCode | null {
  if (/[\u0980-\u09FF]/.test(text)) return "bn";
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  const lower = text.toLowerCase();
  if (/\b(switch to hindi|speak hindi|in hindi|hindi please)\b/.test(lower)) return "hi";
  if (/\b(switch to bengali|speak bengali|in bengali|bangla please|in bangla)\b/.test(lower)) return "bn";
  if (/\b(switch to english|speak english|in english|english please)\b/.test(lower)) return "en";
  return null;
}

export function detectIntent(text: string): IntentType {
  const lower = text.toLowerCase().trim();

  if (
    /\b(demo profile|fill demo|sample data|auto ?fill demo|use demo)\b/.test(lower) ||
    /डेमो डेटा|डेमो प्रोफ़ाइल|ডেমো তথ্য|ডেমো প্রোফাইল/.test(text)
  ) {
    return "load_demo_profile";
  }

  if (
    /\b(residence|domicile|resident)\s*(certificate|proof|form)?\b/.test(lower) ||
    /निवास प्रमाणपत्र|निवास|अधिवास|ডোমিসাইল|আবাসিক|রেসিডেন্স/.test(text)
  ) {
    return "start_residence_certificate";
  }

  if (
    /\b(what does|what is|meaning of|explain|define)\b/.test(lower) ||
    /मतलब|अर्थ क्या|समझा|মানে কী|অর্থ কী|বোঝা/.test(text)
  ) {
    return "explain_term";
  }

  if (
    /\b(check|warning|problem|mistake|error|mismatch|missing|validate)\b/.test(lower) ||
    /जांच|समस्या|गलती|त्रुटि|সমস্যা|ভুল|যাচাই/.test(text)
  ) {
    return "check_warnings";
  }

  if (
    /\b(upload|document|ocr|scan|aadhaar card|electricity bill|rent agreement|proof)\b/.test(lower) ||
    /दस्तावेज़|अपलोड|स्कैन|নথি|আপলোড|ডকুমেন্ট/.test(text)
  ) {
    return "go_to_documents";
  }

  if (
    /\b(review|summary|submit|finish|confirm)\b/.test(lower) ||
    /समीक्षा|जमा|पुष्टि|পর্যালোচনা|নিশ্চিত/.test(text)
  ) {
    return "go_to_review";
  }

  if (/\b(switch to|speak in|in hindi|in bengali|in bangla|in english)\b/.test(lower)) {
    return "switch_language";
  }

  if (/^(hi|hello|hey|namaste|nomoshkar)\b/.test(lower) || /^(नमस्ते|হ্যালো|নমস্কার)/.test(text)) {
    return "greeting";
  }

  if (/\b(help|how does this work|what can you do)\b/.test(lower) || /मदद|সাহায্য/.test(text)) {
    return "help";
  }

  return "provide_field_value";
}

export function detectTermToExplain(text: string): ResidenceFieldKey | null {
  const lower = text.toLowerCase();
  if (/tehsil|taluka|ward|block|তহসিল|তালুকা|तहसील|तालुका/.test(lower)) return "tehsil";
  if (/domicile|ordinarily resident|years|अधिवास|साधारण निवासी|অধিবাস|সাধারণ বাসিন্দা/.test(lower))
    return "yearsAtAddress";
  if (/aadhaar|uid|masked|आधार|আধার/.test(lower)) return "aadhaarLast4";
  if (/guardian|s\/o|d\/o|c\/o|अभिभावक|অভিভাবক/.test(lower)) return "guardianName";
  if (/pin|postal|पिन|পিন/.test(lower)) return "pinCode";
  if (/tenure|occupancy|rented|owned|निवास का प्रकार|বসবাসের ধরন/.test(lower)) return "addressType";
  if (/district|ज़िला|জেলা/.test(lower)) return "district";
  if (/purpose|उद्देश्य|উদ্দেশ্য/.test(lower)) return "purpose";
  return null;
}

/**
 * Extracts structured form values from natural-language user replies
 * (works across full sentences AND short direct answers to the active prompt).
 */
export function extractEntities(
  text: string,
  activeField?: ResidenceFieldKey | null,
): Partial<ResidenceFormData> {
  const patch: Partial<ResidenceFormData> = {};
  const trimmed = text.trim();
  const lower = trimmed.toLowerCase();

  // Explicit labeled/sentence patterns
  const nameMatch = trimmed.match(/(?:my name is|i am|full name is|name[:\s]+)\s*([A-Za-z][A-Za-z\s.]{2,42})/i);
  if (nameMatch?.[1]) {
    patch.fullName = cleanTrailingClauses(nameMatch[1]);
  }

  const guardianMatch = trimmed.match(
    /(?:father(?:'s)? name is|mother(?:'s)? name is|guardian(?:'s)? name is|daughter of|son of|c\/o|s\/o|d\/o)\s*[:\-]?\s*([A-Za-z][A-Za-z\s.]{2,42})/i,
  );
  if (guardianMatch?.[1]) {
    patch.guardianName = cleanTrailingClauses(guardianMatch[1]);
  }

  const emailMatch = trimmed.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
  if (emailMatch?.[0]) {
    patch.email = emailMatch[0];
  }

  const mobileMatch = trimmed.match(/(?:\+91[\s\-]?)?\b([6-9]\d{9})\b/);
  if (mobileMatch?.[1]) {
    patch.mobile = mobileMatch[1];
  }

  const pinMatch = trimmed.match(/(?:pin(?:\s*code)?|postal)\s*(?:is|:)?\s*([1-9]\d{5})\b/i);
  if (pinMatch?.[1]) {
    patch.pinCode = pinMatch[1];
  }

  const dobIso = trimmed.match(/\b(19\d{2}|20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/);
  const dobDmy = trimmed.match(/\b(0?[1-9]|[12]\d|3[01])[\/\-](0?[1-9]|1[0-2])[\/\-](19\d{2}|20\d{2})\b/);
  if (dobIso) {
    patch.dateOfBirth = dobIso[0];
  } else if (dobDmy) {
    const dd = dobDmy[1].padStart(2, "0");
    const mm = dobDmy[2].padStart(2, "0");
    patch.dateOfBirth = `${dobDmy[3]}-${mm}-${dd}`;
  }

  const last4Match = trimmed.match(/(?:last\s*(?:4|four)\s*(?:digits)?|aadhaar|uid)\s*(?:is|are|:)?\s*(\d{4})\b/i);
  if (last4Match?.[1]) {
    patch.aadhaarLast4 = last4Match[1];
  }

  const yearsMatch = trimmed.match(/\b(\d{1,2})\s*(?:years?|yrs?|साल|वर्ष|বছর)\b/i);
  if (yearsMatch?.[1]) {
    patch.yearsAtAddress = yearsMatch[1];
  }

  const districtMatch = trimmed.match(/district\s*(?:is|:)?\s*([A-Za-z][A-Za-z\s]{1,30})/i);
  if (districtMatch?.[1]) {
    patch.district = cleanTrailingClauses(districtMatch[1]);
  }

  const stateMatch = trimmed.match(/\bstate\s*(?:is|:)?\s*([A-Za-z][A-Za-z\s]{1,30})/i);
  if (stateMatch?.[1]) {
    patch.state = cleanTrailingClauses(stateMatch[1]);
  }

  const tehsilMatch = trimmed.match(/(?:tehsil|ward|taluka|block)\s*(?:is|:)?\s*([A-Za-z0-9\/\s\-]{2,32})/i);
  if (tehsilMatch?.[1]) {
    patch.tehsil = cleanTrailingClauses(tehsilMatch[1]);
  }

  const addrMatch = trimmed.match(/(?:i live at|address is|street is)\s*([^.]{6,100})/i);
  if (addrMatch?.[1]) {
    patch.streetAddress = addrMatch[1].trim();
  }

  if (/\b(rented|rent|tenant|leased|किराया|किराए|ভাড়া)\b/.test(lower)) {
    patch.addressType = "rented";
  } else if (/\b(owned|own house|family owned|अपना|নিজস্ব)\b/.test(lower)) {
    patch.addressType = "owned";
  } else if (/\b(ancestral|पैतृक|পৈতৃক)\b/.test(lower)) {
    patch.addressType = "ancestral";
  }

  if (/\b(scholarship|छात्रवृत्ति|বৃত্তি)\b/.test(lower)) {
    patch.purpose = "scholarship";
  } else if (/\b(college|admission|education|study|university|पढ़ाई|প্রবেশ|ভর্তি)\b/.test(lower)) {
    patch.purpose = "education";
  } else if (/\b(job|employment|government job|नौकरी|চাকরি)\b/.test(lower)) {
    patch.purpose = "employment";
  } else if (/\b(housing|welfare|scheme|आवास|কল্যাণ)\b/.test(lower)) {
    patch.purpose = "housing";
  }

  if (/\b(female|woman|girl|महिला|মহিলা)\b/.test(lower)) {
    patch.gender = "female";
  } else if (/\b(male|man|boy|पुरुष|পুরুষ)\b/.test(lower)) {
    patch.gender = "male";
  }

  // Direct short reply mapping when answering Rohan's current question
  if (activeField && Object.keys(patch).length === 0 && trimmed.length > 0 && trimmed.length < 96) {
    if (activeField === "fullName") patch.fullName = trimmed;
    else if (activeField === "guardianName") patch.guardianName = trimmed;
    else if (activeField === "dateOfBirth" && dobIso) patch.dateOfBirth = dobIso[0];
    else if (activeField === "aadhaarLast4" && /^\d{4}$/.test(trimmed)) patch.aadhaarLast4 = trimmed;
    else if (activeField === "pinCode" && /^\d{6}$/.test(trimmed)) patch.pinCode = trimmed;
    else if (activeField === "mobile" && /^[6-9]\d{9}$/.test(trimmed)) patch.mobile = trimmed;
    else if (activeField === "yearsAtAddress" && /^\d{1,2}$/.test(trimmed)) patch.yearsAtAddress = trimmed;
    else if (activeField === "streetAddress" && trimmed.length >= 6) patch.streetAddress = trimmed;
    else if (activeField === "district") patch.district = trimmed;
    else if (activeField === "tehsil") patch.tehsil = trimmed;
    else if (activeField === "state") patch.state = trimmed;
    else if (activeField === "email" && trimmed.includes("@")) patch.email = trimmed;
  }

  return patch;
}

function cleanTrailingClauses(raw: string): string {
  return raw
    .replace(/\b(and|my|living|from|at|in|with|pin|mobile|phone|district|state)\b.*$/i, "")
    .trim()
    .replace(/[.,;]+$/, "");
}
