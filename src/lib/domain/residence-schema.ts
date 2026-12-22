import { z } from "zod";
import type { LocaleCode } from "@/lib/i18n/types";

export const residenceFormSchema = z.object({
  fullName: z.string().trim().min(2, "Please enter your full legal name."),
  guardianName: z.string().trim().min(2, "Please enter your parent or guardian's name."),
  dateOfBirth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format."),
  gender: z.enum(["female", "male", "non-binary", "prefer-not-to-say"]),
  mobile: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  email: z.string().trim().email("Enter a valid email address.").or(z.literal("")),
  aadhaarLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter only the last 4 digits."),
  streetAddress: z.string().trim().min(8, "Include house/flat number, street, and locality."),
  district: z.string().trim().min(2, "Enter your district."),
  tehsil: z.string().trim().min(2, "Enter your tehsil, block, or ward."),
  state: z.string().trim().min(2, "Enter your state or union territory."),
  pinCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN code must be 6 digits."),
  yearsAtAddress: z
    .string()
    .trim()
    .regex(/^\d{1,2}$/, "Enter whole years (e.g., 7)."),
  addressType: z.enum(["owned", "rented", "ancestral"]),
  purpose: z.enum(["education", "scholarship", "employment", "housing", "other"]),
});

export type ResidenceFormData = z.infer<typeof residenceFormSchema>;
export type ResidenceFieldKey = keyof ResidenceFormData;

export type FieldSource = "user" | "agent" | "ocr";

export type FieldSourceMap = Partial<Record<ResidenceFieldKey, FieldSource>>;

export type ApplicationStatus =
  | "draft"
  | "in_progress"
  | "review"
  | "simulated_complete";

export interface FormWarning {
  id: string;
  severity: "error" | "warning" | "info";
  kind: "missing" | "invalid" | "mismatch" | "document" | "eligibility";
  field?: ResidenceFieldKey;
  step: number;
  title: Record<LocaleCode, string>;
  detail: Record<LocaleCode, string>;
}

export interface UploadedDocumentRecord {
  id: string;
  docType: "identity_card" | "utility_bill" | "rent_agreement";
  fileName: string;
  extractedText: string;
  extractedFields: Partial<ResidenceFormData>;
  confidence: number;
  appliedToForm: boolean;
  isSample: boolean;
  previewDataUrl?: string;
  storagePath?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  locale: LocaleCode;
  timestamp: string;
  spotlightField?: ResidenceFieldKey | null;
  populatedFields?: ResidenceFieldKey[];
  via?: "mock" | "voqalize" | "llm";
}

export interface ApplicationRecord {
  id: string;
  serviceType: "residence_certificate";
  status: ApplicationStatus;
  locale: LocaleCode;
  currentStep: number;
  formData: Partial<ResidenceFormData>;
  fieldSources: FieldSourceMap;
  documents: UploadedDocumentRecord[];
  messages: ChatMessage[];
  referenceNumber?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const EMPTY_FORM_DATA: Partial<ResidenceFormData> = {
  fullName: "",
  guardianName: "",
  dateOfBirth: "",
  gender: undefined,
  mobile: "",
  email: "",
  aadhaarLast4: "",
  streetAddress: "",
  district: "",
  tehsil: "",
  state: "",
  pinCode: "",
  yearsAtAddress: "",
  addressType: undefined,
  purpose: undefined,
};

export const REQUIRED_FIELDS_BY_STEP: Record<number, ResidenceFieldKey[]> = {
  0: ["fullName", "guardianName", "dateOfBirth", "gender", "mobile", "aadhaarLast4"],
  1: ["streetAddress", "district", "tehsil", "state", "pinCode", "yearsAtAddress", "addressType", "purpose"],
  2: [],
  3: [],
};

export const ALL_REQUIRED_FIELDS: ResidenceFieldKey[] = [
  ...REQUIRED_FIELDS_BY_STEP[0],
  ...REQUIRED_FIELDS_BY_STEP[1],
];

export function fieldToStep(field: ResidenceFieldKey): number {
  if (REQUIRED_FIELDS_BY_STEP[0].includes(field) || field === "email") return 0;
  return 1;
}

export function calculateCompletionPercent(
  formData: Partial<ResidenceFormData>,
  docCount: number,
): number {
  const filled = ALL_REQUIRED_FIELDS.filter((k) => {
    const val = formData[k];
    return typeof val === "string" && val.trim().length > 0;
  }).length;
  const docBonus = docCount > 0 ? 1 : 0;
  return Math.round(((filled + docBonus) / (ALL_REQUIRED_FIELDS.length + 1)) * 100);
}

/** Realistic demo profile for one-click hackathon walkthrough */
export const DEMO_PROFILE: Partial<ResidenceFormData> = {
  fullName: "Ananya Das",
  guardianName: "Subrata Das",
  dateOfBirth: "2002-08-14",
  gender: "female",
  mobile: "9830145672",
  email: "ananya.das.demo@example.com",
  aadhaarLast4: "4821",
  streetAddress: "14B, Rashbehari Avenue, Ballygunge",
  district: "Kolkata",
  tehsil: "Alipore / Ward 68",
  state: "West Bengal",
  pinCode: "700019",
  yearsAtAddress: "7",
  addressType: "rented",
  purpose: "scholarship",
};
