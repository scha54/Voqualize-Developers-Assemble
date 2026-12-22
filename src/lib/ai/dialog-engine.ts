import { analyzeApplication } from "@/lib/domain/consistency";
import {
  ALL_REQUIRED_FIELDS,
  DEMO_PROFILE,
  fieldToStep,
  type ResidenceFieldKey,
  type ResidenceFormData,
} from "@/lib/domain/residence-schema";
import { getDictionary, type LocaleCode } from "@/lib/i18n";
import { detectIntent, detectScriptLocale, detectTermToExplain, extractEntities } from "./intent";
import type { AgentTurnRequest, AgentTurnResponse } from "./types";

const QUESTION_BANK: Record<LocaleCode, Record<ResidenceFieldKey, string>> = {
  en: {
    fullName: "What is your full legal name exactly as it appears on your ID card?",
    guardianName: "What is your father's, mother's, or legal guardian's full name?",
    dateOfBirth: "What is your date of birth? (e.g., 2002-08-14 or 14/08/2002)",
    gender: "What gender is listed on your ID proof? (Female, Male, Non-binary, or Prefer not to say)",
    mobile: "What 10-digit mobile number should we record for updates?",
    email: "Do you want to add an email address? (Optional)",
    aadhaarLast4: "For privacy, tell me only the last 4 digits of your Aadhaar card — never the full number.",
    streetAddress: "Now let's fill your address. What is your house/flat number, street, and locality?",
    district: "Which district do you live in?",
    tehsil: "What is your Tehsil, Block, or Municipal Ward? (That's the smaller administrative zone inside your district.)",
    state: "Which State or Union Territory are you applying in?",
    pinCode: "What is your 6-digit PIN code?",
    yearsAtAddress: "How many continuous years have you lived at this address? (Many states expect 5+ years.)",
    addressType: "Is this home owned, rented, or ancestral?",
    purpose: "Finally, why do you need the residence certificate — education, scholarship, job, or housing?",
  },
  hi: {
    fullName: "आपका पूरा कानूनी नाम क्या है, बिल्कुल वैसा जैसा आपके पहचान पत्र पर लिखा है?",
    guardianName: "आपके पिता, माता या अभिभावक का पूरा नाम क्या है?",
    dateOfBirth: "आपकी जन्म तिथि क्या है? (जैसे: 2002-08-14 या 14/08/2002)",
    gender: "आपके पहचान पत्र पर कौन सा लिंग दर्ज है? (महिला, पुरुष या अन्य)",
    mobile: "अपडेट के लिए आपका 10 अंकों का मोबाइल नंबर क्या है?",
    email: "क्या आप ईमेल पता जोड़ना चाहते हैं? (वैकल्पिक)",
    aadhaarLast4: "सुरक्षा के लिए कृपया अपने आधार के केवल अंतिम 4 अंक बताएं — पूरा नंबर नहीं।",
    streetAddress: "अब आपका पता भरते हैं। मकान संख्या, गली और क्षेत्र का नाम क्या है?",
    district: "आप किस ज़िले में रहते हैं?",
    tehsil: "आपकी तहसील, ब्लॉक या वार्ड क्या है? (यह ज़िले के अंदर का स्थानीय क्षेत्र होता है।)",
    state: "आप किस राज्य के लिए आवेदन कर रहे हैं?",
    pinCode: "आपका 6 अंकों का पिन कोड क्या है?",
    yearsAtAddress: "आप कितने वर्षों से लगातार इस पते पर रह रहे हैं? (अधिकतर राज्यों में 5+ वर्ष देखे जाते हैं।)",
    addressType: "क्या यह घर अपना है, किराए का है, या पैतृक है?",
    purpose: "आपको यह प्रमाणपत्र किस उद्देश्य के लिए चाहिए — शिक्षा, छात्रवृत्ति, नौकरी या आवास?",
  },
  bn: {
    fullName: "আপনার সম্পূর্ণ আইনি নাম কী — ঠিক যেমনটি আপনার পরিচয়পত্রে লেখা আছে?",
    guardianName: "আপনার পিতা, মাতা বা অভিভাবকের পুরো নাম কী?",
    dateOfBirth: "আপনার জন্ম তারিখ কী? (যেমন: 2002-08-14 বা 14/08/2002)",
    gender: "আপনার পরিচয়পত্রে কোন লিঙ্গ উল্লেখ আছে? (মহিলা, পুরুষ বা অন্যান্য)",
    mobile: "আপডেটের জন্য আপনার ১০ সংখ্যার মোবাইল নম্বর কী?",
    email: "ইমেইল ঠিকানা যোগ করতে চান কি? (ঐচ্ছিক)",
    aadhaarLast4: "নিরাপত্তার জন্য শুধু আপনার আধারের শেষ ৪ সংখ্যা বলুন — পুরো নম্বর নয়।",
    streetAddress: "এবার ঠিকানা পূরণ করি। বাড়ি/ফ্ল্যাট নং, রাস্তা ও এলাকার নাম কী?",
    district: "আপনি কোন জেলায় থাকেন?",
    tehsil: "আপনার তহসিল, ব্লক বা ওয়ার্ড কী? (জেলার ভেতরের স্থানীয় প্রশাসনিক এলাকা।)",
    state: "আপনি কোন রাজ্যের জন্য আবেদন করছেন?",
    pinCode: "আপনার ৬ সংখ্যার পিন কোড কত?",
    yearsAtAddress: "কত বছর ধরে একটানা এই ঠিকানায় থাকছেন? (অনেক রাজ্যে ৫+ বছর প্রত্যাশিত।)",
    addressType: "এই বাড়িটি কি নিজস্ব, ভাড়ার, নাকি পৈতৃক?",
    purpose: "কেন এই শংসাপত্রটি দরকার — শিক্ষা, বৃত্তি, চাকরি নাকি আবাসন?",
  },
};

