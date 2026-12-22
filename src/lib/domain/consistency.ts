import {
  ALL_REQUIRED_FIELDS,
  fieldToStep,
  type FormWarning,
  type ResidenceFieldKey,
  type ResidenceFormData,
  type UploadedDocumentRecord,
} from "./residence-schema";

function normalize(value: string | undefined): string {
  return (value ?? "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

const PIN_PREFIX_STATE_MAP: Record<string, string[]> = {
  "70": ["west bengal"],
  "71": ["west bengal"],
  "72": ["west bengal"],
  "73": ["west bengal", "sikkim"],
  "74": ["west bengal", "andaman"],
  "11": ["delhi"],
  "40": ["maharashtra"],
  "41": ["maharashtra"],
  "56": ["karnataka"],
  "60": ["tamil nadu"],
  "50": ["telangana"],
  "22": ["uttar pradesh"],
  "30": ["rajasthan"],
  "38": ["gujarat"],
};

const FIELD_LABELS: Record<ResidenceFieldKey, { en: string; hi: string; bn: string }> = {
  fullName: { en: "Full Legal Name", hi: "पूरा कानूनी नाम", bn: "সম্পূর্ণ আইনি নাম" },
  guardianName: { en: "Guardian's Name", hi: "अभिभावक का नाम", bn: "অভিভাবকের নাম" },
  dateOfBirth: { en: "Date of Birth", hi: "जन्म तिथि", bn: "জন্ম তারিখ" },
  gender: { en: "Gender", hi: "लिंग", bn: "লিঙ্গ" },
  mobile: { en: "Mobile Number", hi: "मोबाइल नंबर", bn: "মোবাইল নম্বর" },
  email: { en: "Email Address", hi: "ईमेल पता", bn: "ইমেইল ঠিকানা" },
  aadhaarLast4: { en: "Aadhaar Last 4 Digits", hi: "आधार के अंतिम 4 अंक", bn: "আধারের শেষ ৪ সংখ্যা" },
  streetAddress: { en: "Street Address", hi: "घर और गली का पता", bn: "রাস্তার ঠিকানা" },
  district: { en: "District", hi: "ज़िला", bn: "জেলা" },
  tehsil: { en: "Tehsil / Ward", hi: "तहसील / वार्ड", bn: "তহসিল / ওয়ার্ড" },
  state: { en: "State", hi: "राज्य", bn: "রাজ্য" },
  pinCode: { en: "PIN Code", hi: "पिन कोड", bn: "পিন কোড" },
  yearsAtAddress: { en: "Years at Address", hi: "निवास वर्ष", bn: "বসবাসের বছর" },
  addressType: { en: "Occupancy Type", hi: "निवास का प्रकार", bn: "বসবাসের ধরন" },
  purpose: { en: "Purpose", hi: "उद्देश्य", bn: "উদ্দেশ্য" },
};

export function analyzeApplication(
  formData: Partial<ResidenceFormData>,
  documents: UploadedDocumentRecord[],
): FormWarning[] {
  const warnings: FormWarning[] = [];

  // 1. Missing required fields
  for (const field of ALL_REQUIRED_FIELDS) {
    const val = formData[field];
    if (!val || String(val).trim().length === 0) {
      const label = FIELD_LABELS[field];
      warnings.push({
        id: `missing-${field}`,
        severity: "error",
        kind: "missing",
        field,
        step: fieldToStep(field),
        title: {
          en: `Missing ${label.en}`,
          hi: `${label.hi} अधूरा है`,
          bn: `${label.bn} দেওয়া হয়নি`,
        },
        detail: {
          en: `Please fill in ${label.en} (or tell Rohan) before confirming.`,
          hi: `पुष्टि से पहले कृपया ${label.hi} भरें या रोहन को बताएं।`,
          bn: `নিশ্চিত করার আগে অনুগ্রহ করে ${label.bn} পূরণ করুন বা রোহানকে বলুন।`,
        },
      });
    }
  }

  // 2. Field format validation
  if (formData.mobile && !/^[6-9]\d{9}$/.test(formData.mobile.trim())) {
    warnings.push({
      id: "invalid-mobile",
      severity: "error",
      kind: "invalid",
      field: "mobile",
      step: 0,
      title: {
        en: "Mobile number looks invalid",
        hi: "मोबाइल नंबर सही नहीं लग रहा",
        bn: "মোবাইল নম্বরটি সঠিক নয়",
      },
      detail: {
        en: "Enter a 10-digit Indian mobile number starting with 6–9 (no +91).",
        hi: "6–9 से शुरू होने वाला 10 अंकों का भारतीय मोबाइल नंबर दर्ज करें।",
        bn: "6–9 দিয়ে শুরু হওয়া ১০ সংখ্যার মোবাইল নম্বর দিন।",
      },
    });
  }

  if (formData.pinCode && !/^\d{6}$/.test(formData.pinCode.trim())) {
    warnings.push({
      id: "invalid-pin",
      severity: "error",
      kind: "invalid",
      field: "pinCode",
      step: 1,
      title: {
        en: "PIN code must be 6 digits",
        hi: "पिन कोड 6 अंकों का होना चाहिए",
        bn: "পিন কোড ৬ সংখ্যার হতে হবে",
      },
      detail: {
        en: `You entered "${formData.pinCode}". Please check the 6-digit postal code.`,
        hi: `आपने "${formData.pinCode}" दर्ज किया है। कृपया 6 अंकों का डाक कोड जांचें।`,
        bn: `আপনি "${formData.pinCode}" লিখেছেন। অনুগ্রহ করে ৬ সংখ্যার কোড যাচাই করুন।`,
      },
    });
  }

  if (formData.aadhaarLast4 && !/^\d{4}$/.test(formData.aadhaarLast4.trim())) {
    warnings.push({
      id: "invalid-aadhaar-last4",
      severity: "error",
      kind: "invalid",
      field: "aadhaarLast4",
      step: 0,
      title: {
        en: "Enter only the last 4 digits",
        hi: "केवल अंतिम 4 अंक दर्ज करें",
        bn: "শুধু শেষ ৪ সংখ্যা লিখুন",
      },
      detail: {
        en: "For safety, never enter your full 12-digit Aadhaar number in this demo.",
        hi: "सुरक्षा के लिए पूरा आधार नंबर न लिखें — केवल अंतिम 4 अंक लिखें।",
        bn: "নিরাপত্তার জন্য পুরো আধার নম্বর নয় — শুধু শেষ ৪ সংখ্যা দিন।",
      },
    });
  }

  // 3. Cross-field PIN vs State check
  if (formData.pinCode && /^\d{6}$/.test(formData.pinCode.trim()) && formData.state) {
    const prefix = formData.pinCode.trim().slice(0, 2);
    const expectedStates = PIN_PREFIX_STATE_MAP[prefix];
    const enteredState = formData.state.trim().toLowerCase();
    if (expectedStates && !expectedStates.some((s) => enteredState.includes(s))) {
      warnings.push({
        id: "mismatch-pin-state",
        severity: "warning",
        kind: "mismatch",
        field: "pinCode",
        step: 1,
        title: {
          en: "PIN code may not match your State",
          hi: "पिन कोड आपके राज्य से मेल नहीं खाता",
          bn: "পিন কোডটি আপনার রাজ্যের সাথে মিলছে না",
        },
        detail: {
          en: `PIN ${formData.pinCode} typically belongs to ${expectedStates[0].toUpperCase()}, but State is "${formData.state}".`,
          hi: `पिन ${formData.pinCode} आमतौर पर ${expectedStates[0].toUpperCase()} का है, जबकि राज्य "${formData.state}" है।`,
          bn: `পিন ${formData.pinCode} সাধারণত ${expectedStates[0].toUpperCase()}-এর, কিন্তু রাজ্য "${formData.state}" লেখা আছে।`,
        },
      });
    }
  }

  // 4. Stay duration eligibility check
  if (formData.yearsAtAddress) {
    const yrs = Number(formData.yearsAtAddress);
    if (!Number.isNaN(yrs) && yrs < 5) {
      warnings.push({
        id: "eligibility-years",
        severity: "warning",
        kind: "eligibility",
        field: "yearsAtAddress",
        step: 1,
        title: {
          en: "Stay duration under 5 years",
          hi: "निवास अवधि 5 वर्ष से कम है",
          bn: "বসবাসের সময়কাল ৫ বছরের কম",
        },
        detail: {
          en: "Many states require 5+ continuous years for a permanent domicile certificate. Check if you qualify under a temporary or education exception.",
          hi: "कई राज्य स्थायी निवास प्रमाणपत्र के लिए 5 या अधिक वर्षों का निवास मांगते हैं। शिक्षा/किराया नियम जांचें।",
          bn: "অনেক রাজ্যে স্থায়ী শংসাপত্রের জন্য ৫ বছর বা তার বেশি থাকার প্রমাণ লাগে।",
        },
      });
    }
  }

  // 5. Missing supporting documents
  if (documents.length === 0) {
    warnings.push({
      id: "doc-missing-any",
      severity: "warning",
      kind: "document",
      step: 2,
      title: {
        en: "No supporting document uploaded",
        hi: "कोई सहायक दस्तावेज़ अपलोड नहीं हुआ",
        bn: "কোনো সহায়ক নথি আপলোড করা হয়নি",
      },
      detail: {
        en: "Upload an ID or address proof (or try a 1-click sample document) so Unwritten can verify your details.",
        hi: "सत्यापन के लिए कोई पहचान या पता प्रमाण अपलोड करें (या 1-क्लिक नमूना आज़माएं)।",
        bn: "যাচাইয়ের জন্য পরিচয় বা ঠিকানার প্রমাণ আপলোড করুন (অথবা ১-ক্লিক নমুনা ব্যবহার করুন)।",
      },
    });
  } else if (
    formData.addressType === "rented" &&
    !documents.some((d) => d.docType === "rent_agreement")
  ) {
    warnings.push({
      id: "doc-rent-recommended",
      severity: "info",
      kind: "document",
      step: 2,
      title: {
        en: "Rent agreement recommended for rented homes",
        hi: "किराए के घर के लिए किरायानामा उपयोगी है",
        bn: "ভাড়া বাড়ির জন্য ভাড়ার চুক্তি প্রস্তাবিত",
      },
      detail: {
        en: "Since you marked Occupancy as Rented, officers typically ask for a rent agreement or landlord NOC alongside your ID.",
        hi: "चूंकि आपने निवास 'किराए का घर' चुना है, अधिकारी आमतौर पर किरायानामा मांगते हैं।",
        bn: "যেহেতু আপনি ভাড়া বাড়ি নির্বাচন করেছেন, তাই ভাড়ার চুক্তিপত্র সাথে রাখা ভালো।",
      },
    });
  }

  // 6. OCR vs Form cross-document inconsistency checks!
  for (const doc of documents) {
    const ext = doc.extractedFields;

    if (ext.fullName && formData.fullName && normalize(ext.fullName) !== normalize(formData.fullName)) {
      warnings.push({
        id: `ocr-mismatch-name-${doc.id}`,
        severity: "warning",
        kind: "mismatch",
        field: "fullName",
        step: 0,
        title: {
          en: `Name mismatch with ${doc.fileName}`,
          hi: `${doc.fileName} से नाम अलग है`,
          bn: `${doc.fileName}-এর নামের সাথে অমিল`,
        },
        detail: {
          en: `Form says "${formData.fullName}", but the document shows "${ext.fullName}". Even small spelling differences can cause rejection.`,
          hi: `फ़ॉर्म में "${formData.fullName}" है, लेकिन दस्तावेज़ में "${ext.fullName}" लिखा है। छोटी सी वर्तनी की गलती से आवेदन रुक सकता है।`,
          bn: `ফর্মে "${formData.fullName}", কিন্তু নথিতে "${ext.fullName}" রয়েছে। বানানের অমিলের কারণে আবেদন আটকে যেতে পারে।`,
        },
      });
    }

    if (ext.pinCode && formData.pinCode && ext.pinCode.trim() !== formData.pinCode.trim()) {
      warnings.push({
        id: `ocr-mismatch-pin-${doc.id}`,
        severity: "warning",
        kind: "mismatch",
        field: "pinCode",
        step: 1,
        title: {
          en: `PIN mismatch with ${doc.fileName}`,
          hi: `${doc.fileName} से पिन कोड अलग है`,
          bn: `${doc.fileName}-এর পিন কোডে অমিল`,
        },
        detail: {
          en: `Form PIN is ${formData.pinCode}, while ${doc.fileName} shows ${ext.pinCode}. Please confirm which address is current.`,
          hi: `फ़ॉर्म में पिन ${formData.pinCode} है, जबकि ${doc.fileName} में ${ext.pinCode} है। कृपया वर्तमान पता पुष्टि करें।`,
          bn: `ফর্মে পিন ${formData.pinCode}, কিন্তু ${doc.fileName}-এ ${ext.pinCode} আছে। বর্তমান ঠিকানা নিশ্চিত করুন।`,
        },
      });
    }

    if (
      ext.district &&
      formData.district &&
      normalize(ext.district) !== normalize(formData.district)
    ) {
      warnings.push({
        id: `ocr-mismatch-district-${doc.id}`,
        severity: "warning",
        kind: "mismatch",
        field: "district",
        step: 1,
        title: {
          en: `District mismatch with ${doc.fileName}`,
          hi: `${doc.fileName} से ज़िला अलग है`,
          bn: `${doc.fileName}-এর জেলার সাথে অমিল`,
        },
        detail: {
          en: `Form District is "${formData.district}", while the document lists "${ext.district}".`,
          hi: `फ़ॉर्म में ज़िला "${formData.district}" है, जबकि दस्तावेज़ में "${ext.district}" है।`,
          bn: `ফর্মে জেলা "${formData.district}", কিন্তু নথিতে "${ext.district}" লেখা আছে।`,
        },
      });
    }

    if (
      ext.aadhaarLast4 &&
      formData.aadhaarLast4 &&
      ext.aadhaarLast4.trim() !== formData.aadhaarLast4.trim()
    ) {
      warnings.push({
        id: `ocr-mismatch-uid-${doc.id}`,
        severity: "warning",
        kind: "mismatch",
        field: "aadhaarLast4",
        step: 0,
        title: {
          en: `ID digits mismatch with ${doc.fileName}`,
          hi: `${doc.fileName} से आधार अंतिम अंक अलग हैं`,
          bn: `${doc.fileName}-এর আইডি সংখ্যায় অমিল`,
        },
        detail: {
          en: `Form lists ending ${formData.aadhaarLast4}, but the document shows ${ext.aadhaarLast4}.`,
          hi: `फ़ॉर्म में अंतिम अंक ${formData.aadhaarLast4} हैं, पर दस्तावेज़ में ${ext.aadhaarLast4} हैं।`,
          bn: `ফর্মে শেষ ৪ সংখ্যা ${formData.aadhaarLast4}, কিন্তু নথিতে ${ext.aadhaarLast4}।`,
        },
      });
    }
  }

  return warnings;
}
