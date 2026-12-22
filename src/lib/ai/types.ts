import type {
  ResidenceFieldKey,
  ResidenceFormData,
  UploadedDocumentRecord,
} from "@/lib/domain/residence-schema";
import type { LocaleCode } from "@/lib/i18n/types";

export type IntentType =
  | "start_residence_certificate"
  | "provide_field_value"
  | "load_demo_profile"
  | "explain_term"
  | "check_warnings"
  | "go_to_documents"
  | "go_to_review"
  | "switch_language"
  | "greeting"
  | "help"
  | "unknown";

export interface AgentTurnRequest {
  message: string;
  locale: LocaleCode;
  currentStep: number;
  formData: Partial<ResidenceFormData>;
  documents: UploadedDocumentRecord[];
  activeQuestionField?: ResidenceFieldKey | null;
}

export interface AgentTurnResponse {
  reply: string;
  intent: IntentType;
  detectedLocale?: LocaleCode;
  formPatch: Partial<ResidenceFormData>;
  spotlightField: ResidenceFieldKey | null;
  navigateStep: number | null;
  nextQuestionField: ResidenceFieldKey | null;
  suggestedPrompts?: string[];
  via: "mock" | "llm" | "voqalize";
}