function findNextMissingField(formData: Partial<ResidenceFormData>): ResidenceFieldKey | null {
  for (const field of ALL_REQUIRED_FIELDS) {
    const val = formData[field];
    if (!val || String(val).trim().length === 0) return field;
  }
  return null;
}

/**
 * Deterministic multilingual conversational engine.
 * Guarantees a complete, zero-key hackathon demonstration workflow while
 * sharing the exact `AgentTurnResponse` contract used by optional LLM providers
 * and the live Voqalize Stage brain.
 */
export function runDialogTurn(req: AgentTurnRequest): AgentTurnResponse {
  const detectedLocale = detectScriptLocale(req.message) ?? undefined;
  const locale = detectedLocale ?? req.locale;
  const dict = getDictionary(locale);
  const intent = detectIntent(req.message);

  // 1. One-click demo profile fill
  if (intent === "load_demo_profile") {
    const reply =
      locale === "hi"
        ? "मैंने अनन्या दास का नमूना प्रोफ़ाइल भर दिया है! अब ‘सहायक दस्तावेज़’ चरण पर जाकर सही ID कार्ड और पिनकोड-अंतर वाला बिजली बिल आज़माएं ताकि आप गलती पहचानने की सुविधा देख सकें।"
        : locale === "bn"
          ? "আমি অনন্যা দাসের ডেমো তথ্য বসিয়ে দিয়েছি! এবার ‘সহায়ক নথিপত্র’ ধাপে গিয়ে সঠিক কার্ড ও অমিলযুক্ত বিদ্যুৎ বিল পরীক্ষা করে দেখুন।"
          : "I've filled in the sample demo profile for Ananya Das across Identity and Address. Next, head to Supporting Documents and try both the matching ID card and the mismatched electricity bill to see Unwritten catch contradictions automatically.";
    return {
      reply,
      intent,
      detectedLocale,
      formPatch: { ...DEMO_PROFILE },
      spotlightField: "fullName",
      navigateStep: 2,
      nextQuestionField: null,
      suggestedPrompts:
        locale === "hi"
          ? ["मेरे फ़ॉर्म में समस्याएं जांचें", "समीक्षा पर चलें"]
          : locale === "bn"
            ? ["আমার ফর্মে কোনো সমস্যা আছে কি?", "পর্যালোচনায় যান"]
            : ["Check my form for problems", "Go to review"],
      via: "mock",
    };
  }

  // 2. Start / explain Residence Certificate workflow
  if (intent === "start_residence_certificate") {
    const nextField = findNextMissingField(req.formData) ?? "fullName";
    const q = QUESTION_BANK[locale][nextField];
    const intro =
      locale === "hi"
        ? `बिल्कुल! मैं निवास (अधिवास) प्रमाणपत्र के इस सिम्युलेटेड आवेदन में आपकी मदद करूँगा। यह प्रमाणित करता है कि आप अपने राज्य में लगातार रह रहे हैं। हम 4 सरल चरणों में चलेंगे: पहचान, पता और अवधि, दस्तावेज़ जांच (OCR), और अंतिम समीक्षा। याद रखें, यह एक सुरक्षित डेमो है — कोई डेटा सरकारी पोर्टल पर नहीं जाता।\n\nआइए शुरू करें: ${q}`
        : locale === "bn"
          ? `অবশ্যই! আমি আবাসিক (ডোমিসাইল) শংসাপত্রের এই সিমুলেটেড আবেদনে আপনাকে সাহায্য করব। এটি প্রমাণ করে যে আপনি আপনার রাজ্যে একটানা বসবাস করছেন। আমরা ৪টি সহজ ধাপে এগোব: পরিচয়, ঠিকানা ও সময়কাল, নথি যাচাই (OCR) এবং পর্যালোচনা। এটি একটি নিরাপদ ডেমো — কোনো তথ্য সরকারি দপ্তরে পাঠানো হয় না।\n\nচলুন শুরু করি: ${q}`
          : `Of course! I'll guide you through this simulated Residence (Domicile) Certificate application — a document that confirms you ordinarily live in your state. We'll walk through 4 calm steps: Identity, Address & Stay, Document OCR Check, and Final Review. Remember, this is a safe demonstration and won't submit anything to a government portal.\n\nLet's start with your first field: ${q}`;
    return {
      reply: intro,
      intent,
      detectedLocale,
      formPatch: {},
      spotlightField: nextField,
      navigateStep: fieldToStep(nextField),
      nextQuestionField: nextField,
      suggestedPrompts:
        locale === "hi"
          ? ["मेरा नाम अनन्या दास है", "अनन्या दास का डेमो डेटा भरें", "तहसील का मतलब क्या है?"]
          : locale === "bn"
            ? ["আমার নাম অনন্যা দাস", "অনন্যা দাসের ডেমো তথ্য পূরণ করুন", "তহসিল মানে কী?"]
            : ["My name is Ananya Das", "Use demo profile for Ananya Das", "What does Tehsil mean?"],
      via: "mock",
    };
  }

  // 3. Explain bureaucratic jargon in plain language
  if (intent === "explain_term") {
    const termField = detectTermToExplain(req.message) ?? req.activeQuestionField ?? "tehsil";
    const fieldInfo = dict.form.fields[termField];
    const reply =
      locale === "hi"
        ? `“${fieldInfo.label}” का आसान अर्थ: ${fieldInfo.plainExplanation} मैंने दाईं ओर यह खाना हाइलाइट कर दिया है।`
        : locale === "bn"
          ? `“${fieldInfo.label}”-এর সহজ অর্থ: ${fieldInfo.plainExplanation} আমি ডানদিকে ঘরটি হাইলাইট করে দিয়েছি।`
          : `Plain-language meaning of "${fieldInfo.label}": ${fieldInfo.plainExplanation} I've highlighted that field on the right for you.`;
    return {
      reply,
      intent,
      detectedLocale,
      formPatch: {},
      spotlightField: termField,
      navigateStep: fieldToStep(termField),
      nextQuestionField: termField,
      via: "mock",
    };
  }

  // 4. Consistency & missing info audit
  if (intent === "check_warnings") {
    const warnings = analyzeApplication(req.formData, req.documents);
    if (warnings.length === 0) {
      return {
        reply:
          locale === "hi"
            ? "बहुत बढ़िया! सभी अनिवार्य जानकारियाँ पूरी हैं और आपके दस्तावेज़ भी मेल खाते हैं। आप समीक्षा और पुष्टि के लिए आगे बढ़ सकते हैं।"
            : locale === "bn"
              ? "দারুণ! সব আবশ্যিক তথ্য সম্পূর্ণ এবং আপনার নথিগুলোও সামঞ্জস্যপূর্ণ। আপনি এখন পর্যালোচনা ও নিশ্চিতকরণে যেতে পারেন।"
              : "Everything looks great! All required fields are filled and no mismatches were detected across your uploaded documents. You're ready to review and confirm the simulation.",
        intent,
        detectedLocale,
        formPatch: {},
        spotlightField: null,
        navigateStep: 3,
        nextQuestionField: null,
        via: "mock",
      };
    }

    const top = warnings.slice(0, 4).map((w) => `• ${w.title[locale]}`).join("\n");
    const first = warnings[0];
    const reply =
      locale === "hi"
        ? `मुझे जांच के लिए ${warnings.length} बिंदु मिले:\n${top}\n\nमैंने सबसे पहले "${first.title[locale]}" पर आपका ध्यान दिलाया है: ${first.detail[locale]}`
        : locale === "bn"
          ? `আমি যাচাইয়ের জন্য ${warnings.length}টি বিষয় পেয়েছি:\n${top}\n\nপ্রথমে "${first.title[locale]}" দেখিয়েছি: ${first.detail[locale]}`
          : `I found ${warnings.length} item${warnings.length === 1 ? "" : "s"} to check:\n${top}\n\nI've jumped to "${first.title.en}" first — ${first.detail.en}`;
    return {
      reply,
      intent,
      detectedLocale,
      formPatch: {},
      spotlightField: first.field ?? null,
      navigateStep: first.step,
      nextQuestionField: first.field ?? null,
      via: "mock",
    };
  }

  // 5. Navigation intents
  if (intent === "go_to_documents") {
    return {
      reply:
        locale === "hi"
          ? "मैंने दस्तावेज़ अनुभाग खोल दिया है। अपनी कोई PNG/JPG छवि अपलोड करें या 1-क्लिक में नमूना दस्तावेज़ आज़माएं ताकि OCR और त्रुटि जांच देख सकें।"
          : locale === "bn"
            ? "আমি নথিপত্র বিভাগটি খুলে দিয়েছি। PNG/JPG ছবি আপলোড করুন অথবা ১-ক্লিক নমুনা নথি চেষ্টা করুন।"
            : "I've opened Supporting Documents. Upload an ID or address proof image, or click one of the realistic sample documents to watch OCR extract fields and run consistency checks.",
      intent,
      detectedLocale,
      formPatch: {},
      spotlightField: null,
      navigateStep: 2,
      nextQuestionField: null,
      via: "mock",
    };
  }

  if (intent === "go_to_review") {
    const warnings = analyzeApplication(req.formData, req.documents);
    const errors = warnings.filter((w) => w.severity === "error");
    const reply =
      errors.length > 0
        ? locale === "hi"
          ? `मैंने समीक्षा पृष्ठ खोला है, लेकिन अभी ${errors.length} अनिवार्य खाने बाकी हैं। कृपया पुष्टि से पहले उन्हें भर लें।`
          : locale === "bn"
            ? `আমি পর্যালোচনা ধাপটি খুলেছি, তবে এখনও ${errors.length}টি আবশ্যিক ঘর বাকি আছে।`
            : `I've opened the Review screen, though ${errors.length} required item${errors.length === 1 ? " is" : "s are"} still missing before you can confirm the simulation.`
        : locale === "hi"
          ? "आपका आवेदन समीक्षा के लिए तैयार है! हर जानकारी पढ़ें और नीचे पुष्टि करें।"
          : locale === "bn"
            ? "আপনার আবেদন পর্যালোচনার জন্য প্রস্তুত! প্রতিটি তথ্য দেখে নিয়ে নিচে নিশ্চিত করুন।"
            : "Your application summary is ready to review! Check each section carefully and tick the declarations when you're satisfied.";
    return {
      reply,
      intent,
      detectedLocale,
      formPatch: {},
      spotlightField: null,
      navigateStep: 3,
      nextQuestionField: null,
      via: "mock",
    };
  }

  if (intent === "greeting" || intent === "help") {
    return {
      reply:
        locale === "hi"
          ? "नमस्ते! मैं रोहन हूँ, Unwritten का आपका सहायक। आप सरल भाषा में बताएं कि आप क्या बनवाना चाहते हैं — जैसे “मुझे निवास प्रमाणपत्र के लिए आवेदन करना है।” मैं आपको हर कदम समझाऊँगा।"
          : locale === "bn"
            ? "নমস্কার! আমি রোহান, Unwritten-এ আপনার সহায়ক। সহজ ভাষায় বলুন আপনার কী দরকার — যেমন “আমি আবাসিক শংসাপত্রের জন্য আবেদন করতে চাই।” আমি প্রতিটি ধাপে সাহায্য করব।"
            : "Hello! I'm Rohan, your Unwritten guide. Tell me what you want to get done in plain language — for example, “I want to apply for a residence certificate” — and I'll explain the steps, highlight fields, and fill the form with you.",
      intent,
      detectedLocale,
      formPatch: {},
      spotlightField: null,
      navigateStep: null,
      nextQuestionField: null,
      suggestedPrompts: dict.guide.quickPrompts,
      via: "mock",
    };
  }

  if (intent === "switch_language") {
    const target = detectedLocale ?? locale;
    return {
      reply:
        target === "hi"
          ? "ठीक है, अब हम हिन्दी में बात करेंगे! बताइए मैं आपकी कैसे मदद करूँ?"
          : target === "bn"
            ? "ঠিক আছে, এখন থেকে আমরা বাংলায় কথা বলব! বলুন কীভাবে সাহায্য করতে পারি?"
            : "Sure, we'll continue in English! How can I help with your application?",
      intent,
      detectedLocale: target,
      formPatch: {},
      spotlightField: null,
      navigateStep: null,
      nextQuestionField: req.activeQuestionField ?? null,
      via: "mock",
    };
  }

  // 6. Entity extraction & form population
  const formPatch = extractEntities(req.message, req.activeQuestionField);
  const patchedKeys = Object.keys(formPatch) as ResidenceFieldKey[];
  const merged = { ...req.formData, ...formPatch };

  if (patchedKeys.length > 0) {
    const nextField = findNextMissingField(merged);
    const updatedList = patchedKeys.map((k) => dict.form.fields[k].label).join(", ");
    if (nextField) {
      const nextQ = QUESTION_BANK[locale][nextField];
      const ack =
        locale === "hi"
          ? `बढ़िया! मैंने फ़ॉर्म में ${updatedList} भर दिया है।\n\nअगला प्रश्न: ${nextQ}`
          : locale === "bn"
            ? `চমৎকার! আমি ফর্মে ${updatedList} পূরণ করেছি।\n\nপরবর্তী প্রশ্ন: ${nextQ}`
            : `Got it! I've updated ${updatedList} in the form on the right.\n\nNext question: ${nextQ}`;
      return {
        reply: ack,
        intent: "provide_field_value",
        detectedLocale,
        formPatch,
        spotlightField: nextField,
        navigateStep: fieldToStep(nextField),
        nextQuestionField: nextField,
        via: "mock",
      };
    }

    const doneMsg =
      locale === "hi"
        ? `शानदार! मैंने ${updatedList} भर दिया है — अब सभी अनिवार्य खाने पूरे हो चुके हैं! चलिए दस्तावेज़ जांच के लिए ‘सहायक दस्तावेज़’ चरण पर चलते हैं।`
        : locale === "bn"
          ? `দারুণ! আমি ${updatedList} পূরণ করেছি — সব আবশ্যিক ঘর সম্পূর্ণ হয়েছে! এবার চলুন নথি যাচাই করি।`
          : `Awesome! I've updated ${updatedList} — every required field is now filled! Let's jump to Supporting Documents so you can upload a proof (or try a sample) and run consistency checks.`;
    return {
      reply: doneMsg,
      intent: "provide_field_value",
      detectedLocale,
      formPatch,
      spotlightField: null,
      navigateStep: req.documents.length === 0 ? 2 : 3,
      nextQuestionField: null,
      via: "mock",
    };
  }

  // Fallback guiding the user cleanly
  const nextField = findNextMissingField(merged);
  const fallbackReply = nextField
    ? locale === "hi"
      ? `मैं समझ गया! अभी हम “${dict.form.fields[nextField].label}” पर हैं। ${QUESTION_BANK[locale][nextField]}`
      : locale === "bn"
        ? `বুঝতে পেরেছি! আমরা এখন “${dict.form.fields[nextField].label}” ঘরে আছি। ${QUESTION_BANK[locale][nextField]}`
        : `I'm here with you! You can answer directly or ask me what a field means. Right now we're on "${dict.form.fields[nextField].label}": ${QUESTION_BANK[locale][nextField]}`
    : locale === "hi"
      ? "सभी अनिवार्य खाने भर चुके हैं! अब आप दस्तावेज़ अपलोड कर सकते हैं या समीक्षा पृष्ठ पर जा सकते हैं।"
      : locale === "bn"
        ? "সব আবশ্যিক ঘর পূরণ হয়ে গেছে! এখন নথি আপলোড করুন বা পর্যালোচনায় যান।"
        : "All required fields are filled! You can upload a document for OCR checks, ask me to check for problems, or head to Review.";

  return {
    reply: fallbackReply,
    intent: "unknown",
    detectedLocale,
    formPatch: {},
    spotlightField: nextField,
    navigateStep: nextField ? fieldToStep(nextField) : null,
    nextQuestionField: nextField,
    via: "mock",
  };
}
